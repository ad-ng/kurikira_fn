import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Banknote, Check, Copy, Download, Handshake, Hourglass, Link2, QrCode, UsersRound, Wallet } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Pagination } from '../../components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { dateTime, money } from '../billing/Billing';
import { affiliatesApi, type AdminReferral, type Page, type PayoutStatus, type Referral, type Summary } from './affiliates-api';

const rwf = (amount: number) => money(amount, 'RWF');
const errorText = (cause: unknown) => cause instanceof Error ? cause.message : 'Unable to load affiliate information.';
const panel = 'grid min-w-0 gap-5 p-5 sm:p-6';

function useAffiliateData<T>(load: () => Promise<T>, refreshKey: number) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [reloadCount, setReloadCount] = useState(0);
  const reload = () => setReloadCount(count => count + 1);
  useEffect(() => {
    let active = true;
    setError('');
    load().then(value => {
      if (active) setData(value);
    }).catch(cause => {
      if (active) setError(errorText(cause));
    });
    return () => { active = false; };
  }, [load, refreshKey, reloadCount]);
  return { data, error, reload };
}

function LoadError({ message, retry }: { message: string; retry: () => void }) {
  return <Card className={panel}><p role="alert" className="text-danger">{message}</p><Button variant="secondary" className="w-fit" onClick={retry}>Try again</Button></Card>;
}

function Stats({ summary, payouts }: { summary: Summary; payouts?: { affiliates: number; owed: number; paid: number } }) {
  const stats = [
    { label: 'Verified referrals', value: summary.registered, icon: UsersRound },
    { label: 'Paying referrals', value: summary.converted, icon: Check },
    { label: 'Commission earned', value: rwf(summary.earned), icon: Wallet },
  ];
  if (payouts) {
    stats.unshift(
      { label: 'Outstanding payouts', value: rwf(payouts.owed), icon: Hourglass },
      { label: 'Paid out', value: rwf(payouts.paid), icon: Banknote },
    );
    stats.push({ label: 'Enrolled affiliates', value: payouts.affiliates, icon: Handshake });
  }
  return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {stats.map(({ label, value, icon: Icon }) => <Card key={label} className="grid min-w-0 gap-3 p-4">
      <div className="flex items-center justify-between gap-2 text-sm font-semibold text-muted">
        {label}<Icon className="size-4 shrink-0" aria-hidden="true" />
      </div>
      <strong className="break-words text-2xl font-bold tracking-tight">{value}</strong>
    </Card>)}
  </div>;
}

function Pager({ data, noun, onPage }: { data: Page<unknown>; noun: string; onPage: (page: number) => void }) {
  return <Pagination page={data.page} pageSize={data.pageSize} total={data.total}
    pageCount={Math.max(1, Math.ceil(data.total / data.pageSize))} noun={noun} onPage={onPage} />;
}

type PaymentTarget = { clientId: string; affiliateEmail: string; amount: number };

function ReferralHistory({ data, onPage, payout }: {
  data: Page<Referral | AdminReferral>;
  onPage: (page: number) => void;
  payout?: { status: PayoutStatus; onStatusChange: (status: PayoutStatus) => void; onSelect: (target: PaymentTarget) => void };
}) {
  const emptyMessage = payout
    ? payout.status === 'all' ? 'There are no verified referrals yet.' : 'No commissions match this payout status.'
    : 'Verified signups from your link will appear here.';

  return <Card className={panel}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-xl font-bold tracking-tight">Referrals</h2>
      {payout && <div className="grid gap-1.5">
        <Label htmlFor="affiliate-payout-filter">Payout status</Label>
        <Select value={payout.status} onValueChange={value => payout.onStatusChange(value as PayoutStatus)}>
          <SelectTrigger id="affiliate-payout-filter" className="min-w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All referrals</SelectItem>
            <SelectItem value="unpaid">Unpaid commissions</SelectItem>
            <SelectItem value="paid">Paid commissions</SelectItem>
          </SelectContent>
        </Select>
      </div>}
    </div>
    {data.rows.length ? <>
      <Table aria-label="Referral history">
        <TableHeader><TableRow>
          {payout && <><TableHead scope="col">Affiliate</TableHead><TableHead scope="col">Customer</TableHead></>}
          <TableHead scope="col">Verified signup</TableHead><TableHead scope="col">Status</TableHead>
          <TableHead scope="col">Commission</TableHead><TableHead scope="col">Earned on</TableHead>
          {payout && <TableHead scope="col">Payout</TableHead>}
        </TableRow></TableHeader>
        <TableBody>{data.rows.map(row => {
          const adminRow = 'affiliate' in row ? row : null;
          const commission = row.commission;
          const recorded = adminRow?.commission?.paidAt;
          const earnedStatus = payout ? (recorded ? 'Paid' : 'Owed') : 'Commission earned';
          return <TableRow key={row.clientId}>
            {payout && <><TableCell>{adminRow?.affiliate.user.email}</TableCell><TableCell>{adminRow?.customer.email}</TableCell></>}
            <TableCell>{dateTime(row.createdAt)}</TableCell>
            <TableCell><Badge variant={recorded || (commission && !payout) ? 'success' : 'neutral'}>{commission ? earnedStatus : 'Awaiting first payment'}</Badge></TableCell>
            <TableCell>{commission ? rwf(commission.amount) : '—'}</TableCell>
            <TableCell>{commission ? dateTime(commission.earnedAt) : '—'}</TableCell>
            {payout && <TableCell>{recorded ? <div className="grid gap-1">
              <span className="max-w-48 whitespace-normal break-all font-medium">{adminRow?.commission?.paymentReference}</span>
              <span className="text-xs text-muted">{dateTime(recorded)} (Kigali time)</span>
            </div> : commission && adminRow ? <Button size="sm" variant="secondary" onClick={() => payout.onSelect({
              clientId: row.clientId, affiliateEmail: adminRow.affiliate.user.email, amount: commission.amount,
            })}>Mark paid</Button> : '—'}</TableCell>}
          </TableRow>;
        })}</TableBody>
      </Table>
      <Pager data={data} noun="referrals" onPage={onPage} />
    </> : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">{emptyMessage}</p>}
  </Card>;
}

function ReferralSharing({ code, commissionAmount }: { code: string; commissionAmount: number }) {
  const url = new URL('/app', window.location.origin);
  url.searchParams.set('ref', code);
  const link = url.href;
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const qrCode = useRef<HTMLCanvasElement>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setNotice('Referral link copied.');
    } catch {
      input.current?.focus();
      input.current?.select();
      setNotice('The link is selected. Copy it using your device.');
    }
  }

  function downloadQrCode() {
    const canvas = qrCode.current;
    if (!canvas) return;
    const download = document.createElement('a');
    download.href = canvas.toDataURL('image/png');
    download.download = 'kurikira-referral-qr.png';
    download.click();
  }

  return <Card className={panel}>
    <div>
      <h2 className="text-xl font-bold tracking-tight">Share your referral</h2>
      <p className="mt-1 text-sm text-muted">Earn {rwf(commissionAmount)} when a new customer you refer pays for their first eligible subscription.</p>
    </div>
    <Tabs defaultValue="link" onValueChange={() => setNotice('')} className="grid min-w-0 gap-4">
      <TabsList aria-label="Referral sharing method" className="w-fit">
        <TabsTrigger value="link"><Link2 className="size-4" aria-hidden="true" />URL link</TabsTrigger>
        <TabsTrigger value="qr"><QrCode className="size-4" aria-hidden="true" />QR code</TabsTrigger>
      </TabsList>
      <TabsContent value="link" className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="affiliate-link" className="sr-only">Referral link</Label>
          <Input ref={input} id="affiliate-link" value={link} readOnly onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 basis-64" />
          <Button onClick={() => void copy()}><Copy className="size-4" aria-hidden="true" />Copy link</Button>
        </div>
        {notice && <p role="status" className="text-sm text-muted">{notice}</p>}
      </TabsContent>
      <TabsContent value="qr" className="flex flex-wrap items-center gap-4">
        <QRCodeCanvas ref={qrCode} value={link} size={224} marginSize={4} level="M"
          role="img" aria-label="QR code for your Kurikira referral link" className="rounded-xl border border-border" />
        <div className="grid gap-3">
          <p className="text-sm text-muted">Scan with a phone camera to open your referral link.</p>
          <Button variant="secondary" onClick={downloadQrCode} className="w-fit">
            <Download className="size-4" aria-hidden="true" />Download QR code
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  </Card>;
}

export function Affiliates({ refreshKey }: { refreshKey: number }) {
  const [page, setPage] = useState(1);
  const load = useCallback(() => affiliatesApi.dashboard(page), [page]);
  const { data, error, reload } = useAffiliateData(load, refreshKey);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  async function join() {
    setJoining(true);
    setJoinError('');
    try {
      await affiliatesApi.join();
      reload();
    } catch (cause) {
      setJoinError(errorText(cause));
    } finally {
      setJoining(false);
    }
  }

  if (error) return <LoadError message={error} retry={reload} />;
  if (!data) return <PageLoading layout="table" label="Loading affiliate dashboard" />;

  return <div className="grid min-w-0 gap-5">
    <header><h1 className="text-3xl font-extrabold tracking-tight">Affiliates</h1>
      <p className="mt-1 text-sm text-muted">Share Kurikira and earn a commission for each eligible new customer.</p>
    </header>
    {data.profile === null ? <Card className={panel}>
      <h2 className="text-xl font-bold tracking-tight">Join the affiliate program</h2>
      <p className="text-sm text-muted">Earn {rwf(data.commissionAmount)} when a new customer you refer pays for their first subscription. You can join with or without a paid subscription.</p>
      {joinError && <p role="alert" className="text-sm text-danger">{joinError}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={joining} onClick={() => void join()}>{joining ? 'Joining…' : 'Join program'}</Button>
        <Button asChild variant="link"><a href="/affiliates">How it works</a></Button>
      </div>
    </Card> : <>
      <Stats summary={data.summary} />
      <ReferralSharing code={data.profile.code} commissionAmount={data.commissionAmount} />
      <ReferralHistory data={data.referrals} onPage={setPage} />
    </>}
  </div>;
}

function RateSettings({ amount, updatedAt, onSave }: { amount: number; updatedAt: string; onSave: () => void }) {
  const [value, setValue] = useState(String(amount));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      await affiliatesApi.updateRate(Number(value));
      setMessage('Commission rate saved.');
      onSave();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }
  return <Card className={panel}>
    <div><h2 className="text-xl font-bold tracking-tight">Commission rate</h2>
      <p className="mt-1 text-sm text-muted">The current rate applies when the first eligible payment is confirmed. Earned commissions keep their original amount.</p>
    </div>
    <form className="grid max-w-sm gap-2" onSubmit={submit}>
      <Label htmlFor="affiliate-rate">Commission per paying referral (RWF)</Label>
      <div className="flex flex-wrap gap-2">
        <Input id="affiliate-rate" type="number" value={value} onChange={event => setValue(event.target.value)}
          min={1} max={2147483647} step={1} disabled={busy} required className="w-full sm:w-44" />
        <Button type="submit" disabled={busy || Number(value) === amount}>{busy ? 'Saving…' : 'Save rate'}</Button>
      </div>
    </form>
    {message && <p role="status" className="text-sm text-success">{message}</p>}
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
    <p className="text-xs text-muted">Current rate {rwf(amount)} · Updated {dateTime(updatedAt)}</p>
  </Card>;
}

function MarkPayoutDialog({ target, onClose, onSaved }: {
  target: PaymentTarget;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy || !reference.trim()) return;
    setBusy(true);
    setError('');
    try {
      await affiliatesApi.markPaid(target.clientId, reference.trim());
      onSaved();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
    <DialogContent>
      <form onSubmit={save} className="flex min-h-0 flex-col">
        <DialogHeader>
          <DialogTitle>Mark commission as paid</DialogTitle>
          <DialogDescription className="break-words">
            Record the {rwf(target.amount)} you already sent to {target.affiliateEmail}.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-2">
          <Label htmlFor="affiliate-payment-reference">Payment reference</Label>
          <Input id="affiliate-payment-reference" required maxLength={120} autoComplete="off"
            disabled={busy} value={reference} onChange={event => setReference(event.target.value)} />
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={busy || !reference.trim()}>{busy ? 'Recording…' : 'Record payout'}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}

export function AdminAffiliates({ refreshKey }: { refreshKey: number }) {
  const [page, setPage] = useState(1);
  const [affiliatePage, setAffiliatePage] = useState(1);
  const [payoutStatus, setPayoutStatus] = useState<PayoutStatus>('all');
  const [paymentTarget, setPaymentTarget] = useState<PaymentTarget | null>(null);
  const [notice, setNotice] = useState('');
  const load = useCallback(() => affiliatesApi.admin(page, affiliatePage, payoutStatus), [page, affiliatePage, payoutStatus]);
  const { data, error, reload } = useAffiliateData(load, refreshKey);
  if (error) return <LoadError message={error} retry={reload} />;
  if (!data) return <PageLoading layout="table" label="Loading affiliate management" />;

  return <div className="grid min-w-0 gap-5">
    <header><h1 className="text-3xl font-extrabold tracking-tight">Affiliate management</h1>
    </header>
    <Stats summary={data.summary} payouts={{ affiliates: data.affiliates.total, owed: data.summary.owed, paid: data.summary.paid }} />
    {notice && <p role="status" className="text-sm text-success">{notice}</p>}
    <RateSettings amount={data.commissionAmount} updatedAt={data.updatedAt} onSave={reload} />
    <Card className={panel}>
      <h2 className="text-xl font-bold tracking-tight">Enrolled affiliates</h2>
      {data.affiliates.rows.length ? <>
        <Table aria-label="Enrolled affiliates">
          <TableHeader><TableRow><TableHead scope="col">Affiliate</TableHead><TableHead scope="col">Account</TableHead>
            <TableHead scope="col">Joined</TableHead><TableHead scope="col">Verified referrals</TableHead><TableHead scope="col">Owed</TableHead></TableRow></TableHeader>
          <TableBody>{data.affiliates.rows.map(row => <TableRow key={row.code}>
            <TableCell>{row.user.email}</TableCell>
            <TableCell><Badge variant={row.user.isActive ? 'success' : 'neutral'}>{row.user.isActive ? 'Active' : 'Disabled'}</Badge></TableCell>
            <TableCell>{dateTime(row.createdAt)}</TableCell><TableCell>{row._count.referrals}</TableCell><TableCell>{rwf(row.owed)}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
        <Pager data={data.affiliates} noun="affiliates" onPage={setAffiliatePage} />
      </> : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">No affiliates have joined yet.</p>}
    </Card>
    <ReferralHistory data={data.referrals} onPage={setPage} payout={{
      status: payoutStatus,
      onStatusChange: status => { setPayoutStatus(status); setPage(1); },
      onSelect: target => { setNotice(''); setPaymentTarget(target); },
    }} />
    {paymentTarget && <MarkPayoutDialog target={paymentTarget} onClose={() => setPaymentTarget(null)} onSaved={() => {
      setPaymentTarget(null);
      setNotice('Payout recorded.');
      if (payoutStatus === 'unpaid' && data.referrals.rows.length === 1 && page > 1) setPage(page - 1);
      reload();
    }} />}
  </div>;
}
