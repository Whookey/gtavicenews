/**
 * Splitting article body HTML at a safe boundary, for an in-content ad.
 *
 * The unit that earns most sits a few paragraphs into the piece, while the
 * reader is still on the page. The body arrives as one arbitrary HTML string
 * from the editor, so the naive split — cut at the third `</p>` — can land
 * inside a blockquote or a figure caption and tear the markup in half.
 *
 * This walks the tags instead, tracking nesting depth, and only ever cuts
 * after a `</p>` that closes back to depth zero. Anything it cannot read
 * confidently (unbalanced tags, an unexpected close) makes it give up and
 * return the body untouched: a missing ad costs a few kuruş, broken markup
 * costs the article.
 */

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const TAG = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;

export interface SplitResult {
  /** Everything up to and including the chosen boundary. */
  before: string;
  /** The remainder, or '' when no safe boundary was found. */
  after: string;
}

/**
 * @param html            Body HTML.
 * @param afterParagraphs Cut after this many top-level paragraphs.
 * @param minRemaining    Do not cut unless at least this much HTML follows —
 *                        an ad two lines above the end is just a footer ad,
 *                        and there is already one of those.
 */
export function splitForInArticleAd(
  html: string,
  afterParagraphs = 3,
  minRemaining = 800
): SplitResult {
  if (!html) return { before: html, after: '' };

  let depth = 0;
  let paragraphs = 0;
  let match: RegExpExecArray | null;

  TAG.lastIndex = 0;
  while ((match = TAG.exec(html)) !== null) {
    const raw = match[0];
    const name = match[1].toLowerCase();

    if (VOID_ELEMENTS.has(name) || raw.endsWith('/>')) continue;

    if (raw.startsWith('</')) {
      depth -= 1;
      // A close tag with nothing open means the string is not something we can
      // reason about. Leave it exactly as it came.
      if (depth < 0) return { before: html, after: '' };

      if (name === 'p' && depth === 0) {
        paragraphs += 1;
        const cut = match.index + raw.length;
        if (paragraphs >= afterParagraphs && html.length - cut >= minRemaining) {
          return { before: html.slice(0, cut), after: html.slice(cut) };
        }
      }
    } else {
      depth += 1;
    }
  }

  return { before: html, after: '' };
}
