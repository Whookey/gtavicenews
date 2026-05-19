'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Locale } from '@/types';

interface Props {
  theoryId: string;
  authorId: string | null;
  locale: Locale;
  theoriesBase: string;
}

export default function TheoryOwnerActions({ theoryId, authorId, locale, theoriesBase }: Props) {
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
      'Bu teoriyi kalıcı olarak silmek istediğinden emin misin? Bu işlem geri alınamaz.',
      '¿Eliminar esta teoría permanentemente? Esta acción no se puede deshacer.',
      'Diese Theorie dauerhaft löschen? Diese Aktion kann nicht rückgängig gemacht werden.',
      'Permanently delete this theory? This cannot be undone.'
    ));
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await fetch(`/api/theories/${theoryId}`, { method: 'DELETE' });
      if (res.ok) {
        window.location.href = `/${locale}/${theoriesBase}`;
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
      className="w-full flex items-center justify-center gap-1.5 text-xs text-red-400/70 hover:text-red-400 transition-colors py-2.5 rounded-xl border border-red-500/20 hover:border-red-500/40 hover:bg-red-500/5 disabled:opacity-50"
    >
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
      </svg>
      {deleting ? '...' : L('Teoriyi Sil', 'Eliminar Teoría', 'Theorie löschen', 'Delete Theory')}
    </button>
  );
}
