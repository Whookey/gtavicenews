/**
 * The quality gate.
 *
 * Deterministic checks that run on every article before it can be published,
 * whatever the model returned and whatever score anything assigned it. The
 * previous system published on a single number ("confidence >= 0.82"), which
 * a model is happy to supply for text it invented; a number the writer chooses
 * cannot gate the writer.
 *
 * Two kinds of finding:
 *   errors   — block publication outright
 *   warnings — recorded, do not block
 *
 * The rule that matters most is the last one: no sources, no publication,
 * regardless of how good the piece looks (#49).
 */

import { lengthTarget } from '../../config/site';

export interface QCInput {
  title: string;
  standfirst: string;
  bodyHtml: string;
  seoTitle?: string;
  seoDescription?: string;
  contentType: string;
  confirmation: string;
  sourceUrls: string[];
  /** Titles already live in this locale, for the near-duplicate check. */
  recentTitles?: string[];
  /**
   * Override the word floor for an original piece.
   *
   * The type floors assume a reporter with a story in front of them. A
   * reference page is written from whatever the archive holds on its subject,
   * and some subjects have very little in it — Rockstar has not published GTA
   * VI's system requirements, so the honest page about them is short. Holding
   * that page to an explainer's 700 words does not make it better; it makes
   * it padded, or unwritten.
   *
   * The caller computes this from the material it actually has. It can only
   * lower the floor, never raise it above what the type demands, and
   * `ABSOLUTE_FLOOR` is where lowering stops.
   */
  minWords?: number;
  /**
   * Word count of the article this one is a translation of.
   *
   * A translation is judged against its original and against nothing else,
   * because the original already cleared the type floor — re-applying it here
   * asks the translation to pass a test its own source defined.
   *
   * It also has to escape `ABSOLUTE_FLOOR`, which `minWords` cannot. A
   * faithful Turkish rendering of a 470-word news item lands near 330, and
   * clamping that to 400 rejected it for the same reason the type floor did:
   * Turkish is agglutinative and says the same thing in fewer words. Nothing
   * was missing. The only thing worth checking is whether the translation
   * dropped content, which is a ratio.
   */
  translationOfWords?: number;
}

export interface QCResult {
  ok: boolean;
  errors: string[];
  warnings: string[];
  wordCount: number;
  /** Body with unsafe markup removed — use this, not the input. */
  cleanHtml: string;
}

// ─── Markup sanitising ─────────────────────────────────────────────────────

const ALLOWED_TAGS = new Set([
  'p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote',
  'strong', 'em', 'b', 'i', 'a', 'br', 'figure', 'figcaption', 'table',
  'thead', 'tbody', 'tr', 'th', 'td', 'code', 'pre',
]);

/**
 * Strip everything not on the allowlist.
 *
 * The body is rendered with dangerouslySetInnerHTML, so this is a security
 * boundary, not a tidiness pass: model output is untrusted input, and it is
 * assembled from third-party page text that can itself contain markup.
 */
export function sanitizeHtml(html: string): string {
  let out = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, rawTag: string, attrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (match.startsWith('</')) return `</${tag}>`;

    if (tag === 'a') {
      const href = attrs.match(/href\s*=\s*["']([^"']*)["']/i)?.[1] ?? '';
      // javascript:, data: and relative-protocol URLs all become plain text.
      if (!/^https?:\/\//i.test(href)) return '';
      const external = !href.includes('gtavicenews.com');
      return external
        ? `<a href="${escapeAttr(href)}" rel="nofollow noopener" target="_blank">`
        : `<a href="${escapeAttr(href)}">`;
    }
    // Every other allowed tag keeps no attributes at all — that removes
    // onerror/onclick handlers and inline styles in one move.
    return `<${tag}>`;
  });

  return out.replace(/\s+\n/g, '\n').trim();
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function htmlToText(html: string): string {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function countWords(html: string): number {
  const t = htmlToText(html);
  return t ? t.split(' ').filter(Boolean).length : 0;
}

// ─── Style violations ──────────────────────────────────────────────────────

const BANNED: Array<{ re: RegExp; label: string }> = [
  { re: /in the ever[- ]evolving/i,            label: '"in the ever-evolving"' },
  { re: /in (today's|the) gaming (landscape|world)/i, label: '"in today\'s gaming landscape"' },
  { re: /in this article,? we('ll| will)/i,    label: '"in this article we will"' },
  { re: /let'?s dive (in|into)/i,              label: '"let\'s dive in"' },
  { re: /buckle up/i,                          label: '"buckle up"' },
  { re: /it'?s (worth|important) (noting|to note)/i, label: '"it\'s worth noting"' },
  { re: /the gaming (community|world)\b/i,     label: '"the gaming community"' },
  { re: /whether you'?re a (seasoned|die-?hard)/i, label: '"whether you\'re a seasoned"' },
  { re: /only time will tell/i,                label: '"only time will tell"' },
  { re: /the possibilities are endless/i,      label: '"the possibilities are endless"' },
  { re: /one thing is (for sure|clear)/i,      label: '"one thing is clear"' },
  { re: /sends? shockwaves/i,                  label: '"sends shockwaves"' },
  { re: /fans are buzzing/i,                   label: '"fans are buzzing"' },
  { re: /\bgame[- ]changer\b/i,                label: '"game-changer"' },
  { re: /as an ai\b/i,                         label: 'model self-reference' },
];

/** Certainty words that must not appear when the story is not confirmed. */
const OVERCLAIM = /\b(confirmed|officially announced|has confirmed|Rockstar confirmed)\b/i;

// ─── Main check ────────────────────────────────────────────────────────────

export function runQC(input: QCInput): QCResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const cleanHtml = sanitizeHtml(input.bodyHtml);
  const text = htmlToText(cleanHtml);
  const wordCount = countWords(cleanHtml);
  const target = lengthTarget(input.contentType);

  // No original page is worth publishing below this, whatever the caller says.
  // A translation is exempt: its length is the source's decision, not ours.
  const ABSOLUTE_FLOOR = 400;
  const TRANSLATION_RATIO = 0.7;

  const floor = input.translationOfWords !== undefined
    ? Math.round(input.translationOfWords * TRANSLATION_RATIO)
    : input.minWords === undefined
      ? target.min
      : Math.max(ABSOLUTE_FLOOR, Math.min(target.min, input.minWords));

  // ── Sources: the non-negotiable one ───────────────────────────────────
  if (input.sourceUrls.length === 0) {
    errors.push('no sources attached — an article without a source chain never publishes');
  }

  // ── Length, judged against this content type, not one global floor ────
  if (wordCount < floor) {
    errors.push(`too short for ${input.contentType}: ${wordCount} words, floor ${floor}`);
  }
  if (wordCount > target.max * 1.35) {
    warnings.push(`long for ${input.contentType}: ${wordCount} words vs ceiling ${target.max}`);
  }

  // ── Title ─────────────────────────────────────────────────────────────
  const title = input.title.trim();
  if (title.length < 15) errors.push('title too short');
  if (title.length > 120) errors.push(`title too long (${title.length})`);
  if (/^(gta|grand theft auto)\s*:?\s*$/i.test(title)) errors.push('title is not a headline');
  if (/\byou won'?t believe\b|\bthis one trick\b|\bshocking\b/i.test(title)) {
    errors.push('clickbait headline');
  }
  if (title.length > 70) warnings.push(`headline may truncate in search results (${title.length} chars)`);

  // ── Standfirst must add information, not echo the headline ────────────
  const sf = input.standfirst.trim();
  if (sf.length < 20) errors.push('standfirst missing or too short');
  if (sf && normalizeForCompare(sf) === normalizeForCompare(title)) {
    errors.push('standfirst is a restatement of the headline');
  }

  // ── SEO fields ────────────────────────────────────────────────────────
  if (input.seoDescription) {
    const n = input.seoDescription.length;
    if (n < 100 || n > 170) warnings.push(`meta description is ${n} chars, outside 140-160 target`);
  } else {
    warnings.push('no meta description');
  }
  if (input.seoTitle && input.seoTitle.length > 65) {
    warnings.push(`seo_title is ${input.seoTitle.length} chars`);
  }

  // ── House style ───────────────────────────────────────────────────────
  for (const b of BANNED) {
    if (b.re.test(text)) errors.push(`banned construction: ${b.label}`);
  }

  // ── Certainty must match the evidence ─────────────────────────────────
  if ((input.confirmation === 'speculation' || input.confirmation === 'unconfirmed') && OVERCLAIM.test(text)) {
    errors.push(`states "confirmed" but the story is ${input.confirmation}`);
  }

  // ── Structure ─────────────────────────────────────────────────────────
  if (/<h1[\s>]/i.test(input.bodyHtml)) errors.push('body contains <h1> (the page supplies it)');
  if (!/<p[\s>]/i.test(cleanHtml)) errors.push('body has no paragraphs');
  if (cleanHtml.length < 100) errors.push('body is effectively empty after sanitising');

  // ── Invented links ────────────────────────────────────────────────────
  // Any outbound URL in the body must be one we actually retrieved. This is
  // the check that catches a fabricated citation, which is the single most
  // damaging thing this system could publish.
  const allowedHosts = new Set(
    input.sourceUrls.map(u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } }).filter(Boolean),
  );
  for (const href of cleanHtml.match(/href="([^"]+)"/g) ?? []) {
    const url = href.slice(6, -1);
    if (url.includes('gtavicenews.com') || url.startsWith('/')) continue;
    let host = '';
    try { host = new URL(url).hostname.replace(/^www\./, ''); } catch { continue; }
    if (!allowedHosts.has(host)) {
      errors.push(`links to ${host}, which is not among the retrieved sources`);
    }
  }

  // ── Self-repetition ───────────────────────────────────────────────────
  const sentences = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length > 40);
  const seen = new Set<string>();
  for (const s of sentences) {
    const key = normalizeForCompare(s);
    if (seen.has(key)) { warnings.push('a sentence is repeated verbatim'); break; }
    seen.add(key);
  }

  // ── Near-duplicate of something already live ──────────────────────────
  for (const recent of input.recentTitles ?? []) {
    if (titleOverlap(title, recent) >= 0.7) {
      errors.push(`near-duplicate of a published article: "${recent}"`);
      break;
    }
  }

  return { ok: errors.length === 0, errors, warnings, wordCount, cleanHtml };
}

function normalizeForCompare(s: string): string {
  return s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
}

function titleOverlap(a: string, b: string): number {
  const wa = new Set(normalizeForCompare(a).split(' ').filter(w => w.length > 3));
  const wb = new Set(normalizeForCompare(b).split(' ').filter(w => w.length > 3));
  if (wa.size === 0 || wb.size === 0) return 0;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared / Math.min(wa.size, wb.size);
}

// ─── Slugs ─────────────────────────────────────────────────────────────────

/**
 * A stable, readable slug.
 *
 * The old publisher appended `Date.now().toString(36)` to every slug, so URLs
 * looked like `/news/gta-6-map-details-m8x2k1`. That is a cache-buster in the
 * one place that should never change: it is ugly in a search result, it makes
 * every URL unguessable, and it guarantees a re-publish creates a second URL
 * for the same story rather than updating the first (#53).
 *
 * Uniqueness is handled where it belongs — at insert time, against the unique
 * index on (locale, slug), by appending -2, -3 only on an actual collision.
 */
export function slugify(title: string, maxLength = 72): string {
  const base = title
    .toLowerCase()
    // Apostrophes are dropped rather than turned into separators: "Rockstar's"
    // must slug as "rockstars", and Turkish suffixes ("GTA 6'da") as "6da".
    .replace(/['‘’ʼ]/g, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[ıİ]/g, 'i').replace(/[şŞ]/g, 's').replace(/[ğĞ]/g, 'g')
    .replace(/[çÇ]/g, 'c').replace(/[öÖ]/g, 'o').replace(/[üÜ]/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (base.length <= maxLength) return base || 'article';
  // Cut on a word boundary so the slug never ends mid-word.
  const cut = base.slice(0, maxLength);
  const lastDash = cut.lastIndexOf('-');
  return (lastDash > maxLength * 0.6 ? cut.slice(0, lastDash) : cut).replace(/-+$/, '') || 'article';
}
