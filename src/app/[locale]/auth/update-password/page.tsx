import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import UpdatePasswordForm from '@/components/auth/UpdatePasswordForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'auth' });
  return { title: t('resetPassword'), robots: { index: false, follow: false } };
}

export default async function UpdatePasswordPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) redirect('/en/auth/update-password');

  const t = await getTranslations({ locale, namespace: 'auth' });

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="font-display text-4xl tracking-[0.18em] neon-text-yellow">GTAVICE</span>
          <span className="block font-mono text-[0.6rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
        </div>

        <div className="glass rounded-2xl p-8 border border-white/10">
          <h1 className="font-display text-3xl text-neon-yellow tracking-widest mb-6">
            {t('resetPassword')}
          </h1>
          <UpdatePasswordForm locale={locale as Locale} />
        </div>
      </div>
    </div>
  );
}
