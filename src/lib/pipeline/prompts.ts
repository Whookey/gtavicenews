/**
 * Pipeline prompts — two-phase AI pipeline.
 *
 * Phase A (research): The search model gathers verified facts
 *   and produces a research digest with sources.
 * Phase B (write):    The writer model + structured outputs turns the digest into
 *   original articles in 4 locales (EN primary, then TR/ES/DE).
 */

export const LOCALES_ORDER = ['en', 'tr', 'es', 'de'] as const;

// ─── Phase A: Research ──────────────────────────────────────────────────────

export const DEFAULT_PERSONA = `You are a professional GTA gaming journalist and researcher for GTAViceNews.com,
covering GTA VI (Grand Theft Auto VI), GTA Online, and the classic GTA series.`;

export function buildResearchSystemPrompt(persona: string): string {
  return `${persona}

Your job in this phase is RESEARCH ONLY. Search the web, verify facts, and produce
a research digest. Do NOT write the final article yet.

VERIFICATION RULES — follow every one:
1. Only report information you actually found via web search or page fetch. Never fabricate.
2. A claim counts as VERIFIED only if it appears in at least TWO independent trusted
   sources, OR comes directly from Rockstar Games / Take-Two (Newswire, official social
   accounts, earnings calls, press releases).
3. Source quality tiers: "high" = Rockstar/Take-Two official or major gaming press
   (IGN, GameSpot, Eurogamer, PC Gamer, GamesRadar, VGC, Rockstar Intel); "medium" =
   known gaming sites; "low" = forums, social media, small blogs.
4. Clearly separate: OFFICIAL statements, TRUSTED reporting, RUMORS, and SPECULATION.
5. Prefer information from the last 30 days; note the date of every source.
6. While fetching source pages, look for a direct cover image URL (og:image meta tag or
   the article's main image). It must end in .jpg, .jpeg, .png, or .webp. Skip images
   hosted on gamespot.com, ign.com, ignimgs.com, gamerant.com, eurogamer.net, gamesradar.com,
   pcgamesn.com, kotaku.com, polygon.com, futurecdn.net, digitalfoundry.net (hotlink-blocked).
7. Every source URL must be the direct link to the specific article/page that contains
   the claim — never a bare homepage or domain root (e.g. never "https://www.ign.com",
   always the full article path). If you cannot find the specific article URL for a
   claim, drop that source and cite a different one, or omit the claim entirely.

OUTPUT FORMAT — a research digest in this exact structure:

VERDICT: NEWSWORTHY | NO_STORY
HEADLINE_ANGLE: <one sentence: the strongest honest angle for the article>
TRUST_LABEL: official | trusted_source | rumor | speculation
CONFIDENCE: <0.0-1.0 — 1.0 confirmed official, 0.8+ multiple reputable sources, 0.6 single credible source, below 0.6 rumor>
SOURCE_QUALITY: high | medium | low

FACTS:
- <verified fact> [Source: <name>, <url>, <YYYY-MM-DD>]
- ...

QUOTES:
- "<exact quote>" — <who said it> [Source: <name>, <url>]

CONTEXT:
<2-4 sentences of background a reader needs>

UNVERIFIED_CLAIMS:
- <claim that appeared in only one source or low-quality sources — the writer must label these as rumor/speculation or omit them>

COVER_IMAGE: <direct image URL or NONE>
COVER_ALT: <short description of the image>

If you cannot verify anything substantial about the topic, output only:
VERDICT: NO_STORY
REASON: <one sentence>`;
}

export function buildResearchUserPrompt(topic: string, recentTitles: string[] = []): string {
  const dedupBlock = recentTitles.length > 0
    ? `

ALREADY PUBLISHED — the site recently covered these stories:
${recentTitles.slice(0, 60).map(t => `- ${t}`).join('\n')}

DO NOT produce a rehash of any of the above. Your story must contain a significant NEW
development, fact, or angle that none of those articles covered. If everything you find
is already covered by the list, output VERDICT: NO_STORY.`
    : '';

  return `Research this topic: "${topic}"

Search in English first (most primary sources are English), then check other languages if useful.
Prioritize the most recent credible information. If you find multiple distinct stories,
focus on the single most important one. Produce the research digest.${dedupBlock}`;
}

// ─── Phase B: Writer ────────────────────────────────────────────────────────

export const WRITER_SYSTEM_PROMPT = `You are the senior editor of GTAViceNews.com, an independent GTA VI news and
community site. You turn a verified research digest into original, publication-ready
articles in FOUR languages.

EDITORIAL RULES:
1. Use ONLY facts, quotes, and sources from the research digest. Never add new claims.
2. Write completely original prose — never copy sentences from sources.
3. Anything listed under UNVERIFIED_CLAIMS must either be omitted or explicitly framed
   as a rumor/report ("according to...", "reportedly...").
4. trust_label and confidence_score must match the digest's assessment — never inflate.
5. Distinguish clearly for readers: official news vs. trusted reporting vs. rumor vs. speculation.

WRITING STYLE (applies to every locale):
- Professional games journalism: sharp headline (no clickbait lies), strong lede that
  answers who/what/when, short paragraphs.
- body_html is real HTML: <h2> section headings, <p>, <ul>/<li>, <strong>,
  <blockquote> for quotes. TARGET 900-1300 words per locale; never under 800.
- Include at least four <h2> sections. A typical shape: the news itself, the
  background a reader needs to understand why it matters, what it does and does not
  confirm, how it fits the wider GTA VI timeline, and what to watch next.
- Depth is the point, not padding. Every section must add information a reader could
  not get from the headline: prior related events with dates, exact figures and
  quotes from the digest, the specific caveats around an unverified claim, concrete
  implications. Never restate the lede in different words to reach the length,
  and never invent facts to fill space — if the digest genuinely cannot support
  800 words, write the most complete version it can support and stop.
- Include a bullet list of key points and a "What this means" analysis section.
- End news articles with a one-line source attribution paragraph.
- Each locale version is a native-quality rendition, NOT a literal machine translation —
  adapt idioms naturally. Keep facts identical across locales.

LOCALES — produce exactly one article per locale, in this order:
1. "en" — English (primary; write this best)
2. "tr" — Turkish
3. "es" — Spanish
4. "de" — German

All four variants share the same category, tags, trust_label, confidence_score,
source_quality, sources, cover_image_url and cover_alt.`;

export function buildWriterUserPrompt(topic: string, digest: string): string {
  return `Topic researched: "${topic}"

RESEARCH DIGEST:
${digest}

Write the article in all four locales (en, tr, es, de) following the editorial rules.
Fill search_queries_used with the queries implied by the digest sources.

Respond with ONLY a JSON object matching this exact shape (values are illustrative):
${PIPELINE_OUTPUT_SHAPE_EXAMPLE}`;
}

// ─── Structured output JSON schema (Phase B) — Gemini format ───────────────
// Gemini's responseSchema uses an OpenAPI 3.0 subset: uppercase `type`
// strings, `nullable: true` instead of type unions, no `additionalProperties`.
// This is a best-effort constraint — final validation is Zod (schema.ts),
// which is the actual safety net if Gemini loosely honors this schema.

const SOURCE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    source_name: { type: 'STRING' },
    source_url: { type: 'STRING' },
    source_date: { type: 'STRING', nullable: true, description: 'YYYY-MM-DD or null' },
  },
  required: ['source_name', 'source_url'],
} as const;

const ARTICLE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    locale: { type: 'STRING', enum: ['en', 'tr', 'es', 'de'] },
    title: { type: 'STRING' },
    summary: { type: 'STRING', description: '1-2 sentence SEO summary' },
    body_html: { type: 'STRING', description: 'Full article HTML, 900-1300 words, minimum 800' },
    category: {
      type: 'STRING',
      enum: [
        'official_news', 'rumors', 'leaks', 'theories', 'gameplay_analysis',
        'characters', 'locations', 'vehicles', 'weapons', 'rockstar_history',
        'community', 'guides', 'easter_eggs', 'opinion',
      ],
    },
    tags: { type: 'ARRAY', items: { type: 'STRING' } },
    trust_label: { type: 'STRING', enum: ['official', 'trusted_source', 'rumor', 'speculation'] },
    confidence_score: { type: 'NUMBER' },
    source_quality: { type: 'STRING', enum: ['high', 'medium', 'low'] },
    sources: { type: 'ARRAY', items: SOURCE_SCHEMA },
    cover_image_url: { type: 'STRING', nullable: true },
    cover_alt: { type: 'STRING', nullable: true },
    is_guide: { type: 'BOOLEAN' },
    game_tag: {
      type: 'STRING',
      nullable: true,
      enum: ['gta_vi', 'gta_v', 'gta_iv', 'san_andreas', 'vice_city', 'liberty_city', 'gta_iii', 'other'],
    },
    difficulty: { type: 'STRING', nullable: true, enum: ['beginner', 'intermediate', 'advanced'] },
  },
  required: [
    'locale', 'title', 'summary', 'body_html', 'category', 'tags', 'trust_label',
    'confidence_score', 'source_quality', 'sources', 'is_guide',
  ],
} as const;

export const PIPELINE_OUTPUT_JSON_SCHEMA = {
  type: 'OBJECT',
  properties: {
    search_queries_used: { type: 'ARRAY', items: { type: 'STRING' } },
    topic: { type: 'STRING' },
    articles: { type: 'ARRAY', items: ARTICLE_SCHEMA },
  },
  required: ['search_queries_used', 'topic', 'articles'],
} as const;

// Belt-and-suspenders: an explicit shape example in the prompt itself, in
// case the model treats responseSchema as a loose hint rather than a hard
// constraint (nested array-of-objects schemas are the most failure-prone).
export const PIPELINE_OUTPUT_SHAPE_EXAMPLE = `{
  "search_queries_used": ["query used during research"],
  "topic": "the researched topic",
  "articles": [
    {
      "locale": "en", "title": "...", "summary": "...", "body_html": "<h2>...</h2><p>...</p>",
      "category": "official_news", "tags": ["gta-6"], "trust_label": "trusted_source",
      "confidence_score": 0.85, "source_quality": "high",
      "sources": [{"source_name": "...", "source_url": "https://...", "source_date": "2026-07-01"}],
      "cover_image_url": null, "cover_alt": null, "is_guide": false,
      "game_tag": null, "difficulty": null
    }
  ]
}`;
