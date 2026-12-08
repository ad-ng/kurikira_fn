import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Spinner } from '../../components/ui/spinner';
import { AuthShell } from './AuthShell';
import { useAuthFlow } from './use-auth-flow';

export function Login({ onLogin }: { onLogin: () => void }) {
  const a = useAuthFlow(onLogin);
  const { step, busy, codeStep, newPassword } = a;

  return (
    <AuthShell>
      <Card className="p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">{a.copy.eyebrow}</p>
        <h2 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight">{a.copy.heading}</h2>
        <p className="mt-2 leading-relaxed text-muted">{a.copy.subtitle}</p>

        <form onSubmit={a.submit} className="mt-6 flex flex-col gap-4">
          <fieldset disabled={busy} className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0">
            <div className="grid gap-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" type="email" autoComplete="email" value={a.email} readOnly={codeStep} maxLength={254} onChange={e => a.setEmail(e.target.value)} required />
            </div>
            {codeStep && (
              <div className="grid gap-2">
                <Label htmlFor="email-code">Email code</Label>
                <Input id="email-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={a.code} onChange={e => a.setCode(e.target.value.replace(/[^0-9]/g, ''))} placeholder="000000" className="tracking-[0.4em]" required />
              </div>
            )}
            {step !== 'forgot' && step !== 'verify' && (
              <>
                <div className="grid gap-2">
                  <Label htmlFor="password">{step === 'reset' ? 'New password' : 'Password'}</Label>
                  <div className="relative">
                    <Input id="password" type={a.visible ? 'text' : 'password'} autoComplete={newPassword ? 'new-password' : 'current-password'} minLength={newPassword ? 12 : undefined} maxLength={1024} value={a.password} onChange={e => a.setPassword(e.target.value)} className="pr-20" required />
                    <button type="button" onClick={a.toggleVisible} aria-pressed={a.visible} className="absolute right-2 top-1/2 h-8 -translate-y-1/2 rounded-full px-3 text-xs font-bold text-muted hover:bg-raised hover:text-foreground">{a.visible ? 'Hide' : 'Show'}</button>
                  </div>
                  {newPassword && <p className="text-sm text-muted">Use at least 12 characters.</p>}
                </div>
                {newPassword && (
                  <div className="grid gap-2">
                    <Label htmlFor="confirm-password">Confirm password</Label>
                    <Input id="confirm-password" type="password" autoComplete="new-password" minLength={12} maxLength={1024} value={a.confirmation} onChange={e => a.setConfirmation(e.target.value)} required />
                  </div>
                )}
              </>
            )}
          </fieldset>

          {a.notice && <p role="status" className="rounded-xl bg-raised px-4 py-3 text-sm leading-relaxed">{a.notice}</p>}
          {a.expired && <p role="status" className="rounded-xl bg-raised px-4 py-3 text-sm leading-relaxed">Your code has expired. Request a new code below.</p>}
          {a.error && <div role="alert" className="rounded-xl border border-danger bg-danger-surface px-4 py-3 text-sm font-semibold leading-relaxed text-danger">{a.error}</div>}

          <Button type="submit" size="lg" disabled={busy || (codeStep && a.expired)} className="w-full">
            {busy ? <><Spinner className="size-4" label="Please wait" /> Please wait</> : a.copy.submit}
          </Button>
        </form>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4">
          {step === 'login' && <Button type="button" variant="link" size="sm" disabled={busy} onClick={() => a.changeStep('forgot')}>Forgot password?</Button>}
          {codeStep && <Button type="button" variant="link" size="sm" disabled={busy || a.cooldown > 0} onClick={() => void a.resend()}>{a.cooldown > 0 ? `Resend code in ${a.cooldown}s` : 'Resend code'}</Button>}
          <Button type="button" variant="link" size="sm" disabled={busy} onClick={() => a.changeStep(step === 'login' ? 'register' : 'login')}>{step === 'login' ? 'New here? Create an account' : 'Back to sign in'}</Button>
          {codeStep && <Button type="button" variant="link" size="sm" disabled={busy} onClick={() => a.changeStep(step === 'verify' ? 'register' : 'forgot')}>Use a different email</Button>}
        </div>
      </Card>

      <p className="mt-4 text-center text-sm font-semibold text-muted">Your Instagram credentials stay with Meta.</p>
      <p className="mt-2 text-center text-xs leading-relaxed text-muted">
        By using Kurikira, you agree to our <a className="underline underline-offset-2 hover:text-foreground" href="/terms/">Terms &amp; conditions</a> and acknowledge our <a className="underline underline-offset-2 hover:text-foreground" href="/privacy/">Privacy policy</a>.
      </p>
    </AuthShell>
  );
}
