import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { theoriesPath } from '@/lib/paths';
import type { Theory, Locale } from '@/types';

interface TheoryCardProps {
  theory: Theory;
  locale: Locale;
  compact?: boolean;
}

function CredibilityBar({ score, likely, possible, fake }: { score: number; likely: number; possible: number; fake: number }) {
  const total = likely + possible + fake;
  const likelyPct = total ? Math.round((likely / total) * 100) : 0;
  const possiblePct = total ? Math.round((possible / total) * 100) : 0;
  const fakePct = total ? Math.round((fake / total) * 100) : 0;
  const clampedScore = Math.min(100, Math.max(0, score));
  const label = clampedScore >= 70 ? 'Likely' : clampedScore >= 40 ? 'Possible' : 'Unlikely';
  const color = clampedScore >= 70 ? '#22c55e' : clampedScore >= 40 ? '#ffd37a' : '#ef4444';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[0.65rem]">
        <span className="text-ink-muted">Credibility</span>
        <span className="font-mono font-bold tabular-nums" style={{ color }}>{label} {Math.round(clampedScore)}%</span>
      </div>
      {total > 0 ? (
        <div className="flex h-1.5 rounded-full overflow-hidden gap-px">
          {likelyPct > 0 && <div className="bg-emerald-500" style={{ width: `${likelyPct}%` }} />}
          {possiblePct > 0 && <div className="bg-neon-yellow" style={{ width: `${possiblePct}%` }} />}
          {fakePct > 0 && <div className="bg-red-500" style={{ width: `${fakePct}%` }} />}
        </div>
      ) : (
        <div className="h-1.5 rounded-full bg-white/8" />
      )}
      {total > 0 && (
        <div className="flex justify-between text-[0.58rem] text-ink-muted">
          <span>✅ {likely}</span>
          <span>🤔 {possible}</span>
          <span>❌ {fake}</span>
        </div>
      )}
    </div>
  );
}

export default function TheoryCard({ theory, locale, compact }: TheoryCardProps) {
  const author = theory.author;
  const href = `/${locale}/${theoriesPath(locale)}/${theory.id}`;

  return (
    <article className="group glass rounded-xl border border-white/8 overflow-hidden hover:border-neon-yellow/25 transition-all duration-300 hover:shadow-[0_0_16px_rgba(255,211,122,0.05)]">
      {!compact && theory.cover_url && (
        <div className="relative h-32 sm:h-36 overflow-hidden">
          <img
            src={theory.cover_url}
            alt={theory.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-bg-deep/90 via-bg-deep/20 to-transparent" />
          <div className="absolute top-2 left-2 flex gap-1.5">
            {theory.is_verified && (
              <span className="text-[0.58rem] font-mono tracking-widest bg-emerald-500/90 text-white px-2 py-0.5 rounded-full">✓ VERIFIED</span>
            )}
            {theory.is_featured && (
              <span className="text-[0.58rem] font-mono tracking-widest bg-neon-yellow/90 text-bg px-2 py-0.5 rounded-full">⭐ FEATURED</span>
            )}
          </div>
        </div>
      )}

      <div className={compact ? 'p-3' : 'p-4 sm:p-5'}>
        {theory.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {theory.tags.slice(0, compact ? 1 : 3).map(tag => (
              <span key={tag} className="text-[0.55rem] font-mono tracking-wider bg-white/4 border border-white/8 text-ink-muted px-1.5 py-0.5 rounded">
                #{tag}
              </span>
            ))}
          </div>
        )}

        <a href={href}>
          <h3 className={cn(
            'font-display tracking-wide text-ink group-hover:text-neon-yellow transition-colors leading-snug line-clamp-2 mb-2',
            compact ? 'text-base' : 'text-lg sm:text-xl'
          )}>
            {theory.title}
          </h3>
        </a>

        {!compact && (
          <p className="text-sm text-ink-muted leading-relaxed mb-3 line-clamp-2">
            {theory.summary}
          </p>
        )}

        <div className="mb-3">
          <CredibilityBar
            score={theory.credibility_score}
            likely={theory.vote_likely}
            possible={theory.vote_possible}
            fake={theory.vote_fake}
          />
        </div>

        <div className="flex items-center justify-between gap-2 text-[0.65rem] text-ink-muted">
          {author ? (
            <a href={`/${locale}/profile/${author.username}`} className="flex items-center gap-1.5 hover:text-neon-cyan transition-colors min-w-0">
              {author.avatar_url ? (
                <img src={author.avatar_url} alt="" className="w-4 h-4 rounded-full object-cover shrink-0" loading="lazy" />
              ) : (
                <span className="w-4 h-4 rounded-full bg-neon-gradient flex items-center justify-center text-[0.5rem] font-bold text-bg shrink-0">
                  {(author.display_name ?? author.username)[0].toUpperCase()}
                </span>
              )}
              <span className="font-medium text-ink truncate">{author.display_name ?? author.username}</span>
            </a>
          ) : (
            <span className="text-ink-muted italic text-[0.65rem]">[deleted]</span>
          )}
          <time dateTime={theory.created_at} className="shrink-0 tabular-nums">
            {formatDistanceToNow(new Date(theory.created_at), { addSuffix: true })}
          </time>
        </div>
      </div>
    </article>
  );
}
