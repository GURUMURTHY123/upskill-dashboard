import { loginRequestSchema } from '@upskill/contracts';
import { TrendingUp } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { errorMessage } from '@/lib/api';
import { useAuth } from './AuthProvider';

const DEMO = { email: 'meera@upskill.dev', password: 'upskill123' };

export function LoginPage() {
  const { coach, signIn } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (coach) return <Navigate to={from} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const parsed = loginRequestSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError('Enter a valid email address and your password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(parsed.data);
      navigate(from, { replace: true });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-brand text-ink-on-brand">
            <TrendingUp className="size-5" aria-hidden />
          </span>
          <span className="text-xl font-semibold tracking-tight">Upskill</span>
        </div>

        <form
          onSubmit={submit}
          noValidate
          className="space-y-4 rounded-card border border-line bg-surface-raised p-6 shadow-lift"
        >
          <div>
            <h1 className="text-lg font-semibold">Coach sign in</h1>
            <p className="mt-0.5 text-sm text-ink-muted">See who is on track and who needs you.</p>
          </div>

          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 block min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-base"
              placeholder="you@center.com"
            />
          </label>
          <label className="block text-sm font-medium">
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 block min-h-11 w-full rounded-xl border border-line-strong bg-surface px-3 text-base"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger-ink">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" loading={busy} className="w-full">
            Sign in
          </Button>
        </form>

        <div className="mt-4 rounded-xl border border-dashed border-line-strong p-3 text-center text-xs text-ink-muted">
          <p>
            Demo coach: <span className="font-medium text-ink-soft">{DEMO.email}</span> /{' '}
            <span className="font-medium text-ink-soft">{DEMO.password}</span>
          </p>
          <button
            type="button"
            className="mt-1 font-medium text-brand underline-offset-2 hover:underline"
            onClick={() => {
              setEmail(DEMO.email);
              setPassword(DEMO.password);
            }}
          >
            Fill in the demo account
          </button>
        </div>
      </div>
    </main>
  );
}
