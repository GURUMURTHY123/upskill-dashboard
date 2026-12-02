import { LayoutDashboard, LogOut, Moon, Sun, TrendingUp, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useAuth } from '@/features/auth/AuthProvider';
import { cn } from '@/lib/cn';

const NAV = [
  { to: '/', label: 'Dashboard', Icon: LayoutDashboard, end: true },
  { to: '/learners', label: 'Learners', Icon: Users, end: false },
];

export function AppShell() {
  const { coach, signOut } = useAuth();
  const { resolvedTheme, setPreference } = useTheme();
  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
  return (
    <div className="min-h-dvh pb-20 md:pb-0">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-brand px-3 py-2 text-ink-on-brand focus:not-sr-only focus:absolute focus:left-3 focus:top-3"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand text-ink-on-brand">
              <TrendingUp className="size-4" aria-hidden />
            </span>
            <span className="font-semibold tracking-tight">Upskill</span>
          </div>

          <nav aria-label="Primary" className="ml-4 hidden gap-1 md:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-soft text-brand-ink'
                      : 'text-ink-soft hover:bg-surface-sunken',
                  )
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium">{coach?.name}</p>
              <p className="text-xs text-ink-muted">{coach?.center.name} center</p>
            </div>
            <Avatar name={coach?.name ?? '?'} />
            <button
              type="button"
              onClick={() => setPreference(nextTheme)}
              aria-label={`Switch to ${nextTheme} mode`}
              title={`Switch to ${nextTheme} mode`}
              className="inline-flex size-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-sunken hover:text-ink"
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="size-5" aria-hidden />
              ) : (
                <Moon className="size-5" aria-hidden />
              )}
            </button>
            <button
              type="button"
              onClick={signOut}
              aria-label="Sign out"
              className="inline-flex size-10 items-center justify-center rounded-xl text-ink-muted hover:bg-surface-sunken hover:text-ink"
            >
              <LogOut className="size-5" aria-hidden />
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium',
                isActive ? 'text-brand' : 'text-ink-muted',
              )
            }
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
