/**
 * Tests for the logic that decides what gets published.
 *
 * Node's built-in runner, no framework. Every case here is either a rule the
 * site's credibility depends on, or a bug this code actually had — the CDATA
 * case cost 70 feed items a sweep, and the "null" placeholder case rejected
 * every article as a duplicate.
 *
 *   npm test
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { parseFeed, decodeEntities } from '../src/lib/newsroom/feeds';
import { scoreRelevance, subjectFocus } from '../src/lib/newsroom/monitor';
import { tokenize, similarity, confirmationOf, importanceOf } from '../src/lib/newsroom/cluster';
import { runQC, slugify, sanitizeHtml, countWords } from '../src/lib/newsroom/qc';
import { extractText } from '../src/lib/newsroom/retrieve';
import { languageAlternates, faqSchema, articleSchema } from '../src/lib/seo';
import { decayHorizon } from '../src/lib/newsroom/publish';
import { chainFor, isProviderCredentialError, isRetryableStatus, retryAfterMs } from '../src/lib/ai/provider';

// ─── Feed parsing ──────────────────────────────────────────────────────────

describe('feed parsing', () => {
  test('reads a plain RSS item', () => {
    const xml = `<rss><channel><item>
      <title>GTA 6 Delayed Again</title>
      <link>https://example.com/a</link>
      <guid>abc-123</guid>
      <pubDate>Mon, 01 Sep 2026 10:00:00 GMT</pubDate>
      <description>Rockstar confirmed the change.</description>
    </item></channel></rss>`;

    const [item] = parseFeed('rss', xml);
    assert.equal(item.title, 'GTA 6 Delayed Again');
    assert.equal(item.url, 'https://example.com/a');
    assert.equal(item.externalId, 'abc-123');
    assert.ok(item.publishedAt?.startsWith('2026-09-01'));
  });

  /**
   * Regression. A CDATA section contains no `>` until its terminator, so a
   * naive tag-strip matched the whole thing and blanked the title — which
   * silently dropped every item from IGN and GamesRadar.
   */
  test('keeps CDATA-wrapped titles', () => {
    const xml = `<rss><channel><item>
      <title><![CDATA[GTA 6 Removes The Series' Worst Feature]]></title>
      <link>https://example.com/b</link>
    </item></channel></rss>`;

    const [item] = parseFeed('rss', xml);
    assert.equal(item.title, "GTA 6 Removes The Series' Worst Feature");
  });

  test('falls back to Atom when a feed labelled rss is actually Atom', () => {
    const xml = `<feed><entry>
      <title>Grand Theft Auto VI: An Extended Look</title>
      <link rel="alternate" href="https://youtube.com/watch?v=x"/>
      <id>yt:video:x</id>
      <published>2026-08-27T12:00:00Z</published>
    </entry></feed>`;

    const items = parseFeed('rss', xml);
    assert.equal(items.length, 1);
    assert.equal(items[0].url, 'https://youtube.com/watch?v=x');
  });

  test('skips items with no usable link', () => {
    const xml = `<rss><channel><item><title>Orphan</title></item></channel></rss>`;
    assert.equal(parseFeed('rss', xml).length, 0);
  });

  test('decodes numeric and named entities', () => {
    assert.equal(decodeEntities('Rockstar&#8217;s &amp; Take-Two'), 'Rockstar’s & Take-Two');
  });

  test('parses Steam news JSON, converting seconds to milliseconds', () => {
    const json = JSON.stringify({
      appnews: { newsitems: [{ gid: '1', title: 'Update', url: 'https://s.com/1', date: 1756713600 }] },
    });
    const [item] = parseFeed('steam_news', json);
    assert.equal(item.title, 'Update');
    assert.equal(new Date(item.publishedAt!).getUTCFullYear(), 2025);
  });
});

// ─── Relevance ─────────────────────────────────────────────────────────────

describe('relevance scoring', () => {
  test('scores a GTA VI headline highly', () => {
    const { score, gameKey } = scoreRelevance('GTA 6 release date confirmed by Rockstar');
    assert.equal(gameKey, 'gta6');
    assert.ok(score >= 90, `expected >=90, got ${score}`);
  });

  /**
   * Regression. "Leaked DLSS 5 Mod Shows How Nvidia's AI Filter Can Mess With
   * Your Games" mentioned GTA only in its blurb and still became a story.
   */
  test('drops articles that mention GTA only in the summary', () => {
    const { score } = scoreRelevance(
      'Nvidia DLSS 5 launches this week',
      'The filter was tested on several titles including GTA 5.',
    );
    assert.ok(score < 40, `expected below the ingest floor, got ${score}`);
  });

  test('rejects cheat and money-farm spam outright', () => {
    assert.equal(scoreRelevance('GTA 5 money drop mod menu free download').score, 0);
  });

  test('subject focus separates "GTA 6 does X" from "X, blames GTA 6"', () => {
    assert.equal(subjectFocus('GTA 6 Removes Its Most Hated Sprint Mechanic', 'gta6'), 1);
    assert.equal(subjectFocus('Squadron 42 delayed to 2027, with dev blaming GTA 6', 'gta6'), 0.5);
  });
});

// ─── Clustering ────────────────────────────────────────────────────────────

describe('clustering', () => {
  test('strips words common to every GTA headline', () => {
    const tokens = tokenize('GTA 6 News Update: Vice City Map Revealed');
    assert.ok(!tokens.has('gta'));
    assert.ok(!tokens.has('news'));
    assert.ok(tokens.has('vice'));
    assert.ok(tokens.has('revealed'));
  });

  test('two syndications of one story cluster together', () => {
    const a = tokenize("GTA 6 Removes The Series' Worst Feature");
    const b = tokenize('GTA 6 Removes Its Most Hated Sprint Mechanic Feature');
    assert.ok(similarity(a, b) >= 0.34, `similarity too low: ${similarity(a, b)}`);
  });

  test('a single shared word is never a match', () => {
    assert.equal(similarity(tokenize('GTA 6 map revealed'), tokenize('GTA 6 map details leaked')), 0);
  });

  test('unrelated GTA stories stay apart', () => {
    const a = tokenize('Rockstar confirms no microtransactions in GTA 6');
    const b = tokenize('One dedicated fan found the real-life location of Jason and Lucia');
    assert.ok(similarity(a, b) < 0.34, `similarity too high: ${similarity(a, b)}`);
  });

  const signal = (over: Partial<Record<string, unknown>> = {}) => ({
    id: 'x', source_key: 'vgc', title: 'GTA 6 news', summary: null,
    url: 'https://vgc.com/a', game_key: 'gta6', relevance: 100,
    published_at: new Date().toISOString(), raw: { tier: 'trusted', reliability: 80 },
    ...over,
  }) as Parameters<typeof confirmationOf>[0][number];

  test('an official source alone is enough to be confirmed', () => {
    assert.equal(confirmationOf([signal({ raw: { tier: 'official', reliability: 100 } })]), 'confirmed');
  });

  test('one trusted outlet is unconfirmed, two are reported', () => {
    assert.equal(confirmationOf([signal()]), 'unconfirmed');
    assert.equal(
      confirmationOf([signal(), signal({ source_key: 'eurogamer', url: 'https://eurogamer.net/a' })]),
      'reported',
    );
  });

  test('three Google News copies of one blog are not three sources', () => {
    const dup = [
      signal({ source_key: 'gnews_gta6', url: 'https://kotaku.com/a' }),
      signal({ source_key: 'gnews_rockstar', url: 'https://kotaku.com/a' }),
      signal({ source_key: 'gnews_gtaonline', url: 'https://kotaku.com/a' }),
    ];
    assert.equal(confirmationOf(dup), 'unconfirmed');
  });

  /**
   * Regression. Event keywords alone carried a single-source item about a
   * Godzilla remaster to importance 87, above corroborated GTA VI reporting.
   */
  test('a single publisher is capped below a corroborated story', () => {
    const solo = importanceOf([signal({ title: 'GTA 6 release date announced confirmed reveal launch' })], 100);
    assert.ok(solo <= 58, `single-source ceiling breached: ${solo}`);

    const corroborated = importanceOf([
      signal({ title: 'GTA 6 release date announced' }),
      signal({ source_key: 'eurogamer', url: 'https://eurogamer.net/a', title: 'GTA 6 release date announced' }),
      signal({ source_key: 'ign', url: 'https://ign.com/a', title: 'GTA 6 release date announced' }),
    ], 100);
    assert.ok(corroborated > solo, 'corroboration must outrank a lone report');
  });
});

// ─── Quality gate ──────────────────────────────────────────────────────────

describe('quality gate', () => {
  const base = {
    title: 'Rockstar Confirms No Microtransactions in GTA 6',
    standfirst: 'The studio ruled out real-money purchases in an interview published this week.',
    bodyHtml: `<p>${'Rockstar said the game ships without in-game purchases. '.repeat(30)}</p><p>${'The studio also addressed generative AI in a separate answer. '.repeat(30)}</p>`,
    contentType: 'news',
    confirmation: 'reported',
    sourceUrls: ['https://eurogamer.net/story'],
  };

  test('accepts a well-formed article', () => {
    const r = runQC(base);
    assert.equal(r.ok, true, r.errors.join('; '));
  });

  /** The one rule that cannot be traded away for any other quality signal. */
  test('refuses to publish without a source', () => {
    const r = runQC({ ...base, sourceUrls: [] });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some(e => e.includes('source chain')));
  });

  test('rejects machine-writing tells', () => {
    const r = runQC({
      ...base,
      bodyHtml: `<p>In the ever-evolving world of gaming, ${'Rockstar said many things. '.repeat(60)}</p>`,
    });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some(e => e.includes('banned construction')));
  });

  test('holds an article that overclaims certainty', () => {
    const r = runQC({
      ...base,
      confirmation: 'speculation',
      bodyHtml: `<p>Rockstar confirmed the release date. ${'More detail followed in the same interview. '.repeat(40)}</p>`,
    });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some(e => e.includes('confirmed')));
  });

  /** The check that catches a fabricated citation. */
  test('rejects a link to a domain we never retrieved', () => {
    const r = runQC({
      ...base,
      bodyHtml: `${base.bodyHtml}<p>See <a href="https://totally-made-up-source.example/x">the report</a>.</p>`,
    });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some(e => e.includes('not among the retrieved sources')));
  });

  test('allows a link to a source we did retrieve', () => {
    const r = runQC({
      ...base,
      bodyHtml: `${base.bodyHtml}<p>See <a href="https://eurogamer.net/story">the report</a>.</p>`,
    });
    assert.equal(r.ok, true, r.errors.join('; '));
  });

  test('length floors follow the content type', () => {
    const short = '<p>Rockstar confirmed the change today, and said more would follow.</p>';
    assert.equal(runQC({ ...base, bodyHtml: short, contentType: 'guide' }).ok, false);
    // The same text as a breaking flash clears its own, much lower floor.
    assert.ok(countWords(short) < 350);
  });

  test('rejects a near-duplicate of something already live', () => {
    const r = runQC({
      ...base,
      recentTitles: ['Rockstar Confirms No Microtransactions in GTA 6'],
    });
    assert.equal(r.ok, false);
    assert.ok(r.errors.some(e => e.includes('near-duplicate')));
  });
});

// ─── Sanitising ────────────────────────────────────────────────────────────

describe('html sanitising', () => {
  test('removes script tags entirely', () => {
    const out = sanitizeHtml('<p>Safe</p><script>alert(1)</script>');
    assert.ok(!out.includes('alert'));
    assert.ok(out.includes('<p>Safe</p>'));
  });

  test('strips event handlers and inline styles', () => {
    const out = sanitizeHtml('<p onclick="steal()" style="color:red">Text</p>');
    assert.equal(out, '<p>Text</p>');
  });

  test('drops javascript: links but keeps https ones', () => {
    assert.ok(!sanitizeHtml('<a href="javascript:alert(1)">x</a>').includes('javascript'));
    const ok = sanitizeHtml('<a href="https://eurogamer.net/a">x</a>');
    assert.ok(ok.includes('rel="nofollow noopener"'));
  });
});

// ─── Slugs ─────────────────────────────────────────────────────────────────

describe('slugs', () => {
  /** V1 appended Date.now() to every slug, so no URL was ever stable. */
  test('are stable and carry no timestamp', () => {
    const a = slugify('Rockstar Confirms No Microtransactions in GTA 6');
    assert.equal(a, 'rockstar-confirms-no-microtransactions-in-gta-6');
    assert.equal(a, slugify('Rockstar Confirms No Microtransactions in GTA 6'));
    assert.ok(!/\d{6,}/.test(a));
  });

  test('transliterate Turkish and Spanish characters', () => {
    assert.equal(slugify("GTA 6'da Mikro Ödeme Olmayacak"), 'gta-6da-mikro-odeme-olmayacak');
    assert.equal(slugify('GTA 6 no tendrá microtransacciones'), 'gta-6-no-tendra-microtransacciones');
  });

  test('never end mid-word', () => {
    const s = slugify('a'.repeat(30) + ' ' + 'b'.repeat(60));
    assert.ok(!s.endsWith('-'));
    assert.ok(s.length <= 72);
  });
});

// ─── Retrieval ─────────────────────────────────────────────────────────────

describe('article extraction', () => {
  test('pulls paragraphs and drops chrome', () => {
    const html = `<html><head><meta property="og:title" content="Real Headline"></head>
      <body><nav><p>Home About Contact Subscribe Newsletter Sign Up Now</p></nav>
      <article><p>${'Rockstar said the feature was cut because it was too complicated. '.repeat(3)}</p></article>
      <script>tracking()</script></body></html>`;

    const { text, title } = extractText(html);
    assert.equal(title, 'Real Headline');
    assert.ok(text.includes('too complicated'));
    assert.ok(!text.includes('tracking'));
  });

  test('returns little for a page with no article body', () => {
    const { text } = extractText('<html><body><div>Enable JavaScript</div></body></html>');
    assert.ok(text.length < 400);
  });
});

// ─── SEO ───────────────────────────────────────────────────────────────────

describe('seo', () => {
  /** Advertising a translation that does not exist is worse than none. */
  test('hreflang lists only languages that exist', () => {
    const alts = languageAlternates(
      { en: 'story-en', tr: 'story-tr' },
      (l, s) => `/${l}/news/${s}`,
    );
    assert.ok(alts['en-US'].endsWith('/en/news/story-en'));
    assert.ok(alts['tr-TR'].endsWith('/tr/news/story-tr'));
    assert.equal(alts['de-DE'], undefined);
    assert.ok(alts['x-default'].endsWith('/en/news/story-en'));
  });

  test('FAQ schema is emitted only for a real FAQ', () => {
    assert.equal(faqSchema(null), null);
    assert.equal(faqSchema([{ q: 'One?', a: 'Yes' }]), null);
    assert.ok(faqSchema([{ q: 'One?', a: 'Yes' }, { q: 'Two?', a: 'No' }]));
  });

  test('news is NewsArticle and a guide is not', () => {
    const opts = {
      title: 'T', description: 'D', url: 'https://gtavicenews.com/en/news/x',
      datePublished: '2026-09-01T00:00:00Z', dateModified: '2026-09-01T00:00:00Z', locale: 'en',
    };
    assert.equal(articleSchema({ ...opts, contentType: 'news' })['@type'], 'NewsArticle');
    assert.equal(articleSchema({ ...opts, contentType: 'guide' })['@type'], 'Article');
  });
});

// ─── Decay ─────────────────────────────────────────────────────────────────

describe('content decay', () => {
  test('facts that move get a shorter horizon than evergreen ones', () => {
    const volatile = Date.parse(decayHorizon('news', 'GTA 6 release date confirmed')!);
    const evergreen = Date.parse(decayHorizon('guide', 'San Andreas easter eggs')!);
    assert.ok(volatile < evergreen);
  });
});

// ─── Provider fallback ─────────────────────────────────────────────────────

describe('provider fallback', () => {
  /**
   * Regression. A stale Gemini key on Netlify made every write, translate and
   * refresh job fail with "invalid authentication credentials" while a working
   * OpenAI key sat unused at the end of the chain — the loop treated 401 as
   * fatal to the whole request instead of fatal to one provider.
   */
  test('an auth failure is scoped to the provider, not the request', () => {
    assert.equal(isProviderCredentialError(401), true);
    assert.equal(isProviderCredentialError(403), true);
    assert.equal(isProviderCredentialError(400), false);
    assert.equal(isProviderCredentialError(429), false);
  });

  test('overload and rate limits stay retryable, bad requests do not', () => {
    assert.equal(isRetryableStatus(503), true);
    assert.equal(isRetryableStatus(429), true);
    assert.equal(isRetryableStatus(400), false);
    assert.equal(isRetryableStatus(422), false);
  });

  test('every task has a chain that ends on a different provider', () => {
    for (const task of ['write', 'translate', 'classify', 'factcheck'] as const) {
      const chain = chainFor(task);
      assert.ok(chain.length >= 2, `${task} has no fallback`);
      const providers = new Set(chain.map(c => c.split('/')[0]));
      assert.ok(providers.size >= 2, `${task} never leaves one provider`);
    }
  });
});

describe('reference page word floor', () => {
  test('a caller may lower the floor but never below 400', () => {
    // A reference page is written from whatever the archive holds. Some
    // subjects have almost nothing in it, and an honest short page beats a
    // padded long one — but not below the point where a page stops being
    // worth publishing at all.
    const body = '<p>' + 'word '.repeat(420) + '</p>';
    const ok = runQC({
      title: 'A reference page about something thinly covered',
      standfirst: 'It answers the question with what is actually known.',
      bodyHtml: body,
      contentType: 'explainer',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      minWords: 200,
    });
    assert.ok(!ok.errors.some(e => e.includes('too short')), ok.errors.join('; '));

    const tooShort = runQC({
      title: 'A reference page with almost nothing behind it',
      standfirst: 'It answers the question with what is actually known.',
      bodyHtml: '<p>' + 'word '.repeat(300) + '</p>',
      contentType: 'explainer',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      minWords: 100,
    });
    assert.ok(tooShort.errors.some(e => e.includes('too short')), 'floor of 400 was not enforced');
  });

  test('the override cannot raise the floor above what the type demands', () => {
    const r = runQC({
      title: 'A news item of ordinary length for its type',
      standfirst: 'It reports the thing that happened.',
      bodyHtml: '<p>' + 'word '.repeat(400) + '</p>',
      contentType: 'news',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      minWords: 9000,
    });
    assert.ok(!r.errors.some(e => e.includes('too short')), r.errors.join('; '));
  });
});

describe('model quota parking', () => {
  test('a short retry hint is honoured, a quota message is not waited on', () => {
    // Two shapes of 429 that need opposite responses. "Retry in 4.2s" is a
    // busy minute; "exceeded your current quota ... billing details" is a
    // daily allowance that no wait inside this request will restore.
    assert.equal(retryAfterMs('rate limited, please retry in 4.2s'), 4200);
    assert.equal(retryAfterMs('You exceeded your current quota, please check your plan and billing details'), 0);
  });

  test('a retry hint is capped so one model cannot stall the whole chain', () => {
    assert.ok(retryAfterMs('retry in 600s') <= 45_000);
  });
});

describe('translation length', () => {
  test('a compact language is not punished for being compact', () => {
    // Turkish renders the same content in fewer words than English:
    // "evimde" carries what English needs three words for. A faithful
    // translation of a 720-word guide landing at 615 was being rejected as
    // too short, with nothing actually missing from it.
    const source = '<p>' + 'word '.repeat(720) + '</p>';
    const r = runQC({
      title: 'Ceviri baslik metni yeterince uzun',
      standfirst: 'Bu cevirinin ozet metni burada yer aliyor.',
      bodyHtml: '<p>' + 'kelime '.repeat(615) + '</p>',
      contentType: 'guide',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      translationOfWords: countWords(source),
    });
    assert.ok(!r.errors.some(e => e.includes('too short')), r.errors.join('; '));
  });

  test('a short news item translates to something shorter still, and that is fine', () => {
    // The case that was failing live: a 470-word news item rendered into 330
    // Turkish words, rejected against an absolute 400-word floor meant for
    // original pages. The source already cleared the type floor; asking the
    // translation to clear it again tests the language, not the work.
    const source = '<p>' + 'word '.repeat(470) + '</p>';
    const r = runQC({
      title: 'Kisa bir haberin Turkce cevirisi burada',
      standfirst: 'Bu cevirinin ozet metni burada yer aliyor.',
      bodyHtml: '<p>' + 'kelime '.repeat(330) + '</p>',
      contentType: 'news',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      translationOfWords: countWords(source),
    });
    assert.ok(!r.errors.some(e => e.includes('too short')), r.errors.join('; '));
  });

  test('a translation that dropped half the article is still caught', () => {
    const source = '<p>' + 'word '.repeat(1000) + '</p>';
    const r = runQC({
      title: 'Yarim kalmis bir ceviri baslgi burada',
      standfirst: 'Bu cevirinin ozet metni burada yer aliyor.',
      bodyHtml: '<p>' + 'kelime '.repeat(450) + '</p>',
      contentType: 'guide',
      confirmation: 'reported',
      sourceUrls: ['https://www.eurogamer.net/example'],
      translationOfWords: countWords(source),
    });
    assert.ok(r.errors.some(e => e.includes('too short')), 'a halved translation should be caught');
  });
});
