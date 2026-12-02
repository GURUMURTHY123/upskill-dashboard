import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from '@/components/theme/ThemeProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { LoginPage } from '@/features/auth/LoginPage';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { LearnerPage } from '@/features/learners/LearnerPage';
import { LearnersLayout, SelectLearnerHint } from '@/features/learners/LearnersLayout';
import { QueuePage } from '@/features/queue/QueuePage';
import { createQueryClient } from '@/lib/query-client';

function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-sm font-semibold text-brand">404</p>
      <h1 className="mt-1 text-2xl font-semibold">Page not found</h1>
      <Link to="/" className="mt-4 inline-block font-medium text-brand hover:underline">
        Back to the dashboard
      </Link>
    </main>
  );
}

/** Everything the app needs, in one place, so tests can mount it with their own router and client. */
export function AppProviders({
  children,
  client,
}: {
  children: React.ReactNode;
  client?: ReturnType<typeof createQueryClient>;
}) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>{children}</ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<QueuePage />} />
          <Route path="learners" element={<LearnersLayout />}>
            <Route index element={<SelectLearnerHint />} />
            <Route path=":studentId" element={<LearnerPage />} />
          </Route>
          <Route path="dashboard" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProviders>
  );
}
