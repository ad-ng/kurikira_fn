import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, LockKeyhole, MessageCircle, RefreshCw, Send, ShieldCheck } from 'lucide-react';
import { Brand } from '../../shared/Brand';
import { authApi, type EmailChallenge } from './auth-api';

type AuthStep = 'login' | 'register' | 'verify' | 'forgot' | 'reset';
type PendingAuth = { step: 'verify' | 'reset'; email: string; verificationId: string; resendAt: number; expiresAt: number };
function savedAuth(): PendingAuth | null {
  try {
    const value = JSON.parse(sessionStorage.getItem('kurikira-pending-auth') || 'null');
    return value && ['verify', 'reset'].includes(value.step) && typeof value.email === 'string' && typeof value.verificationId === 'string' && value.expiresAt > Date.now() ? value : null;
  } catch { return null; }
}

export function Login({ onLogin }: { onLogin: () => void }) {
  const [pending, setPending] = useState<PendingAuth | null>(savedAuth);
  const [email, setEmail] = useState(() => savedAuth()?.email || '');
  const [step, setStep] = useState<AuthStep>(() => savedAuth()?.step || 'login');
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
      if (step === 'register') acceptChallenge(await authApi.register(email, password), 'verify');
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
  const heading = step === 'verify' ? 'Verify your email' : step === 'forgot' || step === 'reset' ? 'Reset your password' : register ? 'Create your workspace' : 'Sign in to your workspace';
  const submitLabel = step === 'verify' ? 'Verify & open workspace' : step === 'forgot' ? 'Send reset code' : step === 'reset' ? 'Change password' : register ? 'Create workspace' : 'Open workspace';

  return <div className="login-layout">
    <section className="login-story conversation-pattern">
      <Brand />
      <div className="login-story-content">
        <div className="eyebrow light"><span className="eyebrow-line" /> COMMENT AUTOMATION, SIMPLIFIED</div>
        <h1>Every comment<br />is a <em>conversation</em><span className="accent-period">.</span></h1>
        <p>Manage the moment someone says hello. One thoughtful reply, delivered right when it matters.</p>
        <div className="story-orbit" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit-center"><MessageCircle size={29} strokeWidth={1.6} /></div><div className="orbit-chip top"><span>CHATBOT</span><Send size={15} /></div><div className="orbit-chip bottom"><CircleCheck size={16} /><span>Private reply sent</span></div></div>
      </div>
      <div className="login-story-footer"><span>Made for meaningful connections.</span><span>© {new Date().getFullYear()} NGOGA Digitals</span></div>
    </section>
    <section className="login-form-side">
      <div className="login-form-wrap">
        <div className="login-mobile-brand"><Brand /></div>
        <div className="login-icon"><LockKeyhole size={24} strokeWidth={1.7} /></div>
        <p className="eyebrow">{codeStep ? 'CHECK YOUR EMAIL' : register ? 'GET STARTED' : step === 'forgot' ? 'ACCOUNT RECOVERY' : 'WELCOME BACK'}</p>
        <h2>{heading}</h2>
        <p className="muted login-subtitle">{codeStep ? `Enter the six-digit code sent to ${email}. Codes expire after 10 minutes.` : step === 'forgot' ? 'We’ll email you a code to choose a new password.' : 'Your campaigns and conversations, all in one place.'}</p>
        <form onSubmit={submit}>
          <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" value={email} readOnly={codeStep} maxLength={254} onChange={(event) => setEmail(event.target.value)} required />
          {codeStep && <><label htmlFor="email-code">Email code</label><input id="email-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ''))} placeholder="000000" required /></>}
          {step !== 'forgot' && step !== 'verify' && <>
            <label htmlFor="password">{step === 'reset' ? 'New password' : 'Password'}</label>
            <div className="password-wrap"><input id="password" type={visible ? 'text' : 'password'} autoComplete={newPassword ? 'new-password' : 'current-password'} minLength={newPassword ? 12 : undefined} maxLength={1024} value={password} onChange={(event) => setPassword(event.target.value)} required /><button className="password-toggle" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
            {newPassword && <><p className="muted">Use at least 12 characters.</p><label htmlFor="confirm-password">Confirm password</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></>}
          </>}
          </fieldset>
          {notice && <p role="status" className="muted">{notice}</p>}
          {pending && now >= pending.expiresAt && <p role="status" className="muted">Your code has expired. Request a new code below.</p>}
          {error && <div role="alert" className="form-error"><CircleAlert size={16} />{error}</div>}
          <button className="primary-button login-submit" disabled={busy || (codeStep && !!pending && now >= pending.expiresAt)} type="submit">{busy ? <RefreshCw className="spin" size={17} aria-label="Please wait" /> : <>{submitLabel} <ArrowRight size={18} /></>}</button>
        </form>
        {codeStep && <button className="subtle-button" style={{ display: 'block', marginTop: 12 }} disabled={busy || cooldown > 0} type="button" onClick={() => void resend()}>{cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}</button>}
        {step === 'login' && <button className="subtle-button" style={{ display: 'block', marginTop: 12 }} disabled={busy} type="button" onClick={() => changeStep('forgot')}>Forgot password?</button>}
        <button className="subtle-button" style={{ display: 'block', marginTop: 12 }} disabled={busy} type="button" onClick={() => changeStep(step === 'login' ? 'register' : 'login')}>{step === 'login' ? 'New here? Create an account' : 'Back to sign in'}</button>
        {codeStep && <button className="subtle-button" style={{ display: 'block', marginTop: 12 }} disabled={busy} type="button" onClick={() => changeStep(step === 'verify' ? 'register' : 'forgot')}>Use a different email</button>}
        <div className="login-secure"><ShieldCheck size={17} /> Your Instagram credentials stay with Meta</div>
        <p className="login-legal">By using Kurikira, you agree to our <a href="/terms/">Terms &amp; conditions</a> and acknowledge our <a href="/privacy/">Privacy policy</a>. <a href="/">About Kurikira</a></p>
      </div>
    </section>
  </div>;
}
