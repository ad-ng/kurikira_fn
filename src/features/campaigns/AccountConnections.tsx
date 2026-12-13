import { useState } from 'react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/spinner';
import { Switch } from '../../components/ui/switch';
import { instagramApi, type Account } from '../instagram/instagram-api';

type Status = { label: string; variant: 'success' | 'warning' | 'neutral'; on: boolean };

function statusOf(account: Account): Status {
  if (account.connectionStatus === 'disconnected') return { label: 'Disconnected', variant: 'neutral', on: false };
  if (account.connectionStatus === 'reconnect_required') return { label: 'Reconnect required', variant: 'warning', on: false };
  if (account.blockedCapabilities?.length) return { label: 'Permissions need attention', variant: 'warning', on: true };
  return { label: 'Connected', variant: 'success', on: true };
}

export function AccountConnections({ accounts, onConnect, onChanged, onNotice, onError }: {
  accounts: Account[];
  onConnect: () => Promise<void>;
  onChanged: () => Promise<void>;
  onNotice: (message: string) => void;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState<{ account: Account; action: 'disconnect' | 'replace' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const name = (account: Account) => account.username ? `@${account.username}` : account.id;

  async function connect(account: Account) {
    setConnectingId(account.id);
    try { await onConnect(); } finally { setConnectingId(null); }
  }

  function confirm(account: Account, action: 'disconnect' | 'replace') {
    setDialogError('');
    setPending({ account, action });
  }

  async function applyChange() {
    if (!pending || busy) return;
    setBusy(true); setDialogError('');
    try {
      if (pending.action === 'replace') {
        const { url } = await instagramApi.replacementUrl(pending.account.id);
        window.location.assign(url);
        return;
      }
      await instagramApi.disconnectInstagram(pending.account.id);
      onNotice(`${name(pending.account)} was disconnected. Campaign and lead history is still available.`);
      setPending(null);
      await onChanged();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Could not update the Instagram connection.';
      setDialogError(message);
      if (pending.action === 'disconnect') onError(message);
    } finally { setBusy(false); }
  }

  const replacing = pending?.action === 'replace';

  return (
    <section className="panel campaign-list" aria-label="Instagram connections">
      <div className="campaign-list-heading">
        <div>
          <h2>Instagram connections</h2>
          <p className="m-0 mt-1 text-sm text-muted">{accounts.filter(account => statusOf(account).on).length} of {accounts.length} connected</p>
        </div>
        <Button type="button" variant="secondary" size="sm" aria-label="Connect Instagram" onClick={() => void onConnect()}>Connect account</Button>
      </div>
      <ul className="divide-y divide-border">
        {accounts.map(account => {
          const status = statusOf(account);
          const working = connectingId === account.id;
          return (
            <li key={account.id} className="campaign-panel-row grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 py-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-raised"><InstagramMark size={24} /></span>
              <div className="min-w-0">
                <p className="m-0 truncate text-base font-bold" title={name(account)}>{name(account)}</p>
                <div className="mt-1"><Badge variant={status.variant}>{status.label}</Badge></div>
              </div>
              <div className="col-span-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 sm:col-span-1 sm:justify-end">
              {status.on && Boolean(account.blockedCapabilities?.length) && (
                <Button type="button" variant="secondary" size="sm" aria-label={`Reconnect ${name(account)}`} disabled={connectingId !== null} onClick={() => void connect(account)}>Reconnect</Button>
              )}
              {account.connectionStatus === 'reconnect_required' && (
                <Button type="button" variant="secondary" size="sm" aria-label={`Disconnect ${name(account)}`} onClick={() => confirm(account, 'disconnect')}>Disconnect</Button>
              )}
              {account.connectionStatus !== 'disconnected' && (
                <Button type="button" variant="secondary" size="sm" aria-label={`Replace account ${name(account)}`} disabled={connectingId !== null} onClick={() => confirm(account, 'replace')}>Replace account</Button>
              )}
              <div className="ms-auto flex items-center">
                {working ? <Spinner className="size-5" label="Opening Meta" /> : (
                  <Switch
                    checked={status.on}
                    disabled={connectingId !== null}
                    aria-label={status.on ? `Disconnect ${name(account)}` : `Connect ${name(account)}`}
                    onCheckedChange={next => { if (next) void connect(account); else confirm(account, 'disconnect'); }}
                  />
                )}
              </div>
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog open={Boolean(pending)} onOpenChange={open => { if (!open && !busy) setPending(null); }}>
        <DialogContent onEscapeKeyDown={event => { if (busy) event.preventDefault(); }} onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
          <DialogHeader>
            <DialogTitle>{replacing ? 'Replace' : 'Disconnect'} {pending && name(pending.account)}?</DialogTitle>
            <DialogDescription>
              {replacing
                ? 'Once the new account connects, Kurikira will disconnect this account, pause its campaigns, and stop its pending replies and questionnaires.'
                : 'Pending replies and questionnaires will stop and its campaigns will be paused.'}
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            {replacing && <p className="mb-3 leading-relaxed text-muted">In Meta, share one different Instagram account. Your campaign and lead history will stay with the original account.</p>}
            <p className="leading-relaxed text-muted">Replies already sent or in progress may still be delivered.{!replacing && ' Campaign and lead history will be kept, and you can reconnect at any time.'}</p>
            {dialogError && <div role="alert" className="mt-5 rounded-xl border border-danger bg-danger-surface px-4 py-3 text-sm font-semibold text-danger">{dialogError}</div>}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setPending(null)}>{replacing ? 'Cancel' : 'Keep connected'}</Button>
            <Button type="button" disabled={busy} onClick={() => void applyChange()}>{busy && <Spinner className="size-4" label={replacing ? "Opening Meta" : "Disconnecting"} />}{replacing ? 'Continue to Meta' : busy ? 'Disconnecting' : 'Disconnect'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
