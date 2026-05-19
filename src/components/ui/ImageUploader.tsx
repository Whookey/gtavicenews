'use client';

import { useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Locale } from '@/types';

interface Props {
  value: string;
  onChange: (url: string) => void;
  locale: Locale;
  bucket?: string;
}

export default function ImageUploader({ value, onChange, locale, bucket = 'posts' }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    if (!file.type.startsWith('image/')) {
      setError(L('Yalnızca görsel dosyaları destekleniyor.', 'Solo se admiten imágenes.', 'Nur Bilddateien werden unterstützt.', 'Only image files are supported.'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError(L('Dosya 8 MB\'dan küçük olmalı.', 'El archivo debe ser menor de 8 MB.', 'Datei muss kleiner als 8 MB sein.', 'File must be under 8 MB.'));
      return;
    }

    setUploading(true);
    setError(null);

    try {
      const sb = createClient();
      const { data: { user } } = await sb.auth.getUser();
      if (!user) {
        setError(L('Giriş yapman gerekiyor.', 'Debes iniciar sesión.', 'Du musst angemeldet sein.', 'You must be logged in.'));
        return;
      }

      const ext = file.name.split('.').pop() ?? 'jpg';
      const path = `${user.id}/${Date.now()}.${ext}`;

      const { error: upErr } = await sb.storage.from(bucket).upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (upErr) {
        // Bucket may not exist — fall back to local object URL for preview
        const localUrl = URL.createObjectURL(file);
        onChange(localUrl);
        setError(L(
          'Depolama erişimi yok, önizleme yerel. Yayınlandığında görsel kaybolabilir.',
          'Sin acceso al almacenamiento, vista previa local.',
          'Kein Speicherzugriff, lokale Vorschau.',
          'Storage unavailable — preview is local only. Image may not persist after publish.'
        ));
        return;
      }

      const { data: { publicUrl } } = sb.storage.from(bucket).getPublicUrl(path);
      onChange(publicUrl);
    } catch (err) {
      setError(L('Yükleme başarısız.', 'Error al subir.', 'Upload fehlgeschlagen.', 'Upload failed.'));
      console.error('[ImageUploader]', err);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function handleUrlChange(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    onChange(e.target.value);
  }

  function clearImage() {
    onChange('');
    setError(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  const inputClass =
    'w-full bg-bg-card border border-white/10 rounded-xl px-4 py-3 text-ink text-sm ' +
    'placeholder:text-ink-muted/40 focus:outline-none focus:border-neon-cyan/50 ' +
    'focus:ring-1 focus:ring-neon-cyan/15 transition-colors';

  return (
    <div className="space-y-2">
      {/* URL input + upload button */}
      <div className="flex gap-2">
        <input
          type="url"
          value={value}
          onChange={handleUrlChange}
          placeholder="https://..."
          className={inputClass + ' flex-1'}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="shrink-0 flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-neon-cyan/30 text-neon-cyan text-xs font-mono hover:bg-neon-cyan/8 transition-all disabled:opacity-50 disabled:cursor-wait whitespace-nowrap"
        >
          {uploading ? (
            <>
              <span className="w-3.5 h-3.5 rounded-full border-2 border-neon-cyan/30 border-t-neon-cyan animate-spin" />
              {L('Yükleniyor', 'Subiendo', 'Lädt hoch', 'Uploading')}
            </>
          ) : (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
              </svg>
              {L('Yükle', 'Subir', 'Hochladen', 'Upload')}
            </>
          )}
        </button>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={handleFile}
      />

      {/* Error */}
      {error && (
        <p className="text-xs text-orange-400">{error}</p>
      )}

      {/* Preview */}
      {value && (
        <div className="relative rounded-xl overflow-hidden border border-white/8 bg-bg-card">
          <img
            src={value}
            alt={L('Önizleme', 'Vista previa', 'Vorschau', 'Preview')}
            className="w-full max-h-56 object-cover"
            onError={() => setError(L('Görsel yüklenemedi.', 'No se pudo cargar la imagen.', 'Bild konnte nicht geladen werden.', 'Image could not be loaded.'))}
          />
          <button
            type="button"
            onClick={clearImage}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-bg-deep/80 border border-white/20 flex items-center justify-center text-ink-muted hover:text-red-400 hover:border-red-400/40 transition-all"
            aria-label={L('Görseli kaldır', 'Eliminar imagen', 'Bild entfernen', 'Remove image')}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
          <div className="absolute bottom-0 left-0 right-0 px-3 py-1.5 bg-bg-deep/70 text-[0.6rem] text-ink-muted font-mono truncate">
            {value.startsWith('blob:')
              ? L('Yerel önizleme', 'Vista previa local', 'Lokale Vorschau', 'Local preview')
              : value.replace(/^https?:\/\//, '').slice(0, 60)}
          </div>
        </div>
      )}
    </div>
  );
}
