'use client';

import { useEffect } from 'react';
import Link from 'next/link';

/**
 * Route-level error boundary.
 *
 * A client component by necessity — React error boundaries have to be. It
 * carries no translations for the same reason the message is short: whatever
 * failed may be the thing that loads messages, and an error page that itself
 * throws leaves the reader with a blank screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // The digest is what ties this to the server log entry; without it a
    // reader report is untraceable.
    console.error('[route error]', error.digest ?? '', error.message);
  }, [error]);

  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-step-3 mb-2">Something went wrong</h1>
      <p className="text-ink-2 max-w-md mx-auto">
        This page could not be loaded. The problem has been logged.
      </p>
      <div className="mt-6 flex gap-3 justify-center flex-wrap">
        <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
        <Link href="/en" className="btn">Back to the homepage</Link>
      </div>
      {error.digest && (
        <p className="mt-6 text-step--1 text-ink-3 font-mono">Reference: {error.digest}</p>
      )}
    </div>
  );
}
