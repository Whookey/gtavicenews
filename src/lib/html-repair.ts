/**
 * Closing what the model left open.
 *
 * Article bodies come back from the model as an HTML string and the schema only
 * checked their length. That is enough until the model drops a closing tag —
 * which it does: four published articles (one story, four languages) end on a
 * `<p>` that never closes. Browsers paper over it, so nothing looked wrong, but
 * the markup is not what it claims to be and anything that reasons about the
 * structure inherits the defect.
 *
 * The repair is deliberately boring and deterministic:
 *
 *   - opening a `<p>` or `<li>` while one is already open closes it first,
 *     the way a browser does;
 *   - a close tag matching the innermost open element pops it;
 *   - a close tag matching something further out closes everything inside it
 *     too, the way a browser would;
 *   - a close tag matching nothing open is dropped, because a close with no
 *     open is meaningless markup, not content;
 *   - whatever is still open at the end gets closed, innermost first.
 *
 * Nothing else is touched. This is not a sanitiser and makes no security
 * claim — it fixes shape, not trust.
 */

const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const TAG = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;

/**
 * Elements that cannot contain themselves: opening one closes the one already
 * open, which is exactly what a browser does. Without this rule the repair
 * produces balanced-but-invalid markup like `<p>x<p>y</p></p>`.
 */
const SELF_CLOSING_SIBLINGS = new Set(['p', 'li']);

export interface RepairResult {
  html: string;
  /** Tags appended at the end, innermost first. Empty when nothing was open. */
  closed: string[];
  /** Stray closing tags removed. */
  dropped: string[];
}

export function repairHtml(input: string): RepairResult {
  if (!input) return { html: input, closed: [], dropped: [] };

  const open: string[] = [];
  const dropped: string[] = [];
  const parts: string[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  TAG.lastIndex = 0;
  while ((match = TAG.exec(input)) !== null) {
    const raw = match[0];
    const name = match[1].toLowerCase();

    if (VOID_ELEMENTS.has(name) || raw.endsWith('/>')) continue;

    if (!raw.startsWith('</')) {
      if (SELF_CLOSING_SIBLINGS.has(name) && open[open.length - 1] === name) {
        parts.push(input.slice(cursor, match.index));
        parts.push(`</${name}>`);
        cursor = match.index;
        open.pop();
      }
      open.push(name);
      continue;
    }

    const at = open.lastIndexOf(name);
    if (at === -1) {
      // Stray close: keep everything before it, skip the tag itself.
      parts.push(input.slice(cursor, match.index));
      cursor = match.index + raw.length;
      dropped.push(name);
      continue;
    }

    // Closing an outer element implicitly closes what is still open inside it.
    const implicit = open.splice(at).slice(1).reverse();
    if (implicit.length > 0) {
      parts.push(input.slice(cursor, match.index));
      parts.push(implicit.map((tag) => `</${tag}>`).join(''));
      cursor = match.index;
    }
  }

  parts.push(input.slice(cursor));

  const closed = open.reverse();
  const html = parts.join('') + closed.map((tag) => `</${tag}>`).join('');

  return { html, closed, dropped };
}

/** True when every element opens and closes in order. */
export function isBalanced(html: string): boolean {
  const open: string[] = [];
  TAG.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TAG.exec(html)) !== null) {
    const raw = match[0];
    const name = match[1].toLowerCase();
    if (VOID_ELEMENTS.has(name) || raw.endsWith('/>')) continue;
    if (raw.startsWith('</')) {
      if (open.pop() !== name) return false;
    } else {
      open.push(name);
    }
  }
  return open.length === 0;
}
