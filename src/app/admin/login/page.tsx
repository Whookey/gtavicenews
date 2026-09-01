import { redirect } from 'next/navigation';
import { isAdmin } from '@/lib/admin-auth';
import { login } from '../actions';

export const dynamic = 'force-dynamic';

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  if (await isAdmin()) redirect('/admin');
  const { error } = await searchParams;

  return (
    <div className="container-page py-24 max-w-sm">
      <h1 className="text-step-3 mb-6">Newsroom</h1>
      <form action={login} className="space-y-3">
        <input
          type="password"
          name="password"
          required
          autoFocus
          autoComplete="current-password"
          placeholder="Password"
          className="w-full h-11 px-3 rounded border border-border-strong bg-surface text-ink focus:border-accent focus:outline-none"
        />
        <button type="submit" className="btn btn-primary w-full h-11">Sign in</button>
        {error && <p className="text-accent text-step--1">Incorrect password.</p>}
      </form>
    </div>
  );
}
