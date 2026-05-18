import { useTranslations } from 'next-intl';

export default function LocaleNotFound() {
  const t = useTranslations('misc');

  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
      <div className="mb-8 relative">
        <h1 className="font-display text-8xl sm:text-9xl neon-text-pink animate-flicker">
          WASTED
        </h1>
        <div className="absolute inset-0 bg-neon-pink/5 blur-3xl -z-10 rounded-full" />
      </div>

      <p className="font-display text-3xl tracking-widest uppercase text-ink mb-4">
        {t('notFound')}
      </p>
      <p className="text-ink-muted mb-10 max-w-sm">
        {t('notFoundText')}
      </p>

      <a href="/" className="btn-neon">
        {t('notFoundCta')}
      </a>
    </div>
  );
}
