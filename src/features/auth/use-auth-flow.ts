import { useEffect, useState, type FormEvent } from 'react';
import { authApi, type EmailChallenge } from './auth-api';

export type AuthStep = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
type PendingAuth = { step: 'verify' | 'reset'; email: string; verificationId: string; resendAt: number; expiresAt: number };

function savedAuth(): PendingAuth | null {
  try {
    const value = JSON.parse(sessionStorage.getItem('kurikira-pending-auth') || 'null');
    return value && ['verify', 'reset'].includes(value.step) && typeof value.email === 'string' && typeof value.verificationId === 'string' && value.expiresAt > Date.now() ? value : null;
  } catch { return null; }
}

/** All auth state and transitions (login, register, verify, forgot, reset). The view stays presentational. */
export function useAuthFlow(onLogin: () => void) {
  const [pending, setPending] = useState<PendingAuth | null>(savedAuth);
  const [email, setEmail] = useState(() => savedAuth()?.email || '');
  const [entry] = useState(() => {
    const query = new URLSearchParams(window.location.search);
    const code = query.get('ref') ?? '';
    const referralCode = /^[a-f0-9]{24}$/i.test(code) ? code : undefined;
    return { referralCode, signUp: Boolean(referralCode) || query.get('signup') === '1' };
  });
  const [step, setStep] = useState<AuthStep>(() => savedAuth()?.step || (entry.signUp ? 'register' : 'login'));
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [code, setCode] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [now, setNow] = useState(Date.now());

  const register = step === 'register';
  const codeStep = step === 'verify' || step === 'reset';
  const newPassword = register || step === 'reset';
  const cooldown = Math.max(0, Math.ceil(((pending?.resendAt || 0) - now) / 1000));
  const expired = Boolean(pending && now >= pending.expiresAt);

  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    try { if (pending) sessionStorage.setItem('kurikira-pending-auth', JSON.stringify(pending)); else sessionStorage.removeItem('kurikira-pending-auth'); } catch { /* Storage may be unavailable in private browsing. */ }
  }, [pending]);

  function changeStep(next: AuthStep) {
    setStep(next); setPending(null); setPassword(''); setConfirmation(''); setCode(''); setError(''); setNotice(''); setVisible(false);
  }
  function acceptChallenge(result: EmailChallenge, next: 'verify' | 'reset') {
    setEmail(result.email); setPassword(''); setConfirmation(''); setCode(''); setStep(next);
    setPending({ step: next, email: result.email, verificationId: result.verificationId, resendAt: Date.now() + result.resendAfter * 1000, expiresAt: Date.now() + result.expiresIn * 1000 });
    setNow(Date.now());
    setNotice(next === 'verify' ? 'Check your inbox and spam folder for your verification code.' : result.message);
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (newPassword && password !== confirmation) { setError('Passwords do not match.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      if (step === 'register') acceptChallenge(await authApi.register(email, password, entry.referralCode), 'verify');
      else if (step === 'forgot') acceptChallenge(await authApi.forgotPassword(email), 'reset');
      else if (step === 'verify' && pending) { await authApi.verifyEmail(email, pending.verificationId, code); setPending(null); onLogin(); }
      else if (step === 'reset' && pending) {
        const result = await authApi.resetPassword(email, pending.verificationId, code, password);
        changeStep('login'); setNotice(result.message);
      } else { await authApi.login(email, password); onLogin(); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to complete this request.'); }
    finally { setBusy(false); }
  }
  async function resend() {
    if (!pending || cooldown > 0) return;
    setBusy(true); setError(''); setNotice('');
    try {
      acceptChallenge(step === 'verify' ? await authApi.resendVerification(email, pending.verificationId) : await authApi.forgotPassword(email), step === 'verify' ? 'verify' : 'reset');
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to resend code.'); }
    finally { setBusy(false); }
  }

  const copy = {
    eyebrow: codeStep ? 'Check your email' : register ? 'Get started' : step === 'forgot' ? 'Account recovery' : 'Welcome back',
    heading: step === 'verify' ? 'Verify your email' : step === 'forgot' || step === 'reset' ? 'Reset your password' : register ? 'Create your workspace' : 'Sign in to your workspace',
    subtitle: codeStep ? `Enter the six-digit code sent to ${email}. Codes expire after 10 minutes.` : step === 'forgot' ? 'We’ll email you a code to choose a new password.' : 'Your campaigns and conversations, all in one place.',
    submit: step === 'verify' ? 'Verify & open workspace' : step === 'forgot' ? 'Send reset code' : step === 'reset' ? 'Change password' : register ? 'Create workspace' : 'Open workspace',
  };

  return {
    step, email, password, confirmation, code, visible, busy, error, notice, cooldown, expired, codeStep, newPassword, copy,
    setEmail, setPassword, setConfirmation, setCode, toggleVisible: () => setVisible(v => !v), changeStep, submit, resend,
  };
}
