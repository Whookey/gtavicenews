import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import CreateTheoryForm from '@/components/theory/CreateTheoryForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function CreateTheoryPage({ params }: Props) {
  const { locale } = await params;
  const loc = locale as Locale;

  const user = await getCurrentUser();
  if (!user) {
    const theoriesBase = loc === 'tr' ? 'teoriler' : loc === 'es' ? 'teorias' : loc === 'de' ? 'theorien' : 'theories';
    redirect(`/${locale}/auth/login?redirectTo=/${locale}/${theoriesBase}/create`);
  }

  return (
    <div className="min-h-screen pt-24 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl tracking-widest text-neon-yellow mb-2">
          SUBMIT THEORY
        </h1>
        <p className="text-ink-muted mb-8">Share your GTA VI theory with the community. Be detailed, provide evidence, and let the community vote on your credibility.</p>
        <CreateTheoryForm locale={loc} />
      </div>
    </div>
  );
}
