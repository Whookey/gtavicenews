/**
 * Model-agnostic AI access.
 *
 * Everything the newsroom does goes through `complete()` with a *task* name,
 * never a model name. Which model serves a task is a routing decision made in
 * one place (MODEL_CHAINS below), so swapping providers is a config edit.
 *
 * Why chains rather than one model per task
 * -----------------------------------------
 * The previous pipeline named a single model, `gemini-flash-latest`, and had
 * no answer when that model returned 503. Probing the live API on 2026-09-01:
 *
 *     gemini-flash-latest    503  (high demand)   <- what production used
 *     gemini-3.7-flash       503  (high demand)
 *     gemini-3.6-flash       200
 *     gemini-3.5-flash       200
 *     gemini-3.1-flash-lite  200
 *     gemini-*-pro           429  (free-tier quota exhausted)
 *
 * That 503 is the whole reason the site published nothing between 2026-08-26
 * and today: 64 of 74 pipeline runs in the preceding fortnight failed, most of
 * them on exactly this error, and a dead model took the newsroom with it.
 * A chain degrades instead: it walks to the next model and keeps the presses
 * running, and only gives up when every option is exhausted.
 *
 * No network access here beyond the model APIs: retrieval is the newsroom's
 * job (see lib/newsroom/retrieve.ts), so the writer only ever sees text we
 * actually fetched from a real source. The model is never asked to recall a
 * citation from memory — that is how invented sources get published.
 */

import { recordUsage } from './usage';

export type AITask =
  | 'classify'      // relevance/dedupe/labels — highest volume, cheapest
  | 'summarize'
  | 'cluster'
  | 'write'         // the article itself
  | 'factcheck'
  | 'translate'
  | 'seo'
  | 'social'
  | 'plan';

export interface Message {
  role: 'system' | 'user';
  content: string;
}

export interface CompleteOptions {
  task: AITask;
  system?: string;
  prompt: string;
  /** JSON Schema. When present the model is constrained to emit valid JSON. */
  schema?: Record<string, unknown>;
  maxTokens?: number;
  temperature?: number;
  /** Prompt identifier stored on anything this call produces (#97). */
  promptVersion?: string;
  /** Row this call belongs to, for the usage ledger. */
  refId?: string;
  timeoutMs?: number;
}

export interface CompleteResult {
  text: string;
  model: string;
  provider: 'gemini' | 'openai';
  inputTokens: number;
  outputTokens: number;
}

// ─── Routing ───────────────────────────────────────────────────────────────
// Ordered best-first. Cheap tasks start on lite models and never escalate to
// an expensive one: classifying 200 RSS headlines a day on a pro model would
// cost more than the articles themselves (#95).

type ModelRef = { provider: 'gemini' | 'openai'; model: string };

const g = (model: string): ModelRef => ({ provider: 'gemini', model });
const o = (model: string): ModelRef => ({ provider: 'openai', model });

const MODEL_CHAINS: Record<AITask, ModelRef[]> = {
  classify:  [g('gemini-3.1-flash-lite'), g('gemini-3.5-flash-lite'), g('gemini-flash-lite-latest'), o('gpt-4.1-mini')],
  summarize: [g('gemini-3.5-flash-lite'), g('gemini-3.1-flash-lite'), o('gpt-4.1-mini')],
  cluster:   [g('gemini-3.1-flash-lite'), g('gemini-3.5-flash-lite'), o('gpt-4.1-mini')],
  social:    [g('gemini-3.5-flash'), g('gemini-3.1-flash-lite'), o('gpt-4.1-mini')],
  seo:       [g('gemini-3.5-flash'), g('gemini-3.6-flash'), g('gemini-3.1-flash-lite'), o('gpt-4.1-mini')],
  translate: [g('gemini-3.6-flash'), g('gemini-3.5-flash'), g('gemini-3.1-flash-lite'), o('gpt-4.1')],
  plan:      [g('gemini-3.6-flash'), g('gemini-3.5-flash'), o('gpt-4.1-mini')],
  write:     [g('gemini-3.6-flash'), g('gemini-3.5-flash'), g('gemini-3-flash-preview'), o('gpt-4.1')],
  factcheck: [g('gemini-3.6-flash'), g('gemini-3.5-flash'), o('gpt-4.1')],
};

/** Rough $/1M tokens, for the cost ledger. Estimates, not billing truth. */
const PRICING: Record<string, { in: number; out: number }> = {
  'gemini-3.6-flash':      { in: 0.30, out: 2.50 },
  'gemini-3.5-flash':      { in: 0.30, out: 2.50 },
  'gemini-3-flash-preview':{ in: 0.30, out: 2.50 },
  'gemini-3.5-flash-lite': { in: 0.10, out: 0.40 },
  'gemini-3.1-flash-lite': { in: 0.10, out: 0.40 },
  'gemini-flash-lite-latest': { in: 0.10, out: 0.40 },
  'gpt-4.1':               { in: 2.00, out: 8.00 },
  'gpt-4.1-mini':          { in: 0.40, out: 1.60 },
};

function estimateCost(model: string, inTok: number, outTok: number): number {
  const p = PRICING[model];
  if (!p) return 0;
  return (inTok / 1e6) * p.in + (outTok / 1e6) * p.out;
}

// ─── Errors ────────────────────────────────────────────────────────────────

export class AIError extends Error {
  constructor(message: string, readonly status: number, readonly retryable: boolean) {
    super(message);
    this.name = 'AIError';
  }
}

/**
 * 429 and 5xx mean "this model, right now" — walking to the next model is the
 * correct response. A 400 means the request itself is wrong, and retrying it
 * on four more models just burns quota to collect the same error four times.
 */
export function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 409 || status === 429 || status >= 500;
}

/**
 * Whether an error is about the *provider* rather than the request.
 *
 * 401/403 mean this provider's credentials are bad — which says nothing about
 * the other one. Treating that as fatal to the whole chain is what a stale
 * Gemini key on Netlify actually did to production: every write, translate and
 * refresh job failed with "invalid authentication credentials" while a working
 * OpenAI key sat unused at the end of the chain, because the loop aborted
 * before reaching it.
 *
 * So an auth failure skips the rest of *that provider* and continues with the
 * next one, rather than giving up. A misconfigured provider should degrade the
 * newsroom, not stop it.
 */
export function isProviderCredentialError(status: number): boolean {
  return status === 401 || status === 403;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

// ─── Pacing ────────────────────────────────────────────────────────────────

/**
 * Minimum gap between requests to one provider.
 *
 * Gemini's free tier allows 20 requests per minute per model, and a worker
 * pass blows straight through that: four stories, each costing a write, a
 * fact-check and three translations, is twenty-plus calls in a few seconds.
 * Production showed it plainly — 99 of 131 calls in one hour returned
 * "Quota exceeded ... limit: 20 ... Please retry in 42.7s".
 *
 * Those were not outages. They were us, going too fast, and burning the
 * fallback chain on a limit that a three-second pause avoids entirely.
 *
 * The limiter is per-process, which is the right scope: a burst happens
 * *inside* a single worker invocation, and that is exactly what one process
 * can see. Netlify may run two workers concurrently, so this is a large
 * reduction rather than a guarantee — the retry-after handling below covers
 * the remainder.
 */
const PROVIDER_MIN_INTERVAL_MS: Record<string, number> = {
  gemini: 3500,  // ~17 rpm, comfortably under the 20 rpm free-tier ceiling
  openai: 250,
};

const lastCallAt: Record<string, number> = {};
const providerQueue: Record<string, Promise<void>> = {};

/** Serialises calls per provider and spaces them out. */
async function pace(provider: string): Promise<void> {
  const interval = PROVIDER_MIN_INTERVAL_MS[provider] ?? 0;
  if (interval === 0) return;

  // Chain onto the provider's queue so concurrent callers within this process
  // take their turn instead of all measuring the same "last call" timestamp.
  const previous = providerQueue[provider] ?? Promise.resolve();
  let release: () => void = () => {};
  providerQueue[provider] = new Promise<void>(r => { release = r; });

  await previous;
  const waitFor = (lastCallAt[provider] ?? 0) + interval - Date.now();
  if (waitFor > 0) await sleep(waitFor);
  lastCallAt[provider] = Date.now();
  release();
}

/**
 * Google tells us exactly how long to wait; obeying it beats guessing.
 * Capped so a long server-side backoff cannot stall the whole invocation.
 */
export function retryAfterMs(message: string): number {
  const m = message.match(/retry in ([\d.]+)s/i);
  if (!m) return 0;
  return Math.min(45_000, Math.ceil(Number(m[1]) * 1000));
}

// ─── Gemini ────────────────────────────────────────────────────────────────

interface RawResult { text: string; inputTokens: number; outputTokens: number }

async function callGemini(model: string, opts: CompleteOptions): Promise<RawResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new AIError('GEMINI_API_KEY is not set', 401, false);

  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: opts.prompt }] }],
    generationConfig: {
      maxOutputTokens: opts.maxTokens ?? 8000,
      temperature: opts.temperature ?? 0.6,
      ...(opts.schema
        ? { responseMimeType: 'application/json', responseSchema: toGeminiSchema(opts.schema) }
        : {}),
    },
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };

  await pace('gemini');
  const res = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) },
    opts.timeoutMs ?? 120_000,
  );

  const json = await res.json().catch(() => ({})) as GeminiResponse;

  if (!res.ok) {
    const msg = json?.error?.message ?? `HTTP ${res.status}`;
    throw new AIError(`gemini/${model}: ${msg}`, res.status, isRetryableStatus(res.status));
  }

  const cand = json.candidates?.[0];
  const finish = cand?.finishReason;
  // MAX_TOKENS is retryable across the chain: another model may have more
  // headroom, and a truncated article is worse than none. The old pipeline
  // treated it as fatal and lost whole runs to it.
  if (finish === 'MAX_TOKENS') {
    throw new AIError(`gemini/${model}: output truncated at maxOutputTokens`, 500, true);
  }
  if (finish && finish !== 'STOP') {
    throw new AIError(`gemini/${model}: stopped with ${finish}`, 422, false);
  }

  const text = (cand?.content?.parts ?? []).map(p => p.text ?? '').join('').trim();
  if (!text) throw new AIError(`gemini/${model}: empty response`, 500, true);

  return {
    text,
    inputTokens: json.usageMetadata?.promptTokenCount ?? 0,
    outputTokens: json.usageMetadata?.candidatesTokenCount ?? 0,
  };
}

interface GeminiResponse {
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: Array<{ text?: string }> };
  }>;
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  error?: { message?: string; code?: number };
}

/**
 * Gemini's responseSchema is JSON Schema minus the keywords it rejects.
 * `additionalProperties` and `$schema` make the request 400, which would look
 * like a model outage to the chain rather than the schema bug it is.
 */
function toGeminiSchema(schema: Record<string, unknown>): Record<string, unknown> {
  const strip = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(strip);
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (k === 'additionalProperties' || k === '$schema' || k === 'default') continue;
        out[k] = strip(v);
      }
      return out;
    }
    return node;
  };
  return strip(schema) as Record<string, unknown>;
}

// ─── OpenAI ────────────────────────────────────────────────────────────────

async function callOpenAI(model: string, opts: CompleteOptions): Promise<RawResult> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new AIError('OPENAI_API_KEY is not set', 401, false);

  const messages: Array<{ role: string; content: string }> = [];
  if (opts.system) messages.push({ role: 'system', content: opts.system });
  messages.push({ role: 'user', content: opts.prompt });

  const body: Record<string, unknown> = {
    model,
    messages,
    max_tokens: opts.maxTokens ?? 8000,
    temperature: opts.temperature ?? 0.6,
  };
  if (opts.schema) {
    body.response_format = {
      type: 'json_schema',
      json_schema: { name: 'result', strict: false, schema: opts.schema },
    };
  }

  await pace('openai');
  const res = await fetchWithTimeout(
    'https://api.openai.com/v1/chat/completions',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
    },
    opts.timeoutMs ?? 120_000,
  );

  const json = await res.json().catch(() => ({})) as OpenAIResponse;
  if (!res.ok) {
    const msg = json?.error?.message ?? `HTTP ${res.status}`;
    throw new AIError(`openai/${model}: ${msg}`, res.status, isRetryableStatus(res.status));
  }

  const text = (json.choices?.[0]?.message?.content ?? '').trim();
  if (!text) throw new AIError(`openai/${model}: empty response`, 500, true);

  return {
    text,
    inputTokens: json.usage?.prompt_tokens ?? 0,
    outputTokens: json.usage?.completion_tokens ?? 0,
  };
}

interface OpenAIResponse {
  choices?: Array<{ message?: { content?: string } }>;
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string };
}

// ─── Fetch with a hard timeout ─────────────────────────────────────────────
// A hung request is worse than a failed one: a background function has already
// returned 202, so a socket that never closes burns the whole invocation
// budget and reports nothing.

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new AIError(`network: ${message}`, 599, true);
  }
}

// ─── Public entry point ────────────────────────────────────────────────────


/**
 * Models known to be out of quota, and when to ask them again.
 *
 * A 429 comes in two shapes that need opposite responses, and treating them
 * the same is expensive. "Retry in 4.2s" is a per-minute limit: wait, then
 * carry on. "You exceeded your current quota, please check your plan and
 * billing details" is a daily allowance that is gone, and no amount of waiting
 * inside this request brings it back.
 *
 * Measured on a live day: three of the four models in the write chain were
 * daily-exhausted, so every single write walked into 134, 94 and 15 failures
 * respectively before reaching one that answered. 249 of 350 calls in two
 * hours were dead on arrival — each one a round trip, a pacing slot and a
 * retry budget spent on a model that could not have succeeded.
 *
 * Parking is per model rather than per provider, because the sibling models
 * do not share an allowance: gemini-3.1-flash-lite kept answering all day
 * while the three above it were finished.
 *
 * Process-scoped and deliberately not persisted. A Netlify function lives for
 * one pass, which is exactly the window where the waste compounds; the local
 * worker holds it for hours. Losing it on restart costs one wasted call.
 */
const parkedModels = new Map<string, number>();

/** How long a daily-quota model is left alone. Long enough to matter, short
 *  enough that a reset or a billing change is picked up the same hour. */
const QUOTA_PARK_MS = 20 * 60_000;

function modelKey(provider: string, model: string): string {
  return `${provider}/${model}`;
}

function isParked(provider: string, model: string): boolean {
  const until = parkedModels.get(modelKey(provider, model));
  if (until === undefined) return false;
  if (Date.now() >= until) {
    parkedModels.delete(modelKey(provider, model));
    return false;
  }
  return true;
}

/**
 * Decide what a 429 actually meant, and how long to stand down.
 *
 * @returns milliseconds to wait now, having parked the model for longer if the
 *          limit looks like an exhausted allowance rather than a busy minute.
 */
function handleRateLimit(provider: string, model: string, message: string): number {
  const hintMs = retryAfterMs(message);

  // A short, explicit hint is a per-minute limit. Honour it and keep the model.
  if (hintMs > 0 && hintMs <= 60_000) {
    parkedModels.set(modelKey(provider, model), Date.now() + hintMs);
    return hintMs;
  }

  // Everything else — a quota message, or a 429 with no usable hint — is
  // treated as an allowance that will not return within this request.
  parkedModels.set(modelKey(provider, model), Date.now() + QUOTA_PARK_MS);
  return 0;
}

/** For diagnostics: which models are currently stood down, and for how long. */
export function parkedModelReport(): Array<{ model: string; secondsLeft: number }> {
  const now = Date.now();
  return [...parkedModels.entries()]
    .filter(([, until]) => until > now)
    .map(([model, until]) => ({ model, secondsLeft: Math.round((until - now) / 1000) }));
}

/**
 * Run a task, walking the model chain until one answers.
 *
 * Two passes over the chain with a backoff between them: the first pass covers
 * a single model being briefly unavailable, the second covers the provider
 * having a bad minute across the board.
 */
export async function complete(opts: CompleteOptions): Promise<CompleteResult> {
  const chain = MODEL_CHAINS[opts.task];
  const available = chain.filter(ref =>
    ref.provider === 'gemini' ? !!process.env.GEMINI_API_KEY : !!process.env.OPENAI_API_KEY,
  );

  if (available.length === 0) {
    throw new AIError(`No provider credentials configured for task "${opts.task}"`, 401, false);
  }

  const errors: string[] = [];
  // Providers whose credentials have already been rejected this call. Once
  // Gemini answers 401 there is no point asking it four more times.
  const deadProviders = new Set<string>();

  for (let pass = 0; pass < 2; pass++) {
    if (pass > 0) await sleep(2000 + Math.random() * 3000);

    for (const ref of available) {
      if (deadProviders.has(ref.provider)) continue;

      // A model that told us minutes ago it was out of quota has not
      // refilled. On the second pass we ask anyway: by then the request has
      // nowhere else to go, and being wrong about a park is cheaper than
      // failing a story over one.
      if (pass === 0 && isParked(ref.provider, ref.model)) continue;
      try {
        const raw = ref.provider === 'gemini'
          ? await callGemini(ref.model, opts)
          : await callOpenAI(ref.model, opts);

        void recordUsage({
          provider: ref.provider,
          model: ref.model,
          task: opts.task,
          promptVersion: opts.promptVersion,
          inputTokens: raw.inputTokens,
          outputTokens: raw.outputTokens,
          costUsd: estimateCost(ref.model, raw.inputTokens, raw.outputTokens),
          refId: opts.refId,
          ok: true,
        });

        return {
          text: raw.text,
          model: ref.model,
          provider: ref.provider,
          inputTokens: raw.inputTokens,
          outputTokens: raw.outputTokens,
        };
      } catch (err) {
        const e = err as AIError;
        errors.push(e.message);

        if (e instanceof AIError) {
          void recordUsage({
            provider: ref.provider, model: ref.model, task: opts.task,
            promptVersion: opts.promptVersion, inputTokens: 0, outputTokens: 0,
            costUsd: 0, refId: opts.refId, ok: false,
          });

          // Bad credentials condemn this provider, not the request. Skip its
          // remaining models and try the other provider.
          if (isProviderCredentialError(e.status)) {
            deadProviders.add(ref.provider);
            continue;
          }

          // A rate limit is a instruction to wait, not a reason to burn the
          // rest of the chain: every sibling model shares the same per-minute
          // budget, so racing to the next one just collects the same 429.
          if (e.status === 429) {
            const waitMs = handleRateLimit(ref.provider, ref.model, e.message);
            if (waitMs > 0) await sleep(waitMs);
          }

          // Anything else non-retryable is a property of the request itself —
          // a malformed schema, a safety block — and will fail identically on
          // every model. Stop rather than collecting the same error five times.
          if (!e.retryable) throw e;
        }
      }
    }
  }

  throw new AIError(
    `All models failed for task "${opts.task}": ${errors.slice(0, 4).join(' | ')}`,
    503,
    true,
  );
}

/** `complete()` with the JSON parsed. The schema makes the shape a contract. */
export async function completeJSON<T>(opts: CompleteOptions & { schema: Record<string, unknown> }): Promise<{ data: T; meta: CompleteResult }> {
  const meta = await complete(opts);
  let text = meta.text.trim();

  // Some models wrap JSON in a ```json fence despite the mime type.
  const fence = text.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  if (fence) text = fence[1];

  try {
    return { data: JSON.parse(text) as T, meta };
  } catch {
    throw new AIError(
      `Model ${meta.model} returned unparseable JSON for "${opts.task}": ${text.slice(0, 200)}`,
      422,
      false,
    );
  }
}

/** Which models a task would try, in order. Used by the health endpoint. */
export function chainFor(task: AITask): string[] {
  return MODEL_CHAINS[task].map(r => `${r.provider}/${r.model}`);
}
