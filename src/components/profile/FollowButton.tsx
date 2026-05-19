'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { Locale } from '@/types';

interface Props {
  targetUserId: string;
  initialFollowing: boolean;
  locale: Locale;
}

export default function FollowButton({ targetUserId, initialFollowing, locale }: Props) {
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  async function toggle() {
    setLoading(true);
    const sb = createClient();
    const { data: { user } } = await sb.auth.getUser();

    if (!user) {
      window.location.href = `/${locale}/auth/login`;
      return;
    }

    if (following) {
      await sb.from('user_follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', targetUserId);
      setFollowing(false);
    } else {
      await sb.from('user_follows').insert({
        follower_id: user.id,
        following_id: targetUserId,
      });
      setFollowing(true);
    }
    setLoading(false);
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={cn(
        'text-sm px-5 py-2 transition-all',
        following ? 'btn-ghost' : 'btn-neon',
        loading && 'opacity-60'
      )}
    >
      {loading
        ? '...'
        : following
          ? L('Takip Ediliyor', 'Siguiendo', 'Folge ich', 'Following')
          : L('Takip Et', 'Seguir', 'Folgen', 'Follow')
      }
    </button>
  );
}
