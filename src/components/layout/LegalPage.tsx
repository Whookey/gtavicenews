import type { ReactNode } from 'react';

export interface LegalSection {
  title: string;
  text: string;
  /** Optional bullet list rendered under the paragraph. */
  bullets?: string[];
}

/**
 * Shared layout for the site's static policy pages (about, editorial policy,
 * privacy, terms). Extracted so every policy page looks identical — a
 * reviewer reading them in sequence should see one consistent publisher, not
 * four pages that drifted apart.
 */
export default function LegalPage({
  title,
  intro,
  sections,
  lastUpdated,
  siteName,
  backHref,
  backLabel = 'Home',
  footer,
}: {
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
  siteName: string;
  backHref: string;
  backLabel?: string;
  footer?: ReactNode;
}) {
  return (
    <div className="pt-20 pb-20">
      <div className="relative overflow-hidden mb-12">
        <div
          className="absolute inset-0 opacity-15"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(93,242,255,0.3) 0%, transparent 70%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 py-16 text-center">
          <p className="font-mono text-xs tracking-[0.35em] uppercase text-neon-cyan mb-4">{siteName}</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide neon-text-yellow mb-4">
            {title}
          </h1>
          <p className="font-mono text-xs text-ink-dim tracking-widest">{lastUpdated}</p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <p className="text-ink-muted text-base leading-relaxed mb-10 border-l-2 border-neon-cyan/40 pl-4">
          {intro}
        </p>

        <div className="space-y-10">
          {sections.map(({ title: sTitle, text, bullets }) => (
            <section key={sTitle}>
              <h2 className="font-display text-2xl sm:text-3xl tracking-wide text-neon-yellow mb-3">{sTitle}</h2>
              <p className="text-ink-muted leading-relaxed">{text}</p>
              {bullets && bullets.length > 0 && (
                <ul className="mt-4 space-y-2">
                  {bullets.map(item => (
                    <li key={item} className="flex gap-3 text-ink-muted leading-relaxed">
                      <span className="text-neon-pink mt-1 shrink-0" aria-hidden>▸</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {footer}

        <div className="mt-16">
          <a
            href={backHref}
            className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors"
          >
            ← {backLabel}
          </a>
        </div>
      </div>
    </div>
  );
}
