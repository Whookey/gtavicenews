# SEO

## URLs

`/{locale}/news/{slug}` — stable, readable, no timestamp.

Path segments are uniform across languages rather than localised. V1 localised
every segment, which meant a per-locale string in routing, the sitemap, the
social pipeline and the redirect map — and a fifth language was a code change
in all four. The localisation that earns its keep lives in the **slug**, which
is generated from the translated headline and carries the real search terms.

Old localised paths (`/tr/haberler/...`) are 301'd in middleware.

## Removed sections

Forum, theories, leaderboard and profile URLs are served **410**, not 301.

A 301 sending every removed URL to the homepage is a soft 404 on each one,
which Google treats as a quality signal against the whole site. 410 says
"deliberately removed" and drops them from the index quickly.

Handled at the edge in `netlify.toml`, so dead URLs cost no function
invocation. The two sections with an honest destination (theories, release
date) get a real 301 to the GTA VI hub instead.

## hreflang

Built from the database, listing only languages that **actually exist** for
that story. Advertising a translation that 404s is worse than advertising none:
the crawler follows it, finds nothing, and distrusts the whole cluster.

`x-default` points at the canonical language, which always exists.

## Structured data

- `NewsArticle` for time-bound reporting, plain `Article` for guides. Marking a
  how-to as NewsArticle to chase Google News eligibility misrepresents the
  content and is the kind of thing a manual review penalises.
- `BreadcrumbList` on every article, hub and entity page.
- `FAQPage` **only** when the article genuinely carries two or more questions.
  The writer is instructed to return an empty array otherwise, and
  `faqSchema()` returns null rather than inventing filler.
- `citation` on articles — real retrieved URLs, so they can be declared.
- `VideoGame` on game hubs.
- Author is the **organisation**. There is no human reporter, and inventing one
  to satisfy an E-E-A-T checklist would make the lie machine-readable.

## Sitemaps

| File | Contents | Cache |
|---|---|---|
| `/sitemap.xml` | Indexable canonical content only | 1h |
| `/news-sitemap.xml` | Google News format, **last 48h only** | 5m |
| `/{locale}/feed.xml` | Per-locale RSS | 10m |

The news sitemap is time-bounded because Google ignores the file if it contains
older entries — "everything we have" is exactly the wrong content for it.

Search pages are `noindex` and disallowed in robots.txt: every query string is
a new URL with no unique value, and a crawler let loose on them generates
unlimited thin pages.

## Freshness vs. cache

Feeds are cached 60-300s so a traffic spike is absorbed by the CDN rather than
the database. Publication calls `/api/revalidate` (authenticated with
`CRON_SECRET`) to expire the affected tags, so breaking news appears
immediately instead of waiting out the window.

## Discover and News

Both need a large image preview to be eligible for the card treatments that
carry their traffic, so `max-image-preview: large` is set site-wide. Beyond
that they want the same things this system already does: real images, clean
headlines, correct dates, fast mobile pages, and a publisher identity that
holds up.

No clickbait — `runQC` rejects headlines matching "you won't believe", "this
one trick", "shocking".
