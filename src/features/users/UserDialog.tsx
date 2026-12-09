import { useRef, useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/button';
import { Dialog, DialogBody, DialogCloseButton, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Spinner } from '../../components/ui/spinner';
import { Switch } from '../../components/ui/switch';
import type { User, UserRole } from '../auth/auth-api';
import { usersApi, type ManagedUser, type UserInput } from './users-api';

type Errors = Partial<Record<'email' | 'clientName' | 'password', string>>;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const invalid = 'aria-[invalid=true]:border-danger aria-[invalid=true]:ring-danger';

function validate(values: { email: string; clientName: string; password: string }, creating: boolean, needsPassword: boolean): Errors {
  const errors: Errors = {};
  if (!values.email.trim()) errors.email = 'Enter an email address.';
  else if (!EMAIL.test(values.email.trim())) errors.email = 'Enter a valid email, for example name@company.com.';
  if (!values.clientName.trim()) errors.clientName = 'Enter the client or workspace name.';
  else if (values.clientName.trim().length < 2) errors.clientName = 'Use at least 2 characters.';
  if (needsPassword) {
    if (creating && !values.password) errors.password = 'Set an initial password.';
    else if (values.password && values.password.length < 12) errors.password = `Use at least 12 characters (${values.password.length} so far).`;
  }
  return errors;
}

function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return <div className="grid gap-2"><Label htmlFor={id}>{label}</Label>{children}{error ? <p id={`${id}-error`} role="alert" className="text-sm font-semibold leading-relaxed text-danger">{error}</p> : hint && <p id={`${id}-hint`} className="text-sm leading-relaxed text-muted">{hint}</p>}</div>;
}

export function UserDialog({ target, currentUser, onClose, onSaved }: { target: ManagedUser | null; currentUser: User; onClose: () => void; onSaved: (message: string) => Promise<void> }) {
  const [email, setEmail] = useState(target?.email || '');
  const [clientName, setClientName] = useState(target?.client.name || '');
  const [role, setRole] = useState<UserRole>(target?.role || 'CLIENT');
  const [isActive, setIsActive] = useState(target?.isActive ?? true);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [touched, setTouched] = useState<Partial<Record<keyof Errors, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const lock = useRef(false);
  const self = target?.id === currentUser.id;
  const securityChange = target ? role !== target.role || isActive !== target.isActive || Boolean(password) : role === 'ADMIN';

  const errors = validate({ email, clientName, password }, !target, target?.id !== currentUser.id);
  const shown = (key: keyof Errors) => (attempted || touched[key]) ? errors[key] : undefined;
  const touch = (key: keyof Errors) => () => setTouched(current => ({ ...current, [key]: true }));

  async function save(event: FormEvent) {
    event.preventDefault();
    if (lock.current) return;
    if (!review && Object.keys(errors).length) { setAttempted(true); document.getElementById(`managed-${errors.email ? 'email' : errors.clientName ? 'client' : 'password'}`)?.focus(); return; }
    if (securityChange && !review) { setReview(true); return; }
    lock.current = true; setBusy(true); setError('');
    const data: UserInput = { email: email.trim(), clientName: clientName.trim(), role, ...(password ? { password } : {}) };
    try {
      if (target) {
        const { role: _role, ...rest } = data;
        await usersApi.updateUser(target.id, { ...rest, ...(role !== target.role ? { role } : {}), ...(isActive !== target.isActive ? { isActive } : {}) });
      } else await usersApi.createUser(data);
      await onSaved(target ? 'User changes saved.' : 'User created. Share their sign-in details securely.');
      onClose();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not save user. Please try again.'); }
    finally { lock.current = false; setBusy(false); }
  }

  const title = review ? 'Confirm access changes' : target ? 'Edit user' : 'Add a new user';
  const description = review ? 'Review these changes before updating account access.' : 'Set up their workspace and choose what they can access.';

  return (
    <Dialog open onOpenChange={open => { if (!open && !lock.current) onClose(); }}>
      <DialogContent onEscapeKeyDown={event => { if (lock.current) event.preventDefault(); }} onPointerDownOutside={event => { if (lock.current) event.preventDefault(); }}>
        <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">Administration</p>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
            <DialogCloseButton />
          </DialogHeader>

          <DialogBody>
            {review ? (
              <div className="grid gap-5">
                <div className="rounded-2xl border border-border bg-raised/70 p-5">
                  <p className="truncate text-lg font-extrabold tracking-tight">{email}</p>
                  <dl className="grid gap-3 pt-4 text-base">
                    <div className="flex justify-between gap-4"><dt className="text-muted">Role</dt><dd className="font-bold">{role === 'ADMIN' ? 'Administrator' : 'Client'}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-muted">Access</dt><dd className="font-bold">{isActive ? 'Active' : 'Suspended'}</dd></div>
                    {password && target && <div className="flex justify-between gap-4"><dt className="text-muted">Password</dt><dd className="font-bold">Will be reset</dd></div>}
                  </dl>
                </div>
                <p className="leading-relaxed">{role === 'ADMIN' ? 'Administrators can manage every user, including roles and account access.' : 'Clients can manage campaigns in their own workspace.'}</p>
                {target && <p className="leading-relaxed text-muted">Changing a role, password, or access status signs this user out. Suspension blocks sign-in; existing campaigns keep running.</p>}
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2"><Field id="managed-email" label="Email address" error={shown('email')}><Input id="managed-email" type="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} onBlur={touch('email')} autoComplete="off" aria-invalid={Boolean(shown('email'))} aria-describedby={shown('email') ? 'managed-email-error' : undefined} className={invalid} /></Field></div>
                <div className="sm:col-span-2"><Field id="managed-client" label="Client or workspace name" error={shown('clientName')}><Input id="managed-client" maxLength={120} value={clientName} onChange={event => setClientName(event.target.value)} onBlur={touch('clientName')} aria-invalid={Boolean(shown('clientName'))} aria-describedby={shown('clientName') ? 'managed-client-error' : undefined} className={invalid} /></Field></div>
                <div className={target ? undefined : 'sm:col-span-2'}><Field id="managed-role" label="Role" hint={self ? 'Your administrator access is protected.' : role === 'ADMIN' ? 'Can manage all users and access.' : 'Can manage their own workspace.'}>
                  <Select value={role} disabled={self} onValueChange={value => setRole(value as UserRole)}>
                    <SelectTrigger id="managed-role" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="CLIENT">Client</SelectItem><SelectItem value="ADMIN">Administrator</SelectItem></SelectContent>
                  </Select>
                </Field></div>
                {target && (
                  <div className="grid content-start gap-2">
                    <Label htmlFor="managed-access">Account access</Label>
                    <div className="flex h-12 items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4">
                      <span className="font-semibold">{isActive ? 'Active' : 'Suspended'}</span>
                      <Switch id="managed-access" checked={isActive} disabled={self} onCheckedChange={setIsActive} aria-label="Account is active" />
                    </div>
                    <p className="text-sm leading-relaxed text-muted">{self ? 'You cannot suspend your own account.' : 'Suspending ends active sign-in sessions.'}</p>
                  </div>
                )}
                {!self && (
                  <div className="sm:col-span-2">
                    <Field id="managed-password" label={target ? 'New password (optional)' : 'Initial password'} hint={target ? 'Leave blank to keep the current password.' : 'Use at least 12 characters. No email is sent automatically.'} error={shown('password')}>
                      <div className="relative">
                        <Input id="managed-password" type={visible ? 'text' : 'password'} autoComplete="new-password" maxLength={1024} value={password} onChange={event => setPassword(event.target.value)} onBlur={touch('password')} aria-invalid={Boolean(shown('password'))} aria-describedby={shown('password') ? 'managed-password-error' : undefined} className={`pr-20 ${invalid}`} />
                        <button type="button" onClick={() => setVisible(v => !v)} aria-pressed={visible} className="absolute right-2 top-1/2 h-8 -translate-y-1/2 rounded-full px-3 text-xs font-bold text-muted hover:bg-raised hover:text-foreground">{visible ? 'Hide' : 'Show'}</button>
                      </div>
                    </Field>
                  </div>
                )}
              </div>
            )}
            {error && <div role="alert" className="mt-5 rounded-xl border border-danger bg-danger-surface px-4 py-3 text-sm font-semibold leading-relaxed text-danger">{error}</div>}
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => review ? setReview(false) : onClose()}>{review ? 'Back to edit' : 'Cancel'}</Button>
            <Button type="submit" disabled={busy}>{busy ? <><Spinner className="size-4" label="Saving" /> Saving</> : review ? 'Confirm changes' : target ? 'Save changes' : 'Create user'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
