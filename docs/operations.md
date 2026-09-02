# Operations

## Daily human work

None. The system monitors, writes, translates, publishes, promotes and
refreshes on its own. The dashboard exists so you can *see* that, not so you
have to drive it.

## The dashboard

`/admin` — password from `ADMIN_PASSWORD`, cookie signed with `ADMIN_SECRET`.

The health light is driven by **time since last publish**, because that is the
failure this project actually had: every component reported healthy for
seventeen days while nothing reached readers.

| Light | Meaning |
|---|---|
| GREEN | Published within 12h, queue healthy |
| YELLOW | 12-24h since publish, or several sources failing |
| RED | 24h+ since publish, or more than 5 failed jobs |
| PAUSED | Newsroom disabled, or mode is `paused` |

## Modes

| Mode | Publishes/hr | Importance floor | When |
|---|---|---|---|
| `normal` | 4 | 45 | Default |
| `launch` | 8 | 35 | GTA VI launch week |
| `extreme` | 16 | 30 | Launch day itself |
| `paused` | 0 | — | Stop publishing, keep monitoring |

One click in the dashboard, or `setMode()` / `setLaunchFlag()` in code.

The importance floor *drops* in launch mode because the volume of genuinely
newsworthy developments rises. It never drops far enough to make unsourced
material publishable — sourcing is enforced separately and unconditionally in
the quality gate.

`autoDetectLaunch()` escalates on its own when three or more independent
outlets carry a confirmed, high-importance release story within an hour. That
pattern does not occur on an ordinary day, and a false positive costs a few
hours of faster polling — nothing gets published that otherwise would not.

## Running things by hand

```bash
npm run newsroom cycle      # poll sources, cluster, queue work
npm run newsroom worker     # drain the job queue
npm test                    # 38 unit tests, no network
npx tsx scripts/audit.ts    # full production audit
npx tsx scripts/backup-content.ts
```

## When something is wrong

**Nothing published for hours.** `/admin` → recent errors. Most likely every
model in a chain is failing, or the importance floor is above everything in the
pool. `newsroom_events` has the detail, filtered by stage.

**A source shows a fail streak.** Feeds move. Check `last_error` in the source
health panel. The poller backs off geometrically (1x, 2x, 4x... capped at 16x),
so a dead source costs almost nothing — fix or replace the endpoint in
`news_sources`.

**A bad article went live.** `rollbackArticle(id, revision)` restores any
stored revision. `softDeleteArticle(id, reason)` removes it from every public
query without destroying it.

**The queue is stuck.** `reclaimStuckJobs()` releases jobs whose worker was
killed mid-flight; it also runs automatically each cycle. "Retry failed jobs"
in the dashboard resets attempt counts.

**Articles are being held.** That is the gate working. The reasons are in
`newsroom_events` under stage `write` or `factcheck`. Persistent holds for the
same reason usually mean a prompt needs adjusting — bump the version in
`prompts.ts` so the change is traceable.

## Backups

`npx tsx scripts/backup-content.ts` writes a full paginated JSON export plus a
storage manifest to `backups/<timestamp>/`. Run it before any destructive
migration.

The V2 cutover backup is in `backups/2026-09-01T16-02-58-548Z` — 160 articles,
436 sources, 120 forum threads, 2 profiles.

## Model providers

Verified live via `/api/health?probe=1`:

| Provider | State |
|---|---|
| Gemini | Works on every model in the write chain (key replaced 2026-09-02) |
| OpenAI | Works, funded |

A Gemini key can be valid and still be out of its **daily** allowance on the
better models while the lite one keeps answering — which is what happened on
2026-09-01, and what `parkedModels` in `provider.ts` exists to handle. A
model that returns 429 with a quota message rather than a short retry hint is
stood down for twenty minutes instead of being asked again on every request;
`/api/health` lists what is currently parked.

The probe asks the first model in the write chain, not the cheapest one. It
used to ask `gemini-3.1-flash-lite` and therefore reported healthy right
through an outage of the three models above it.

Both respond, so the cross-provider fallback in `lib/ai/provider.ts` is real
rather than nominal — a chain that runs out of Gemini models now lands on
`gpt-4.1` instead of failing the job. Gemini stays first because it is
cheaper; OpenAI is what makes an outage survivable.

The pacing in `provider.ts` (~17rpm per provider) still applies, because
Gemini's free tier is per model per minute and a worker pass fires twenty
calls in seconds without it.

Re-check with the probe endpoint rather than assuming a key works. Presence of
an environment variable says nothing about whether it is funded — that
distinction cost this project a week.

## The binding constraint: the X API, by choice

X is the tier that bites. Observed live: eight posts, then 402 for the rest of
the day, well under the 500-a-month free allowance. The free tier meters per
day as well, and it does not degrade — it refuses.

**Staying on the free tier is a decision, not an oversight.** Raising it means
X API Basic at $200/month, and the account does not return enough traffic to
justify that. So the cap is ours instead of theirs: `sendQueuedPosts` checks
its own budget before reading the queue, and posts that will not fit stay
queued rather than burning their three attempts against a wall.

| Variable | Default |
|---|---|
| `X_DAILY_POST_BUDGET` | 10 |
| `X_MONTHLY_POST_BUDGET` | 450 |

A 402 or 429 does not count as an attempt — it is the tier saying "not today",
not the post saying anything about itself, so it is held six hours with its
attempt given back.

Do not remove this budget as a workaround. It is the intended behaviour.

## Cost control

`ai_usage` records every model call with an estimated cost, queryable by task
and model. Task-to-model routing lives in `lib/ai/provider.ts`: classification
and clustering run on lite models, writing and fact-checking on the standard
tier. Nothing routes to a pro model, because nothing needs to.

Clustering is string similarity rather than embeddings — an embedding pass over
250 signals per sweep would be a real bill for a judgement token overlap
already makes correctly.

## Environment

Required in Netlify:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | Public reads, RLS enforced |
| `SUPABASE_SERVICE_ROLE_KEY` | Newsroom writes. **Never client-side** |
| `GEMINI_API_KEY` | Primary model provider |
| `OPENAI_API_KEY` | Fallback provider |
| `CRON_SECRET` | Guards the background worker and revalidation |
| `ADMIN_PASSWORD` / `ADMIN_SECRET` | Dashboard access |
| `X_API_KEY` / `_SECRET` / `X_ACCESS_TOKEN` / `_SECRET` | Posting to X |
| `X_DAILY_POST_BUDGET` / `X_MONTHLY_POST_BUDGET` | Optional; default 10 / 450 |
| `INDEXNOW_KEY` | Push new URLs to Bing, Yandex, Seznam, Naver. Public by design |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional; Search Console ownership |
| `NEXT_PUBLIC_BING_SITE_VERIFICATION` | Optional; Bing Webmaster ownership |
| `NEXT_PUBLIC_ADSENSE_*` | Ad client and slot ids (build-time) |

`NEXT_PUBLIC_*` variables are baked in at build time — setting them in Netlify
is not enough on its own, a deploy has to follow.
