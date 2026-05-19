import { redirect, notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getCurrentUser } from '@/lib/auth';
import CreateTheoryForm from '@/components/theory/CreateTheoryForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const titles: Record<string, string> = {
    tr: 'Teori Gönder — GTAViceNews',
    es: 'Enviar Teoría — GTAViceNews',
    de: 'Theorie einreichen — GTAViceNews',
    en: 'Submit Theory — GTAViceNews',
  };
  return { title: titles[locale] ?? titles.en, robots: { index: false } };
}

export default async function CreateTheoryPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const user = await getCurrentUser();
  if (!user) {
    const theoriesBase = loc === 'tr' ? 'teoriler' : loc === 'es' ? 'teorias' : loc === 'de' ? 'theorien' : 'theories';
    redirect(`/${locale}/auth/login?redirectTo=/${locale}/${theoriesBase}/create`);
  }

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl tracking-widest text-neon-yellow mb-2">
          {L('TEORİ GÖNDER', 'ENVIAR TEORÍA', 'THEORIE EINREICHEN', 'SUBMIT THEORY')}
        </h1>
        <p className="text-ink-muted mb-8">
          {L(
            'GTA VI teorini toplulukla paylaş. Ayrıntılı yaz, kanıt sun ve toplulukun güvenilirliğine oy vermesine izin ver.',
            'Comparte tu teoría sobre GTA VI con la comunidad. Sé detallado, aporta evidencia y deja que la comunidad vote tu credibilidad.',
            'Teile deine GTA VI-Theorie mit der Community. Sei detailliert, liefere Beweise und lass die Community über deine Glaubwürdigkeit abstimmen.',
            'Share your GTA VI theory with the community. Be detailed, provide evidence, and let the community vote on your credibility.'
          )}
        </p>
        <CreateTheoryForm locale={loc} />
      </div>
    </div>
  );
}
