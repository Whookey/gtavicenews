import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getSession } from '@/lib/auth';
import AuthForm from '@/components/auth/AuthForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ redirectTo?: string; error?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('signIn') };
}

export default async function LoginPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { redirectTo, error } = await searchParams;

  if (!routing.locales.includes(locale as Locale)) redirect('/en/auth/login');

  const session = await getSession();
  if (session) redirect(redirectTo ?? `/${locale}`);

  const t = await getTranslations({ locale, namespace: 'auth' });

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <span className="font-display text-4xl tracking-[0.18em] neon-text-yellow">GTAVICE</span>
          <span className="block font-mono text-[0.6rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
        </div>

        <div className="glass rounded-2xl p-8 border border-white/10">
          <div className="mb-6">
            <h1 className="font-display text-3xl text-neon-yellow tracking-widest mb-1">
              {t('welcomeBack')}
            </h1>
            <p className="text-ink-muted text-sm">{t('signInSubtitle')}</p>
          </div>

          {/* Set by /[locale]/auth/callback when a mailed link can't be
              redeemed — usually expired or already used. Without this the
              user is bounced here with no explanation at all. */}
          {(error === 'expired_link' || error === 'invalid_link') && (
            <div className="mb-5 rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-amber-300 text-sm">
              {error === 'expired_link' ? t('linkExpired') : t('linkInvalid')}
            </div>
          )}

          <AuthForm mode="login" locale={locale as Locale} redirectTo={redirectTo} />
        </div>
      </div>
    </div>
  );
}
