import { cn } from '@/lib/utils';
import type { TrustLabel } from '@/types';

interface TrustBadgeProps {
  label: TrustLabel;
  compact?: boolean;
  className?: string;
}

const CONFIG: Record<TrustLabel, { icon: string; color: string; text: Record<string, string> }> = {
  official: {
    icon: '✦',
    color: 'bg-neon-yellow/15 text-neon-yellow border border-neon-yellow/40 shadow-[0_0_10px_rgba(255,211,122,0.2)]',
    text: { tr: 'Resmi', es: 'Oficial', de: 'Offiziell', default: 'Official' },
  },
  trusted_source: {
    icon: '◈',
    color: 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30',
    text: { tr: 'Güvenilir', es: 'Fuente Fiable', de: 'Vertrauenswürdig', default: 'Trusted' },
  },
  rumor: {
    icon: '◎',
    color: 'bg-orange-500/15 text-orange-400 border border-orange-500/30',
    text: { tr: 'Söylenti', es: 'Rumor', de: 'Gerücht', default: 'Rumor' },
  },
  speculation: {
    icon: '◇',
    color: 'bg-red-500/15 text-red-400 border border-red-500/30',
    text: { tr: 'Spekülasyon', es: 'Especulación', de: 'Spekulation', default: 'Speculation' },
  },
};

export function TrustBadge({ label, compact = false, className }: TrustBadgeProps) {
  const c = CONFIG[label];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-mono tracking-widest uppercase',
        compact ? 'text-[0.55rem] px-2 py-0.5' : 'text-[0.65rem] px-2.5 py-1',
        c.color,
        className,
      )}
    >
      <span aria-hidden>{c.icon}</span>
      {!compact && <span>{c.text.default}</span>}
    </span>
  );
}

// Full-width warning banner for rumor / speculation articles
export function TrustBanner({ label, locale }: { label: TrustLabel; locale: string }) {
  if (label === 'official' || label === 'trusted_source') return null;

  const isRumor = label === 'rumor';

  const messages: Record<TrustLabel, Record<string, string>> = {
    official: {},
    trusted_source: {},
    rumor: {
      tr: 'Bu içerik henüz Rockstar Games tarafından resmi olarak doğrulanmamıştır. Bilgiler değişebilir.',
      es: 'Este contenido aún no ha sido confirmado oficialmente por Rockstar Games. La información puede cambiar.',
      de: 'Dieser Inhalt wurde von Rockstar Games noch nicht offiziell bestätigt. Die Informationen können sich ändern.',
      default: 'This content has not yet been officially confirmed by Rockstar Games. Information may change.',
    },
    speculation: {
      tr: 'Bu makale editöryal yorum ve spekülasyon içermektedir. Resmi bir bilgi kaynağına dayanmamaktadır.',
      es: 'Este artículo contiene comentario editorial y especulación. No se basa en una fuente de información oficial.',
      de: 'Dieser Artikel enthält redaktionellen Kommentar und Spekulation. Er basiert nicht auf einer offiziellen Informationsquelle.',
      default: 'This article contains editorial commentary and speculation. It is not based on an official information source.',
    },
  };

  const msg = messages[label][locale] ?? messages[label].default ?? '';

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-xl border p-4 mb-8 text-sm leading-relaxed',
        isRumor
          ? 'bg-orange-500/10 border-orange-500/30 text-orange-300'
          : 'bg-red-500/10 border-red-500/30 text-red-300',
      )}
      role="note"
      aria-label={isRumor ? 'Rumor warning' : 'Speculation warning'}
    >
      <span className="text-xl shrink-0 mt-0.5" aria-hidden>
        {isRumor ? '⚠️' : '◇'}
      </span>
      <div>
        <strong className="font-display tracking-widest uppercase text-xs block mb-1">
          {isRumor
            ? { tr: 'Resmi Doğrulama Yok', es: 'Sin Confirmación Oficial', de: 'Keine offizielle Bestätigung', default: 'Not Officially Confirmed' }[locale] ?? 'Not Officially Confirmed'
            : { tr: 'Editöryal Spekülasyon', es: 'Especulación Editorial', de: 'Redaktionelle Spekulation', default: 'Editorial Speculation' }[locale] ?? 'Editorial Speculation'
          }
        </strong>
        {msg}
      </div>
    </div>
  );
}
