'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Locale } from '@/types';

interface Props {
  locale: Locale;
  /** Shown when logged out */
  guestContent: React.ReactNode;
  /** Shown when logged in. If omitted, nothing is rendered when logged in. */
  authContent?: React.ReactNode;
}

/**
 * Renders different content based on client-side auth state.
 * Avoids the flash by starting with null and resolving quickly from the Supabase session cache.
 */
export default function AuthAwareCTA({ locale, guestContent, authContent }: Props) {
  const [status, setStatus] = useState<'loading' | 'authed' | 'guest'>('loading');

  useEffect(() => {
    const sb = createClient();
    // getSession() reads from localStorage — instant, no network round-trip
    sb.auth.getSession().then(({ data: { session } }) => {
      setStatus(session ? 'authed' : 'guest');
    });

    const { data: { subscription } } = sb.auth.onAuthStateChange((_event, session) => {
      setStatus(session ? 'authed' : 'guest');
    });

    return () => subscription.unsubscribe();
  }, []);

  if (status === 'loading') return null;
  if (status === 'authed') return <>{authContent ?? null}</>;
  return <>{guestContent}</>;
}
