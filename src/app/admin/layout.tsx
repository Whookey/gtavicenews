import type { Metadata } from 'next';

/**
 * Admin shell.
 *
 * `noindex, nofollow` and no analytics or ad scripts — this subtree is
 * outside the [locale] segment, so it inherits none of the public layout.
 */
export const metadata: Metadata = {
  title: 'Newsroom — GTAViceNews',
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-bg">{children}</div>;
}
