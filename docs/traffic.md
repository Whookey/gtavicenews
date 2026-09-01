# Being found

## What is automatic

**Sitemaps.** `/sitemap.xml` and `/news-sitemap.xml`, both listed in
`robots.txt`. The news sitemap is what Google reads for the News surfaces.

**IndexNow.** Every publish and revision pushes its URL to Bing, Yandex,
Seznam and Naver through `revalidateForArticle`. Google does not participate,
so this is not a replacement for the news sitemap — different engines, both
cheap. Failure is swallowed: an article must never fail to publish because a
search engine was unreachable.

The key is public by design and lives at `/<key>.txt`. A first submission can
return 403 while the engine is still validating that file; it clears in
minutes.

For a bulk resubmission — after a mass edit, say — `npx tsx
scripts/submit-index.ts`. Not something to schedule: repeatedly submitting
unchanged URLs is what the protocol asks publishers not to do.

**hreflang** is derived from which translations actually exist in the
database, never from the locale registry. A language that has not been
written is not advertised.

**Structured data.** NewsArticle for news, Article for reference pages,
BreadcrumbList everywhere, FAQPage where a real FAQ exists, VideoGame on the
game hubs.

**`max-image-preview: large`.** Required for Discover. Combined with covers
that are now genuinely at least 1200px wide, articles are eligible for the
surfaces that carry most of a games site's traffic.

**RSS**, one feed per locale, with `<link rel="alternate">` autodiscovery.

## What needs an account, so it needs you

* **Google Search Console** — verify the property, then submit both sitemaps.
  Set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` to the meta token and redeploy,
  or use the DNS method.
* **Bing Webmaster Tools** — `NEXT_PUBLIC_BING_SITE_VERIFICATION`. Bing also
  imports from Search Console, which is faster.
* **Google Publisher Center** — for Google News. The site is eligible: news
  sitemap, per-article bylines, a stated editorial policy, and disclosed
  automation.

`NEXT_PUBLIC_*` variables are compiled in at build time, so setting them in
Netlify is not enough on its own — a deploy has to follow.

## Where the traffic actually comes from

Two different engines, and the site needs both.

**News** decays. A story about a Rockstar announcement earns for two days and
then approximately nothing. It is worth being fast for, which is what the
five-minute monitoring cycle and IndexNow are for, but it does not
accumulate.

**Reference pages** do accumulate. "How big is the GTA 6 map" is searched
every day and will be for years, and no feed will ever announce it — nothing
in a news pipeline would ever write it. `editorial_topics` seeds the launch
cluster, `analyzeGaps` finds holes in what the site already covers, and the
daily maintenance pass queues two a day.

Twenty seeded topics existed unwritten until they were queued by hand. They
target the highest-volume queries this site will ever have a claim to. The
lesson is worth keeping: a backlog that fills at two a day is fine for topics
that trickle in from gap analysis, and wrong for a launch cluster that needs
to exist months before the launch.

```bash
npx tsx scripts/queue-evergreen.ts   # queue every open topic at once
```

## Advertising

Ads are placement-addressed (`<AdSlot placement="article-mid" />`) and never
name a network, so adding or swapping one is a change to `AdSlot.tsx` alone.

Every slot reserves its height before the ad arrives. An unreserved slot
shoves the paragraph the reader was on down the screen mid-read, which is both
the worst thing ads do to a news site and a direct CLS penalty.

Index pages only carry an inline unit when there are more than nine cards
below it, so a thin page never shows more advertising than content.

**Consent Mode v2** is set in `<head>` before any tag loads, defaulting every
consent type to denied. Google has not served personalised ads to EEA, UK or
Swiss traffic without it since March 2024, and this site publishes in German
and Spanish. The consent dialogue itself is Google's own CMP, configured in
the AdSense dashboard under Privacy & messaging — it needs no code here, and
it calls `consent update` when the reader answers.

`ads.txt` declares the publisher account. Without it most buyers will not bid.
