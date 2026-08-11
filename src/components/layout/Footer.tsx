import { getTranslations } from 'next-intl/server';
import BackToTop from '@/components/common/BackToTop';
import type { Locale } from '@/types';

interface FooterProps {
  locale: Locale;
}

const LOCALES: Locale[] = ['en', 'tr', 'es', 'de'];
const FLAGS: Record<Locale, string> = { en: '🇺🇸', tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪' };
const LANG_NAMES: Record<Locale, string> = { en: 'EN', tr: 'TR', es: 'ES', de: 'DE' };

export default async function Footer({ locale }: FooterProps) {
  const t = await getTranslations({ locale });
  const year = new Date().getFullYear();

  const newsBase = locale === 'tr' ? 'haberler' : locale === 'es' ? 'noticias' : locale === 'de' ? 'nachrichten' : 'news';
  const guidesBase = locale === 'tr' ? 'rehber' : locale === 'es' ? 'guia' : locale === 'de' ? 'leitfaden' : 'guides';
  const forumBase = locale === 'es' ? 'foro' : 'forum';
  const theoriesBase = locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories';
  const leaderboardBase = locale === 'tr' ? 'liderlik' : locale === 'es' ? 'clasificacion' : locale === 'de' ? 'bestenliste' : 'leaderboard';
  const releaseDateLabel = locale === 'tr' ? 'Çıkış Tarihi' : locale === 'es' ? 'Fecha de Lanzamiento' : locale === 'de' ? 'Release-Datum' : 'Release Date';
  const charactersLabel = locale === 'tr' ? 'Karakterler' : locale === 'es' ? 'Personajes' : locale === 'de' ? 'Charaktere' : 'Characters';
  const mapLabel = locale === 'tr' ? 'Harita' : locale === 'es' ? 'Mapa' : locale === 'de' ? 'Karte' : 'Map';

  return (
    <footer className="relative mt-auto border-t border-white/8 bg-gradient-to-b from-bg to-bg-deep">
      <div className="h-px bg-neon-gradient opacity-30" />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 lg:gap-8">

          {/* Brand */}
          <div className="lg:col-span-2">
            <a href={`/${locale}`} className="group inline-flex items-center gap-3 mb-4">
              <span className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-vice-gradient border border-neon-cyan/30 overflow-hidden">
                <span className="font-display text-neon-yellow text-lg leading-none relative z-10">V</span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-xl tracking-[0.18em] text-ink group-hover:neon-text-yellow transition-all">GTAVICE</span>
                <span className="font-mono text-[0.6rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
              </span>
            </a>
            <p className="text-ink-muted text-sm leading-relaxed max-w-xs mb-5">
              {t('footer.aboutText')}
            </p>
            <div className="flex flex-wrap gap-2">
              {LOCALES.map(l => (
                <a
                  key={l}
                  href={`/${l}`}
                  aria-label={LANG_NAMES[l]}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full font-mono text-xs border transition-all duration-200 ${
                    l === locale
                      ? 'border-neon-cyan/60 text-neon-cyan bg-neon-cyan/5'
                      : 'border-white/10 text-ink-muted hover:border-neon-yellow/40 hover:text-neon-yellow'
                  }`}
                >
                  <span>{FLAGS[l]}</span>
                  <span className="tracking-widest">{LANG_NAMES[l]}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="font-display text-base tracking-widest uppercase text-neon-yellow mb-4">{t('footer.explore')}</h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}`, label: t('nav.home') },
                { href: `/${locale}/${newsBase}`, label: t('nav.news') },
                { href: `/${locale}/${guidesBase}`, label: t('nav.guides') },
                { href: `/${locale}/release-date`, label: releaseDateLabel },
                { href: `/${locale}/characters`, label: charactersLabel },
                { href: `/${locale}/map`, label: mapLabel },
                { href: `/${locale}/faq`, label: 'FAQ' },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a href={href} className="text-ink-muted text-sm hover:text-neon-yellow transition-colors">{label}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Community */}
          <div>
            <h3 className="font-display text-base tracking-widest uppercase text-neon-cyan mb-4">{t('footer.community')}</h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}/${forumBase}`, label: t('nav.forum') },
                { href: `/${locale}/${theoriesBase}`, label: t('nav.theories') },
                { href: `/${locale}/${leaderboardBase}`, label: t('nav.leaderboard') },
                { href: `/${locale}/auth/register`, label: t('nav.signUp') },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a href={href} className="text-ink-muted text-sm hover:text-neon-cyan transition-colors">{label}</a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-display text-base tracking-widest uppercase text-neon-pink mb-4">{t('footer.legal')}</h3>
            <ul className="space-y-2.5">
              {[
                { href: `/${locale}/about`, label: t('footer.aboutUs') },
                { href: `/${locale}/editorial-policy`, label: t('footer.editorial') },
                { href: `/${locale}/privacy`, label: t('footer.privacy') },
                { href: `/${locale}/terms`, label: t('footer.terms') },
                { href: `/${locale}/contact`, label: t('footer.contact') },
              ].map(({ href, label }) => (
                <li key={href}>
                  <a href={href} className="text-ink-muted text-sm hover:text-neon-pink transition-colors">{label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 pt-6 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-ink-muted text-xs">
            &copy; {year} GTAViceNews. {t('footer.copyright')}
          </p>
          <p className="text-ink-muted text-xs text-center sm:text-right max-w-md leading-relaxed">
            {t('footer.disclaimer')}
          </p>
        </div>
      </div>

      <BackToTop label={t('misc.backToTop')} />
    </footer>
  );
}
