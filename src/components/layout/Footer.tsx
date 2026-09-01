import Link from 'next/link';
import { SITE_NAME, PUBLISHER } from '@/config/site';

/**
 * The footer.
 *
 * Carries the trust surface: who publishes this, how it is made, how to reach
 * a human, and how to report a mistake. For a site whose articles are written
 * by an AI newsroom, these pages are not boilerplate — they are the difference
 * between disclosed automation and an undisclosed content farm (#58, #129).
 */

interface FooterProps {
  locale: string;
  games: Array<{ slug: string; short_name: string }>;
  labels: {
    sections: string;
    games: string;
    about: string;
    aboutUs: string;
    editorialPolicy: string;
    contact: string;
    privacy: string;
    terms: string;
    corrections: string;
    news: string;
    guides: string;
    search: string;
    disclosure: string;
    rights: string;
  };
}

export default function Footer({ locale, games, labels }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-border bg-bg-subtle">
      <div className="container-page py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <p className="font-extrabold tracking-tight text-step-1">
              GTA<span className="text-accent">Vice</span>News
            </p>
            <p className="text-step--1 text-ink-2 mt-2 max-w-xs">{labels.disclosure}</p>
          </div>

          <nav aria-labelledby="footer-sections">
            <h2 id="footer-sections" className="text-step--1 font-bold uppercase tracking-wide mb-3">
              {labels.sections}
            </h2>
            <ul className="space-y-2 text-step--1 text-ink-2">
              <li><Link href={`/${locale}/news`} className="hover:text-accent">{labels.news}</Link></li>
              <li><Link href={`/${locale}/guides`} className="hover:text-accent">{labels.guides}</Link></li>
              <li><Link href={`/${locale}/games`} className="hover:text-accent">{labels.games}</Link></li>
              <li><Link href={`/${locale}/search`} className="hover:text-accent">{labels.search}</Link></li>
            </ul>
          </nav>

          <nav aria-labelledby="footer-games">
            <h2 id="footer-games" className="text-step--1 font-bold uppercase tracking-wide mb-3">
              {labels.games}
            </h2>
            <ul className="space-y-2 text-step--1 text-ink-2">
              {games.slice(0, 6).map(g => (
                <li key={g.slug}>
                  <Link href={`/${locale}/games/${g.slug}`} className="hover:text-accent">{g.short_name}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-labelledby="footer-about">
            <h2 id="footer-about" className="text-step--1 font-bold uppercase tracking-wide mb-3">
              {labels.about}
            </h2>
            <ul className="space-y-2 text-step--1 text-ink-2">
              <li><Link href={`/${locale}/about`} className="hover:text-accent">{labels.aboutUs}</Link></li>
              <li><Link href={`/${locale}/editorial-policy`} className="hover:text-accent">{labels.editorialPolicy}</Link></li>
              <li><Link href={`/${locale}/corrections`} className="hover:text-accent">{labels.corrections}</Link></li>
              <li><Link href={`/${locale}/contact`} className="hover:text-accent">{labels.contact}</Link></li>
              <li><Link href={`/${locale}/privacy`} className="hover:text-accent">{labels.privacy}</Link></li>
              <li><Link href={`/${locale}/terms`} className="hover:text-accent">{labels.terms}</Link></li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row justify-between gap-3 text-step--1 text-ink-3">
          <p>© {year} {SITE_NAME}. {labels.rights}</p>
          {/* Stating the relationship explicitly. A GTA news site that does not
              say this is inviting the assumption that it is official. */}
          <p>
            Not affiliated with Rockstar Games or Take-Two Interactive.{' '}
            <a href={`mailto:${PUBLISHER.email}`} className="hover:text-accent underline">
              {PUBLISHER.email}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
