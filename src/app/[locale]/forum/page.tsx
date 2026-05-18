import { redirect } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { forumPath } from '@/lib/paths';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

// Forum home always redirects to General Discussion
export default async function ForumPage({ params }: Props) {
  const { locale } = await params;
  const loc = locale as Locale;
  redirect(`/${loc}/${forumPath(loc)}/general`);
}
