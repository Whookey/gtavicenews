'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { UserProfile, Locale } from '@/types';

interface Props {
  profile: UserProfile;
  locale: Locale;
}

export default function ProfileEditForm({ profile, locale }: Props) {
  const [displayName, setDisplayName] = useState(profile.display_name ?? '');
  const [bio, setBio] = useState(profile.bio ?? '');
  const [location, setLocation] = useState(profile.location ?? '');
  const [website, setWebsite] = useState(profile.website ?? '');
  const [twitter, setTwitter] = useState(profile.twitter_handle ?? '');
  const [favChar, setFavChar] = useState(profile.favorite_character ?? '');
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url ?? '');
  const [bannerUrl, setBannerUrl] = useState(profile.banner_url ?? '');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inputClass = cn(
    'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
    'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
    'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const sb = createClient();
    const { error: err } = await sb.from('profiles').update({
      display_name: displayName.trim() || null,
      bio: bio.trim() || null,
      location: location.trim() || null,
      website: website.trim() || null,
      twitter_handle: twitter.trim().replace(/^@/, '') || null,
      favorite_character: favChar.trim() || null,
      avatar_url: avatarUrl.trim() || null,
      banner_url: bannerUrl.trim() || null,
    }).eq('id', profile.id);

    if (err) {
      setError('Failed to save profile.');
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Display Name</label>
          <input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={50} className={inputClass} placeholder={profile.username} />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Favorite Character</label>
          <input type="text" value={favChar} onChange={e => setFavChar(e.target.value)} maxLength={50} className={inputClass} placeholder="Lucia, Jason..." />
        </div>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Bio</label>
        <textarea value={bio} onChange={e => setBio(e.target.value)} rows={3} maxLength={500} className={cn(inputClass, 'resize-none')} placeholder="Tell the community about yourself..." />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Location</label>
          <input type="text" value={location} onChange={e => setLocation(e.target.value)} maxLength={100} className={inputClass} placeholder="Vice City, FL" />
        </div>
        <div>
          <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Twitter / X Handle</label>
          <input type="text" value={twitter} onChange={e => setTwitter(e.target.value)} maxLength={50} className={inputClass} placeholder="@username" />
        </div>
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Website</label>
        <input type="url" value={website} onChange={e => setWebsite(e.target.value)} className={inputClass} placeholder="https://your-site.com" />
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Avatar URL</label>
        <input type="url" value={avatarUrl} onChange={e => setAvatarUrl(e.target.value)} className={inputClass} placeholder="https://..." />
      </div>

      <div>
        <label className="block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5">Banner URL</label>
        <input type="url" value={bannerUrl} onChange={e => setBannerUrl(e.target.value)} className={inputClass} placeholder="https://..." />
      </div>

      {error && <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">{error}</div>}
      {success && <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-emerald-400 text-sm">✓ Profile saved!</div>}

      <button type="submit" disabled={loading} className="btn-neon">
        {loading ? 'Saving...' : 'Save Profile'}
      </button>
    </form>
  );
}
