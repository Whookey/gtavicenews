import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { EmptyState } from '@/components/ui/primitives';

/**
 * 404.
 *
 * Sends the reader somewhere useful rather than apologising. Most 404s here
 * are a mistyped slug or a link to a story that moved, and in both cases the
 * latest news is a better destination than a dead end.
 */
export default async function NotFound() {
  const t = await getTranslations('error');
  const tn = await getTranslations('nav');

  return (
    <div className="container-page">
      <EmptyState
        title={t('notFoundTitle')}
        body={t('notFoundBody')}
        action={
          <div className="flex gap-3 justify-center flex-wrap">
            <Link href="/en" className="btn btn-primary">{t('backHome')}</Link>
            <Link href="/en/news" className="btn">{tn('news')}</Link>
          </div>
        }
      />
    </div>
  );
}
