# GTAViceNews

A Grand Theft Auto news site that runs itself.

Sources are polled every five minutes, real events are detected and
de-duplicated, articles are written from retrieved source text, fact-checked
against it, localised into four languages, published, and promoted on X — with
no daily human step.

## Stack

Next.js 15 (App Router) · Supabase (Postgres + RLS) · Netlify (ISR, scheduled +
background functions) · Gemini with OpenAI fallback

## Getting started

```bash
cp .env.local.example .env.local   # then fill it in
npm install
npm run dev
```

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm test` | 38 unit tests, no network |
| `npm run newsroom cycle` | Poll sources, cluster, queue work |
| `npm run newsroom worker` | Drain the job queue |
| `npm run audit` | Full production audit; exits non-zero on failure |

## Documentation

- [Architecture](docs/architecture.md) — how it fits together, and why the
  previous version failed
- [Content pipeline](docs/content-pipeline.md) — how an article gets made
- [SEO](docs/seo.md) — URLs, hreflang, structured data, sitemaps
- [Operations](docs/operations.md) — the dashboard, modes, what to do when
  something breaks

## The one rule

A claim that cannot be traced to retrieved source text is not published. Every
other rule in this codebase is downstream of that one.
