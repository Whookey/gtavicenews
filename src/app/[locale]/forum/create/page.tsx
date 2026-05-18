import { redirect } from 'next/navigation';
import { getForumCategories } from '@/lib/forum';
import { getCurrentUser } from '@/lib/auth';
import CreateThreadForm from '@/components/forum/CreateThreadForm';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}

export default async function CreateThreadPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { category } = await searchParams;
  const loc = locale as Locale;

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/auth/login?redirectTo=/${locale}/forum/create`);
  }

  const categories = await getForumCategories();

  return (
    <div className="min-h-screen pt-20 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-4xl tracking-widest text-neon-yellow mb-8">
          {loc === 'tr' ? 'BAŞLIK OLUŞTUR' : loc === 'es' ? 'CREAR HILO' : loc === 'de' ? 'THREAD ERSTELLEN' : 'CREATE THREAD'}
        </h1>
        <CreateThreadForm
          categories={categories}
          locale={loc}
          defaultCategory={category}
        />
      </div>
    </div>
  );
}
