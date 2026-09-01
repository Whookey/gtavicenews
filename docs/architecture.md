# GTAViceNews V2 — architecture

## What this is

A GTA news site that runs itself. Sources are polled continuously, real events
are detected and de-duplicated, articles are written from retrieved source
text, fact-checked against it, localised into four languages, published, and
promoted — with no daily human step.

The unit of work is a **story** (one real-world event), not an article. That
single decision is what separates this from the system it replaced.

## Request path

```
Reader → Netlify CDN → Next.js (ISR cache) → Supabase (anon key, RLS)
```

Pages render from `src/lib/db/queries.ts`, where every query is wrapped in
`unstable_cache` with a tag. At a 60-second window, a hundred thousand
concurrent readers on the homepage produce one database query, not a hundred
thousand. Publication calls `revalidateTag` so breaking news does not wait out
the window.

## Newsroom path

```
netlify/functions/newsroom-cycle.mts        (schedule: */5)
  └─> newsroom-tick-background.mts          (15-minute budget)
        ├─ monitorSources()   poll feeds → signals
        ├─ clusterSignals()   signals → stories
        ├─ queue writable stories
        └─ runWorker()        drain the job queue
```

The split is deliberate. Noticing a story is seconds of network I/O; writing
one is a minute of model time. Sharing an invocation would bound the polling
cadence to the slowest article.

### Stages

| Stage | Module | What it does |
|---|---|---|
| Monitor | `newsroom/monitor.ts` | Conditional-GET poll of 17 sources; keyword relevance gate |
| Cluster | `newsroom/cluster.ts` | Groups signals into stories; derives confirmation + importance |
| Retrieve | `newsroom/retrieve.ts` | Fetches the actual publisher articles |
| Write | `newsroom/write.ts` | Brief → article, from retrieved text only |
| Fact check | `newsroom/write.ts` | Verifies each claim against its cited source |
| Gate | `newsroom/qc.ts` | Deterministic checks; final say |
| Publish | `newsroom/publish.ts` | Insert, revision, slug allocation |
| Translate | `newsroom/translate.ts` | One independent pass per locale |
| Social | `newsroom/social.ts` | Composes and queues X posts |
| Refresh | `newsroom/refresh.ts` | Updates existing articles as facts move |
| Evergreen | `newsroom/evergreen.ts` | Writes from the editorial backlog |

## Why the old system failed

Documented here because the failures shaped every design decision above.

1. **A model name, not a chain.** The pipeline named `gemini-flash-latest`.
   That model returns 503 on the free tier. 64 of 74 runs in a fortnight
   failed and the site published nothing for six days. → `lib/ai/provider.ts`
   walks a fallback chain across models and providers.

2. **Four languages in one call.** The writer emitted all four locales in a
   single response and hit `maxOutputTokens`, losing the English article too.
   → one canonical article, then independent per-locale jobs.

3. **A topic rota, not a newsroom.** Cron woke at 09:00, picked a topic from a
   hard-coded list, and asked a model to find something about it. It could not
   notice a Rockstar post at 14:07 and wrote two articles on a day with no
   news. → continuous source monitoring; volume follows events.

4. **Model-supplied citations.** Research used Google Search grounding, so the
   model decided what the sources were. → we retrieve; the model only writes
   from text we hold.

5. **Invisible failure.** Background functions return 202 before the handler
   runs, so everything after was unobservable. → every stage writes to
   `newsroom_events`; the admin dashboard reads it back.

6. **Timestamped slugs.** `Date.now().toString(36)` on every slug meant no URL
   was ever stable and a re-publish created a second URL. → stable slugs,
   uniqueness handled at insert.

## Data model

`stories` is the spine. Signals attach to a story; articles hang off it. When
new signals arrive on a published story it moves to `updating`, which routes it
to the refresh path — updating the piece that already ranks instead of
publishing a competitor to it.

`entities` is one polymorphic table (character/location/vehicle/…) rather than
five near-identical ones. `article_entities` links them, which is what makes
internal linking and entity pages work.

Locales are rows, never columns. Adding a language is an INSERT plus a message
file.

## Key invariants

- **No sources, no publication.** Enforced in `runQC`, unconditional.
- **A link in an article body must be to a domain we retrieved.** This is the
  check that catches a fabricated citation.
- **Certainty is derived from who carried the story**, never from how
  significant it would be if true.
- **Every job is idempotent** via `jobs.idempotency_key` (UNIQUE).
- **A failed refresh leaves the published article untouched.**

## See also

- [`content-pipeline.md`](./content-pipeline.md)
- [`seo.md`](./seo.md)
- [`operations.md`](./operations.md)
