'use client';

import { useTransition } from 'react';
import { changeMode, toggleLaunch, triggerCycle, retryFailedJobs, logout } from './actions';

/**
 * The control row.
 *
 * Launch mode is the one that matters: it doubles polling and publishing
 * budget and lowers the importance floor, and it has to be reachable in one
 * click when GTA VI actually ships (#27, #167).
 */
export default function AdminActions({ mode }: { mode: string }) {
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<void>) => () => start(() => { void fn(); });

  return (
    <section className="flex flex-wrap gap-2 items-center">
      <button className="btn" disabled={pending} onClick={run(triggerCycle)}>
        Check sources now
      </button>
      <button className="btn" disabled={pending} onClick={run(retryFailedJobs)}>
        Retry failed jobs
      </button>

      <span className="mx-2 text-ink-3">|</span>

      {(['normal', 'launch', 'extreme', 'paused'] as const).map(m => (
        <button
          key={m}
          disabled={pending || mode === m}
          onClick={run(() => changeMode(m))}
          className={`btn ${mode === m ? 'btn-primary' : ''}`}
        >
          {m}
        </button>
      ))}

      <button className="btn" disabled={pending} onClick={run(() => toggleLaunch(mode !== 'launch'))}>
        {mode === 'launch' ? 'End launch mode' : 'Launch mode'}
      </button>

      <span className="flex-1" />
      <button className="btn" disabled={pending} onClick={run(logout)}>Sign out</button>
    </section>
  );
}
