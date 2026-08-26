# GTAViceNews

A cinematic, multilingual GTA 6 news & guides site built with **Astro 5**, **Tailwind CSS**, and a hand-crafted neon design system. Optimized for SEO, Lighthouse 85+, and zero-cost hosting on Netlify.

> Live target domain: **gtavicenews.com**
> Languages: **Türkçe (tr)**, **Español (es)**, **Deutsch (de)**

---

## Stack

| Layer | Tool |
|---|---|
| Framework | Astro 5 (static SSG) |
| Styling | Tailwind CSS + custom CSS |
| Animations | CSS keyframes + requestAnimationFrame |
| Content | Markdown / MDX via Astro Content Collections |
| Hosting | Netlify (free tier) |
| Source | GitHub |
| Analytics | Google Analytics 4 (placeholder) |
| Monetization | AdSense / affiliate slots (placeholder) |

---

## Local Development

```bash
# Install
npm install

# Run dev server (http://localhost:4321)
npm run dev

# Build for production
npm run build

# Preview built site
npm run preview
```

Requires **Node.js 18.17+ / 20.x recommended**.

---

## Project Structure

```
.
├── public/                  # Static assets (favicon, og images, robots.txt)
│   ├── og/default.svg       # Default Open Graph image (1200×630)
│   └── robots.txt
├── src/
│   ├── components/          # Astro components (Hero, Header, ArticleCard, ...)
│   ├── content/
│   │   ├── config.ts        # Content collection schemas
│   │   ├── news/            # News articles in TR/ES/DE (markdown)
│   │   └── guide/           # Guides in TR/ES/DE (markdown)
│   ├── i18n/                # Locale config + UI translations
│   ├── layouts/             # BaseLayout, ArticleLayout
│   ├── lib/                 # seo.ts, readTime.ts, content.ts
│   ├── pages/
│   │   ├── index.astro      # Root: auto-detects browser language
│   │   ├── 404.astro        # GTA "WASTED" themed 404
│   │   ├── tr/              # Turkish routes
│   │   ├── es/              # Spanish routes
│   │   └── de/              # German routes
│   └── styles/global.css    # Tailwind + neon design system
├── astro.config.mjs
├── tailwind.config.mjs
├── netlify.toml
└── package.json
```

---

## Multilingual Routes

| Locale | Home | News | Guides |
|---|---|---|---|
| Turkish (default) | `/tr/` | `/tr/haberler/` | `/tr/rehber/` |
| Spanish | `/es/` | `/es/noticias/` | `/es/guia/` |
| German | `/de/` | `/de/nachrichten/` | `/de/leitfaden/` |

The root `/` performs **client-side language detection** based on `navigator.language` and falls back to Turkish. Each article is linked across locales via `hreflang` and `translations` frontmatter.

---

## Writing a New Article

Each language is a separate file in `src/content/news/` or `src/content/guide/`. Frontmatter template:

```yaml
---
title: "Your Title (matching locale)"
description: "150–200 character SEO-optimized description."
publishedAt: 2026-05-20
updatedAt: 2026-05-22         # optional
author: "GTAViceNews Team"
category: "news"               # news | leaks | gameplay | characters | map | guides | release
tags: ["GTA 6", "Vice City"]
cover: "/covers/your-image.webp"  # optional, 1200×750 recommended
featured: false                # set true for homepage hero
draft: false                   # set true to hide
locale: "tr"                   # tr | es | de
slug: "your-url-slug"
translations:
  tr: "your-url-slug-tr"
  es: "your-url-slug-es"
  de: "your-url-slug-de"
keywords:
  - "primary keyword"
  - "secondary keyword"
---

Your markdown content here. Supports headings, lists, links, blockquotes, bold, code, etc.

## Use H2 for major sections

Always include internal links to other articles on the site to boost SEO.
```

Save the file as `<locale>-<slug>.md` (e.g. `tr-gta-6-yeni-fragman.md`) so all locales of an article live next to each other. The collection schema is enforced in `src/content/config.ts`.

---

## Configuring Google Analytics

1. Create a GA4 property at [analytics.google.com](https://analytics.google.com) and copy your **Measurement ID** (format `G-XXXXXXXXXX`).
2. Open `src/lib/seo.ts`.
3. Replace the placeholder constant:

   ```ts
   export const GA_MEASUREMENT_ID = 'G-XXXXXXXXXX';
   ```
4. Commit and redeploy. The GA snippet is automatically injected by `src/components/Seo.astro` when the constant is no longer the literal `GA_MEASUREMENT_ID` placeholder.

---

## Deployment to Netlify

1. Push the repository to GitHub (instructions below).
2. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project**.
3. Pick GitHub, authorize, and select the `gtavicenews` repository.
4. Build settings (auto-detected from `netlify.toml`):
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
   - **Node version**: 20
5. Click **Deploy site**. First build takes ~2 minutes.
6. **Custom domain**: in *Site settings → Domain management*, add `gtavicenews.com`.
   - Add CNAME / A records as Netlify instructs.
   - Enable HTTPS (Let's Encrypt is automatic, ~5 minutes after DNS propagation).
   - The `netlify.toml` already redirects `www.gtavicenews.com` → `gtavicenews.com`.

---

## Pushing to GitHub

```bash
git init
git add .
git commit -m "Initial commit: GTAViceNews v1"
git branch -M main
git remote add origin https://github.com/<your-username>/gtavicenews.git
git push -u origin main
```

After pushing, link the repo in Netlify (see Deployment).

---

## Google Search Console Setup

1. Go to [search.google.com/search-console](https://search.google.com/search-console).
2. Add **gtavicenews.com** as a property (Domain method preferred).
3. Verify via DNS TXT record.
4. Submit sitemap: `https://gtavicenews.com/sitemap-index.xml`
5. Add RSS feeds for faster indexing:
   - `https://gtavicenews.com/tr/rss.xml`
   - `https://gtavicenews.com/es/rss.xml`
   - `https://gtavicenews.com/de/rss.xml`
6. Inside the dashboard, manually request indexing for the homepage and 1–2 cornerstone articles per locale.

---

## SEO Features

- Dynamic `<title>` and `<meta description>` per page.
- Open Graph and Twitter Card meta tags.
- `hreflang` cross-linking for tr / es / de + `x-default`.
- Canonical URLs on every page.
- Auto-generated XML sitemap via `@astrojs/sitemap`.
- JSON-LD structured data: `WebSite`, `NewsArticle`, `BreadcrumbList`.
- Lazy-loaded images with explicit width/height.
- Per-locale RSS feeds.
- Mobile-first design, custom dark color scheme.

---

## Performance Notes

- All animations use **GPU-friendly properties** (`transform`, `opacity`).
- Particle background uses canvas + `IntersectionObserver` to pause off-screen.
- Heavy interactions (custom cursor) are disabled on touch / `prefers-reduced-motion`.
- Fonts are loaded via Google Fonts with `preconnect`.
- Images use lazy loading + `decoding="async"`.

---

## Ad revenue: what is in place and what is not

Three display units ship with the site: in-content (after the third top-level
paragraph), directly below the body, and above related articles. All three read
their slot id from `NEXT_PUBLIC_ADSENSE_SLOT_*` and render **nothing at all**
when the id is missing — an empty reserved box on every article looks broken and
earns nothing in return. See `.env.local.example` for where the ids come from.

Because these are `NEXT_PUBLIC_*`, they are baked in at build time: setting them
in Netlify is not enough, a build has to run afterwards.

Two things are deliberately left as decisions rather than code:

- **Auto ads.** If it is on, Google adds its own placements on top of these
  three. That sometimes raises revenue and often breaks the page, especially the
  interstitials on mobile. Turning both on at once for the first time makes it
  impossible to tell which change did what — measure the owned units for a week
  first.
- **Ad blockers.** The gaming audience is among the heaviest users of them, so a
  meaningful share of impressions will never happen. That is plan data, not a
  bug. The membership system already exists, so an "ad-free membership" is a
  small but real second revenue line later — and it would come from the most
  loyal reader, who is also the one most likely to be blocking.

---

## License

Code is MIT. **GTA**, **Grand Theft Auto**, **Vice City** and **Rockstar Games** are trademarks of **Take-Two Interactive**. This site is an independent fan project and is **not affiliated** with or endorsed by Rockstar Games. Use original artwork only — do not commit copyrighted images to this repo.

---

Built with ❤️ by the GTAViceNews Team — 19 · 11 · 2026.
