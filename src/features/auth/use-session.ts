import { useCallback, useEffect, useState } from 'react';
import { authApi, type User } from './auth-api';

export type SessionState = { status: 'loading' | 'signed-out' | 'signed-in'; user: User | null; logout: () => Promise<void> };

export function useSession(): SessionState {
  const [state, setState] = useState<Pick<SessionState, 'status' | 'user'>>({ status: 'loading', user: null });
  useEffect(() => {
    let live = true;
    authApi.session()
      .then(result => { if (live) setState(result.authenticated && result.user ? { status: 'signed-in', user: result.user } : { status: 'signed-out', user: null }); })
      .catch(() => { if (live) setState({ status: 'signed-out', user: null }); });
    return () => { live = false; };
  }, []);
  const logout = useCallback(async () => {
    try { await authApi.logout(); } finally { setState({ status: 'signed-out', user: null }); }
  }, []);
  return { ...state, logout };
}
