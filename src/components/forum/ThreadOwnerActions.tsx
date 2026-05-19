'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Locale } from '@/types';

interface Props {
  threadId: string;
  authorId: string | null;
  locale: Locale;
  forumBase: string;
}

export default function ThreadOwnerActions({ threadId, authorId, locale, forumBase }: Props) {
  const [canDelete, setCanDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    createClient().auth.getUser().then(({ data: { user } }) => {
      if (user && authorId && user.id === authorId) setCanDelete(true);
    });
  }, [authorId]);

  if (!canDelete) return null;

  function L(tr: string, es: string, de: string, en: string) {
    return locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;
  }

  async function handleDelete() {
    const confirmed = window.confirm(L(
      'Bu başlığı silmek istediğinden emin misin? Tüm yanıtlarıyla birlikte kalıcı olarak silinecek.',
      '¿Eliminar este hilo y todas sus respuestas? Esta acción no se puede deshacer.',
      'Diesen Thread und alle Antworten löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
      'Delete this thread and all its replies? This cannot be undone.'
    ));
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/forum/threads/${threadId}`, { method: 'DELETE' });
      if (res.ok) {
        window.location.href = `/${locale}/${forumBase}`;
      } else {
        const d = await res.json();
        alert(d.error ?? L('Silinemedi.', 'No se pudo eliminar.', 'Konnte nicht gelöscht werden.', 'Could not delete.'));
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <button
      onClick={handleDelete}
      disabled={deleting}
      className="flex items-center gap-1 text-xs text-red-400/70 hover:text-red-400 transition-colors disabled:opacity-50"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
      </svg>
      {deleting ? '...' : L('Başlığı Sil', 'Eliminar hilo', 'Thread löschen', 'Delete Thread')}
    </button>
  );
}
