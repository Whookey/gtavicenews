import { redirect, notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getCurrentUser, getUserProfile } from '@/lib/auth';
import ProfileEditForm from '@/components/profile/ProfileEditForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string; username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = locale === 'tr' ? 'Profili Düzenle' : locale === 'es' ? 'Editar Perfil' : locale === 'de' ? 'Profil Bearbeiten' : 'Edit Profile';
  return { title: `${title} | GTAViceNews`, robots: { index: false } };
}

export default async function ProfileEditPage({ params }: Props) {
  const { locale, username } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const [currentUser, profile] = await Promise.all([
    getCurrentUser(),
    getUserProfile(username),
  ]);

  if (!profile) notFound();

  // Must be the profile owner
  if (!currentUser || currentUser.id !== profile.id) {
    redirect(`/${loc}/auth/login?redirectTo=/${loc}/profile/${username}/edit`);
  }

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">

        {/* Back link */}
        <a
          href={`/${loc}/profile/${username}`}
          className="inline-flex items-center gap-1.5 text-sm text-ink-muted hover:text-neon-cyan transition-colors mb-8"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          {L('Profile Dön', 'Volver al Perfil', 'Zurück zum Profil', 'Back to Profile')}
        </a>

        <h1 className="font-display text-3xl tracking-widest text-neon-yellow mb-8">
          {L('PROFİLİ DÜZENLE', 'EDITAR PERFIL', 'PROFIL BEARBEITEN', 'EDIT PROFILE')}
        </h1>

        <div className="glass rounded-2xl border border-white/10 p-6">
          <ProfileEditForm profile={currentUser} locale={loc} />
        </div>
      </div>
    </div>
  );
}
