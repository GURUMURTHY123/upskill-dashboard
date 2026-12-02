import { useQueryClient } from '@tanstack/react-query';
import {
  coachSchema,
  loginResponseSchema,
  type Coach,
  type LoginRequest,
} from '@upskill/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { apiFetch, setUnauthorizedHandler, tokenStore } from '@/lib/api';

interface AuthState {
  coach: Coach | null;
  /** True while a saved session is being checked, so the app does not flash the sign-in screen. */
  restoring: boolean;
  signIn: (credentials: LoginRequest) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [coach, setCoach] = useState<Coach | null>(null);
  const [restoring, setRestoring] = useState(() => tokenStore.get() !== null);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setCoach(null);
    // Drop every cached answer. The next person to sign in must never see the last one's learners.
    queryClient.clear();
  }, [queryClient]);

  // Restore a saved session once.
  useEffect(() => {
    if (!tokenStore.get()) return;
    let cancelled = false;
    apiFetch('/auth/me', { schema: coachSchema })
      .then((me) => !cancelled && setCoach(me))
      .catch(() => !cancelled && tokenStore.clear())
      .finally(() => !cancelled && setRestoring(false));
    return () => {
      cancelled = true;
    };
  }, []);

  // If the server says the session is over, sign out.
  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const signIn = useCallback(
    async (credentials: LoginRequest) => {
      const result = await apiFetch('/auth/login', {
        method: 'POST',
        body: credentials,
        schema: loginResponseSchema,
      });
      queryClient.clear();
      tokenStore.set(result.accessToken);
      setCoach(result.coach);
    },
    [queryClient],
  );

  const value = useMemo(
    () => ({ coach, restoring, signIn, signOut }),
    [coach, restoring, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
