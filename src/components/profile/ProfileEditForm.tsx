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

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  const inputClass = cn(
    'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink',
    'placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60',
    'focus:ring-1 focus:ring-neon-cyan/20 transition-colors'
  );
  const labelClass = 'block text-xs font-mono uppercase tracking-widest text-ink-muted mb-1.5';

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
      setError(L('Profil kaydedilemedi. Tekrar dene.', 'No se pudo guardar el perfil.', 'Profil konnte nicht gespeichert werden.', 'Failed to save profile. Please try again.'));
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>{L('Görünen Ad', 'Nombre visible', 'Anzeigename', 'Display Name')}</label>
          <input
            type="text"
            value={displayName}
            onChange={e => setDisplayName(e.target.value)}
            maxLength={50}
            className={inputClass}
            placeholder={profile.username}
          />
        </div>
        <div>
          <label className={labelClass}>{L('Favori Karakter', 'Personaje favorito', 'Lieblingscharakter', 'Favorite Character')}</label>
          <input
            type="text"
            value={favChar}
            onChange={e => setFavChar(e.target.value)}
            maxLength={50}
            className={inputClass}
            placeholder="Lucia, Jason..."
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>{L('Biyografi', 'Biografía', 'Biografie', 'Bio')}</label>
        <textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          rows={3}
          maxLength={500}
          className={cn(inputClass, 'resize-none')}
          placeholder={L('Toplulukta kendini tanıt...', 'Cuéntanos sobre ti...', 'Erzähl der Community von dir...', 'Tell the community about yourself...')}
        />
        <p className="text-[0.65rem] text-ink-muted mt-1 text-right tabular-nums">{bio.length}/500</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>{L('Konum', 'Ubicación', 'Standort', 'Location')}</label>
          <input
            type="text"
            value={location}
            onChange={e => setLocation(e.target.value)}
            maxLength={100}
            className={inputClass}
            placeholder="Vice City, FL"
          />
        </div>
        <div>
          <label className={labelClass}>{L('Twitter / X Kullanıcı Adı', 'Usuario de Twitter / X', 'Twitter / X Handle', 'Twitter / X Handle')}</label>
          <input
            type="text"
            value={twitter}
            onChange={e => setTwitter(e.target.value)}
            maxLength={50}
            className={inputClass}
            placeholder="@kullanici"
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>{L('Web Sitesi', 'Sitio web', 'Webseite', 'Website')}</label>
        <input
          type="url"
          value={website}
          onChange={e => setWebsite(e.target.value)}
          className={inputClass}
          placeholder="https://..."
        />
      </div>

      <div>
        <label className={labelClass}>{L('Avatar URL', 'URL del avatar', 'Avatar-URL', 'Avatar URL')}</label>
        <input
          type="url"
          value={avatarUrl}
          onChange={e => setAvatarUrl(e.target.value)}
          className={inputClass}
          placeholder="https://..."
        />
        {avatarUrl && (
          <div className="mt-2 flex items-center gap-3">
            <img src={avatarUrl} alt="Avatar" className="w-12 h-12 rounded-full object-cover ring-2 ring-neon-cyan/20" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            <span className="text-xs text-ink-muted">{L('Önizleme', 'Vista previa', 'Vorschau', 'Preview')}</span>
          </div>
        )}
      </div>

      <div>
        <label className={labelClass}>{L('Banner URL', 'URL del banner', 'Banner-URL', 'Banner URL')}</label>
        <input
          type="url"
          value={bannerUrl}
          onChange={e => setBannerUrl(e.target.value)}
          className={inputClass}
          placeholder="https://..."
        />
      </div>

      {error && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-red-400 text-sm">{error}</div>
      )}
      {success && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-emerald-400 text-sm">
          ✓ {L('Profil kaydedildi!', '¡Perfil guardado!', 'Profil gespeichert!', 'Profile saved!')}
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-neon w-full">
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 rounded-full border-2 border-bg/30 border-t-bg animate-spin" />
            {L('Kaydediliyor...', 'Guardando...', 'Wird gespeichert...', 'Saving...')}
          </span>
        ) : L('Profili Kaydet', 'Guardar Perfil', 'Profil speichern', 'Save Profile')}
      </button>
    </form>
  );
}
