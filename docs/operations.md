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

## The binding constraint: model quota

Verified live via `/api/health?probe=1` on 2026-09-01:

| Provider | State |
|---|---|
| Gemini | Works, but **free tier: 20 requests per minute per model** |
| OpenAI | Key is valid, **no credits remaining** |

So there is currently no real cross-provider fallback, and throughput is
capped by Gemini's per-minute limit. The newsroom paces itself to ~17rpm and
waits out the 429s it still hits, so this degrades throughput rather than
breaking anything — articles publish more slowly and some retries are wasted.

It becomes a real problem on a launch day, when `extreme` mode wants four
times the normal publishing rate and the quota will not supply it.

**Fixing it is a billing decision, not a code change.** Either:

* add credits at platform.openai.com (restores the fallback), or
* enable billing on the Gemini API key (raises the rate limit substantially).

Either one alone is enough. Both is better: two funded providers is the
configuration the fallback chain was designed for.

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
| `NEXT_PUBLIC_ADSENSE_*` | Ad client and slot ids (build-time) |

`NEXT_PUBLIC_*` variables are baked in at build time — setting them in Netlify
is not enough on its own, a deploy has to follow.
