import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase/admin';
import { queueHealth } from '@/lib/newsroom/jobs';
import { usageSummary } from '@/lib/ai/usage';
import { getSettings, applyMode } from '@/lib/newsroom/orchestrator';
import { staleHighTraffic } from '@/lib/newsroom/analytics';
import AdminActions from './AdminActions';

/**
 * The newsroom dashboard.
 *
 * Answers one question — is the newsroom working right now, and if not, where
 * did it stop. The V1 admin had a full article editor, a forum moderation
 * panel and a guide CMS; none of that is needed for a system that writes its
 * own articles, and all of it hid the one signal that mattered (#104, #105).
 */
export const dynamic = 'force-dynamic';

interface SourceHealth {
  key: string; name: string; tier: string; last_ok_at: string | null;
  fail_streak: number; last_error: string | null;
}

export default async function AdminDashboard() {
  if (!(await isAdmin())) redirect('/admin/login');

  const sb = createAdminClient();
  const since24h = new Date(Date.now() - 86_400_000).toISOString();

  const [
    settings, queue, usage, stale,
    sourcesRes, storiesRes, publishedRes, heldRes, socialRes, errorsRes,
  ] = await Promise.all([
    getSettings(),
    queueHealth(),
    usageSummary(24),
    staleHighTraffic(5),
    sb.from('news_sources').select('key, name, tier, last_ok_at, fail_streak, last_error').order('fail_streak', { ascending: false }),
    sb.from('stories').select('status').gte('last_signal_at', since24h),
    sb.from('articles').select('id, title, locale, slug, published_at, confirmation, game_key')
      .eq('locale', 'en').eq('status', 'published').is('deleted_at', null)
      .order('published_at', { ascending: false }).limit(10),
    sb.from('stories').select('id, headline, importance, confirmation').eq('status', 'briefed')
      .order('importance', { ascending: false }).limit(8),
    sb.from('social_posts').select('status'),
    sb.from('newsroom_events').select('at, stage, level, message').eq('level', 'error')
      .order('at', { ascending: false }).limit(8),
  ]);

  const effective = applyMode(settings);
  const sources = (sourcesRes.data ?? []) as SourceHealth[];
  const failing = sources.filter(s => s.fail_streak > 0);
  const storyStatus = countBy((storiesRes.data ?? []).map(r => r.status as string));
  const socialStatus = countBy((socialRes.data ?? []).map(r => r.status as string));
  const errors = errorsRes.data ?? [];

  const lastPublish = publishedRes.data?.[0]?.published_at as string | undefined;
  const hoursSincePublish = lastPublish ? (Date.now() - Date.parse(lastPublish)) / 3600_000 : Infinity;

  /**
   * The health light.
   *
   * Driven by "have we published recently", because that is the failure this
   * project actually had: every component reported fine for seventeen days
   * while nothing reached readers.
   */
  const health =
    !settings.enabled || settings.mode === 'paused' ? { level: 'PAUSED', cls: 'text-rumor' }
    : hoursSincePublish > 24 || queue.failed > 5 ? { level: 'RED', cls: 'text-accent' }
    : hoursSincePublish > 12 || failing.length > 3 || errors.length > 3 ? { level: 'YELLOW', cls: 'text-rumor' }
    : { level: 'GREEN', cls: 'text-confirmed' };

  return (
    <div className="container-page py-8 space-y-10">
      <header className="flex items-baseline justify-between flex-wrap gap-3">
        <h1 className="text-step-3">Newsroom</h1>
        <p className={`text-step-1 font-extrabold ${health.cls}`}>{health.level}</p>
      </header>

      <section className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        <Stat label="Last publish" value={fmtAgo(hoursSincePublish)} />
        <Stat label="Mode" value={settings.mode} />
        <Stat label="Queued jobs" value={queue.queued + queue.retrying} />
        <Stat label="Failed jobs" value={queue.failed} tone={queue.failed > 0 ? 'bad' : undefined} />
        <Stat label="Sources failing" value={`${failing.length}/${sources.length}`} tone={failing.length > 2 ? 'bad' : undefined} />
        <Stat label="AI spend 24h" value={`$${usage.costUsd.toFixed(3)}`} />
      </section>

      <AdminActions mode={settings.mode} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Panel title="Recently published">
          {(publishedRes.data ?? []).length === 0 ? (
            <Empty>Nothing published yet.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {(publishedRes.data ?? []).map(a => (
                <li key={a.id as string} className="text-step--1">
                  <a href={`/en/news/${a.slug}`} className="font-medium hover:text-accent" target="_blank" rel="noopener">
                    {a.title as string}
                  </a>
                  <span className="text-ink-3"> · {a.confirmation as string} · {fmtDate(a.published_at as string)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Held for review">
          {(heldRes.data ?? []).length === 0 ? (
            <Empty>Nothing held. Stories that fail the quality gate appear here.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {(heldRes.data ?? []).map(s => (
                <li key={s.id as string} className="text-step--1">
                  <span className="font-medium">{s.headline as string}</span>
                  <span className="text-ink-3"> · importance {s.importance as number} · {s.confirmation as string}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Pipeline (24h)">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-step--1">
            {Object.entries(storyStatus).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border py-1">
                <dt className="text-ink-2">stories · {k}</dt><dd className="font-semibold">{v}</dd>
              </div>
            ))}
            {Object.entries(socialStatus).map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-border py-1">
                <dt className="text-ink-2">social · {k}</dt><dd className="font-semibold">{v}</dd>
              </div>
            ))}
            <div className="flex justify-between border-b border-border py-1">
              <dt className="text-ink-2">jobs done 1h</dt><dd className="font-semibold">{queue.completedLastHour}</dd>
            </div>
            <div className="flex justify-between border-b border-border py-1">
              <dt className="text-ink-2">AI calls 24h</dt><dd className="font-semibold">{usage.calls}</dd>
            </div>
          </dl>
          <p className="text-step--1 text-ink-3 mt-3">
            Publishing budget: {effective.max_publishes_per_hour}/hour, {effective.max_publishes_per_day}/day.
            Importance floor {effective.min_importance_to_publish}.
          </p>
        </Panel>

        <Panel title="Source health">
          <ul className="space-y-1.5 text-step--1">
            {sources.map(s => (
              <li key={s.key} className="flex justify-between gap-3 border-b border-border py-1">
                <span className={s.fail_streak > 0 ? 'text-accent' : 'text-ink-2'}>
                  {s.name} <span className="text-ink-3">({s.tier})</span>
                </span>
                <span className="text-ink-3 shrink-0">
                  {s.fail_streak > 0 ? `${s.fail_streak}✗ ${(s.last_error ?? '').slice(0, 30)}` : fmtDate(s.last_ok_at)}
                </span>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Stale high-traffic pages">
          {stale.length === 0 ? (
            <Empty>Nothing overdue a fact check.</Empty>
          ) : (
            <ul className="space-y-2 text-step--1">
              {stale.map(a => (
                <li key={a.id as string}>
                  <span className="font-medium">{a.title as string}</span>
                  <span className="text-ink-3"> · {a.view_count as number} views · due {fmtDate(a.decay_due_at as string)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent errors">
          {errors.length === 0 ? (
            <Empty>No errors logged.</Empty>
          ) : (
            <ul className="space-y-2 text-step--1">
              {errors.map((e, i) => (
                <li key={i}>
                  <span className="text-accent font-semibold">{e.stage as string}</span>
                  <span className="text-ink-3"> {fmtDate(e.at as string)}</span>
                  <p className="text-ink-2">{(e.message as string).slice(0, 160)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: 'bad' }) {
  return (
    <div className="border border-border rounded p-3">
      <p className="text-step--1 text-ink-3">{label}</p>
      <p className={`text-step-2 font-extrabold ${tone === 'bad' ? 'text-accent' : ''}`}>{value}</p>
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="section-head"><h2>{title}</h2></div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-step--1 text-ink-3">{children}</p>;
}

function countBy(values: string[]): Record<string, number> {
  return values.reduce<Record<string, number>>((acc, v) => {
    acc[v] = (acc[v] ?? 0) + 1;
    return acc;
  }, {});
}

function fmtAgo(hours: number): string {
  if (!Number.isFinite(hours)) return 'never';
  if (hours < 1) return `${Math.round(hours * 60)}m ago`;
  if (hours < 48) return `${Math.round(hours)}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}
