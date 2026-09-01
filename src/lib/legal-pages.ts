/**
 * The trust pages.
 *
 * Kept as data rather than as six near-identical page components. Their
 * substance matters more than their plumbing: for a site whose articles are
 * written by an AI newsroom, the editorial policy is not boilerplate — it is
 * the document that separates disclosed automation from an undisclosed content
 * farm, and AdSense, Google News and readers all read it (#58, #129).
 *
 * English is authoritative. The other languages are provided where the wording
 * carries legal or trust weight; where a locale has no entry the English text
 * is served, which is better than an unreviewed machine translation of a
 * policy document.
 */

import { PUBLISHER, SITE_NAME } from '@/config/site';

export interface LegalPage {
  slug: string;
  title: string;
  updated: string;
  /** HTML. Rendered through the same `.prose` styles as an article. */
  body: string;
}

const UPDATED = '2026-09-01';

const EN: Record<string, LegalPage> = {
  about: {
    slug: 'about',
    title: `About ${SITE_NAME}`,
    updated: UPDATED,
    body: `
<p>${SITE_NAME} covers the Grand Theft Auto series: news, guides, and reference pages for GTA VI, GTA Online, and every earlier game in the series.</p>

<h2>How this site is made</h2>
<p>Our articles are researched and written by an automated newsroom — a set of AI systems that monitor sources, verify claims against them, and publish. This is disclosed on every article, which carries the byline "${PUBLISHER.byline}" and a list of the sources it was written from.</p>
<p>We do not invent human reporters. There are no fictional staff biographies or headshots on this site. The publication is the author, and the process below is how it works.</p>

<h2>What the newsroom actually does</h2>
<ol>
<li><strong>Monitors sources.</strong> Official Rockstar and Take-Two channels, platform announcements from PlayStation and Xbox, Steam, and established games publications are polled continuously.</li>
<li><strong>Groups reports into stories.</strong> When several outlets cover the same development, that is one story with several sources — not several articles.</li>
<li><strong>Retrieves the actual reporting.</strong> Articles are written from source text we have fetched, never from a model's recollection.</li>
<li><strong>Checks the claims.</strong> Every load-bearing fact is verified against the source that supports it. Claims that fail are removed or the article is held.</li>
<li><strong>Publishes with the chain intact.</strong> Sources appear at the bottom of the article so any claim can be traced.</li>
</ol>

<h2>What we will not do</h2>
<p>We do not publish a claim as fact without a source. We do not present rumour as confirmation — every article states whether its subject is confirmed, reported, unconfirmed, or our own analysis. We do not fabricate quotes, dates, prices, or statements attributed to Rockstar Games.</p>

<h2>Independence</h2>
<p>${SITE_NAME} is not affiliated with, endorsed by, or connected to Rockstar Games, Take-Two Interactive, or any of their subsidiaries. Grand Theft Auto is a trademark of Take-Two Interactive Software, Inc. The site is funded by advertising.</p>

<p>Editorial questions and corrections: <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a></p>
`,
  },

  'editorial-policy': {
    slug: 'editorial-policy',
    title: 'Editorial policy',
    updated: UPDATED,
    body: `
<p>This page describes the standards every article on ${SITE_NAME} is held to, and the mechanisms that enforce them.</p>

<h2>Sourcing</h2>
<p>No article publishes without at least one source. This is a hard constraint in the publishing system, not a guideline — an article that reaches the final gate with no source chain is rejected regardless of how good it looks.</p>
<p>Sources are ranked. Official channels — Rockstar Games, Take-Two, and the platform holders — carry the most weight. Established games publications are next. Community sources may raise our attention to a story but cannot, on their own, make a claim into a fact.</p>

<h2>Certainty labels</h2>
<p>Every article carries a label reflecting what is actually established:</p>
<ul>
<li><strong>Confirmed</strong> — stated by an official source.</li>
<li><strong>Reported</strong> — carried by trusted outlets, not officially confirmed.</li>
<li><strong>Unconfirmed</strong> — a single source, uncorroborated.</li>
<li><strong>Analysis</strong> — our reading of the available information, not a report of fact.</li>
</ul>
<p>These are derived from who is carrying the story, not from how significant it would be if true.</p>

<h2>Fact-checking</h2>
<p>Before publication, the claims in an article are verified against the source text they cite. A claim the source does not support is removed. Where too many claims fail, the article is held rather than published.</p>

<h2>Corrections and updates</h2>
<p>When new information changes a story, we update the existing article rather than publishing a second one. Updated articles show the date they were last changed, and previous versions are retained internally.</p>
<p>If you believe something on this site is wrong, write to <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a>. See our <a href="/en/corrections">corrections page</a>.</p>

<h2>AI disclosure</h2>
<p>Articles on this site are produced by automated systems under human editorial ownership. We consider this a matter of reader trust rather than compliance: the byline names the newsroom, the sources are published with every article, and this policy describes the process.</p>

<h2>Advertising</h2>
<p>The site carries advertising. Advertisers have no input into editorial content, no advance sight of articles, and no ability to influence how a product or company is covered.</p>
`,
  },

  corrections: {
    slug: 'corrections',
    title: 'Corrections',
    updated: UPDATED,
    body: `
<p>We correct mistakes. If an article on ${SITE_NAME} contains an error, tell us and we will fix it.</p>

<h2>How to report an error</h2>
<p>Email <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a> with the article's URL and what is wrong. If you can point to a source, that speeds things up considerably.</p>

<h2>How we handle corrections</h2>
<p>A factual error is corrected in the article itself, and the article's "updated" date changes. Where a correction materially changes what the article said, we say so in the text rather than quietly editing it away.</p>
<p>Every version of every article is retained internally, so a change is always traceable.</p>

<h2>Automated updates</h2>
<p>Articles about things that change — release dates, prices, platform availability — are re-examined on a schedule. When the facts have moved, the article is updated. This means an older article may have been revised since it was first published; the date shown reflects the most recent check.</p>
`,
  },

  contact: {
    slug: 'contact',
    title: 'Contact',
    updated: UPDATED,
    body: `
<p>Email <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a>.</p>

<h2>What to write about</h2>
<ul>
<li><strong>Corrections</strong> — an error in an article. Include the URL. See <a href="/en/corrections">corrections</a>.</li>
<li><strong>Editorial</strong> — questions about how we cover something, or how the site works.</li>
<li><strong>Advertising</strong> — placement enquiries.</li>
<li><strong>Rights</strong> — if you hold rights to material used on this site and want it removed or credited differently.</li>
</ul>

<p>${SITE_NAME} is an independent publication and is not affiliated with Rockstar Games or Take-Two Interactive. We cannot help with account problems, bans, refunds, or technical support for any Grand Theft Auto game — those go to Rockstar Support.</p>
`,
  },

  privacy: {
    slug: 'privacy',
    title: 'Privacy policy',
    updated: UPDATED,
    body: `
<p>This policy explains what ${SITE_NAME} collects and why.</p>

<h2>Analytics</h2>
<p>We use Google Analytics to understand which articles are read. It records pages visited, approximate location by country, and general device information. We do not use it to identify individuals.</p>

<h2>Advertising</h2>
<p>This site carries advertising served by Google AdSense. Google and its partners may use cookies to serve ads based on your prior visits to this and other websites. You can opt out of personalised advertising at <a href="https://www.google.com/settings/ads" rel="nofollow noopener" target="_blank">Google Ads Settings</a>, and manage broader controls at <a href="https://www.aboutads.info" rel="nofollow noopener" target="_blank">aboutads.info</a>.</p>

<h2>What we store</h2>
<p>We count article views in aggregate. We do not store your name, email address, or account details, because the site has no accounts. Your browser may store a theme preference locally; that never leaves your device.</p>

<h2>Your rights</h2>
<p>If you are in the EU or UK, you have rights of access, correction, and erasure over personal data. Since we hold no personal data tied to individual readers, there is generally nothing to retrieve — but you may write to <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a> with any question.</p>

<h2>Third parties</h2>
<p>Articles link to external sites. Their privacy practices are their own.</p>
`,
  },

  terms: {
    slug: 'terms',
    title: 'Terms of use',
    updated: UPDATED,
    body: `
<h2>Using this site</h2>
<p>${SITE_NAME} is provided for information. You may read, link to, and quote it with attribution. You may not republish articles wholesale or scrape the site for bulk redistribution.</p>

<h2>Accuracy</h2>
<p>We work from published sources and check claims against them, but reporting about unreleased games changes constantly. Nothing here is a guarantee of fact. Articles state their certainty level; treat them accordingly, and follow the sources for anything that matters to you.</p>

<h2>Trademarks</h2>
<p>Grand Theft Auto, GTA, Rockstar Games, and related marks are trademarks of Take-Two Interactive Software, Inc. This site is independent and unaffiliated. Trademarks are used for identification and commentary only.</p>

<h2>Media</h2>
<p>Images may originate from the publications we cite or from official promotional material, and are used for news reporting and commentary. If you hold rights to material here and want it removed or credited differently, write to <a href="mailto:${PUBLISHER.email}">${PUBLISHER.email}</a> and we will act on it.</p>

<h2>Liability</h2>
<p>The site is provided as is. We are not liable for decisions made on the basis of what you read here.</p>
`,
  },
};

export const LEGAL_SLUGS = Object.keys(EN);

export function getLegalPage(slug: string): LegalPage | null {
  return EN[slug] ?? null;
}
