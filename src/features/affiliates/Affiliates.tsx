import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, Download, Handshake, Link2, QrCode, UsersRound, Wallet } from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Pagination } from '../../components/ui/pagination';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { dateTime, money } from '../billing/Billing';
import { affiliatesApi, type Page, type Referral, type Summary } from './affiliates-api';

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

function Stats({ summary, affiliates }: { summary: Summary; affiliates?: number }) {
  const stats = [
    { label: 'Verified referrals', value: summary.registered, icon: UsersRound },
    { label: 'Paying referrals', value: summary.converted, icon: Check },
    { label: 'Commission earned', value: rwf(summary.earned), icon: Wallet },
  ];
  if (affiliates !== undefined) stats.unshift({ label: 'Enrolled affiliates', value: affiliates, icon: Handshake });
  return <div className={`grid gap-3 sm:grid-cols-2 ${affiliates === undefined ? 'lg:grid-cols-3' : 'xl:grid-cols-4'}`}>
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

type ReferralRow = Referral & { customer?: { email: string }; affiliate?: { user: { email: string } } };

function ReferralHistory({ data, admin = false, onPage }: { data: Page<ReferralRow>; admin?: boolean; onPage: (page: number) => void }) {
  return <Card className={panel}>
    <h2 className="text-xl font-bold tracking-tight">Referrals</h2>
    {data.rows.length ? <>
      <Table aria-label="Referral history">
        <TableHeader><TableRow>
          {admin && <><TableHead scope="col">Affiliate</TableHead><TableHead scope="col">Customer</TableHead></>}
          <TableHead scope="col">Verified signup</TableHead><TableHead scope="col">Status</TableHead>
          <TableHead scope="col">Commission</TableHead><TableHead scope="col">Earned on</TableHead>
        </TableRow></TableHeader>
        <TableBody>{data.rows.map(row => <TableRow key={row.clientId}>
          {admin && <><TableCell>{row.affiliate?.user.email}</TableCell><TableCell>{row.customer?.email}</TableCell></>}
          <TableCell>{dateTime(row.createdAt)}</TableCell>
          <TableCell><Badge variant={row.commission ? 'success' : 'neutral'}>{row.commission ? 'Commission earned' : 'Awaiting first payment'}</Badge></TableCell>
          <TableCell>{row.commission ? rwf(row.commission.amount) : '—'}</TableCell>
          <TableCell>{row.commission ? dateTime(row.commission.earnedAt) : '—'}</TableCell>
        </TableRow>)}</TableBody>
      </Table>
      <Pager data={data} noun="referrals" onPage={onPage} />
    </> : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">
      {admin ? 'There are no verified referrals yet.' : 'Verified signups from your link will appear here.'}
    </p>}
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

export function AdminAffiliates({ refreshKey }: { refreshKey: number }) {
  const [page, setPage] = useState(1);
  const [affiliatePage, setAffiliatePage] = useState(1);
  const load = useCallback(() => affiliatesApi.admin(page, affiliatePage), [page, affiliatePage]);
  const { data, error, reload } = useAffiliateData(load, refreshKey);
  if (error) return <LoadError message={error} retry={reload} />;
  if (!data) return <PageLoading layout="table" label="Loading affiliate management" />;

  return <div className="grid min-w-0 gap-5">
    <header><h1 className="text-3xl font-extrabold tracking-tight">Affiliate management</h1>
      <p className="mt-1 text-sm text-muted">Review enrollments, referrals, and earned commissions.</p>
    </header>
    <Stats summary={data.summary} affiliates={data.affiliates.total} />
    <RateSettings amount={data.commissionAmount} updatedAt={data.updatedAt} onSave={reload} />
    <Card className={panel}>
      <h2 className="text-xl font-bold tracking-tight">Enrolled affiliates</h2>
      {data.affiliates.rows.length ? <>
        <Table aria-label="Enrolled affiliates">
          <TableHeader><TableRow><TableHead scope="col">Affiliate</TableHead><TableHead scope="col">Account</TableHead>
            <TableHead scope="col">Joined</TableHead><TableHead scope="col">Verified referrals</TableHead></TableRow></TableHeader>
          <TableBody>{data.affiliates.rows.map(row => <TableRow key={row.code}>
            <TableCell>{row.user.email}</TableCell>
            <TableCell><Badge variant={row.user.isActive ? 'success' : 'neutral'}>{row.user.isActive ? 'Active' : 'Disabled'}</Badge></TableCell>
            <TableCell>{dateTime(row.createdAt)}</TableCell><TableCell>{row._count.referrals}</TableCell>
          </TableRow>)}</TableBody>
        </Table>
        <Pager data={data.affiliates} noun="affiliates" onPage={setAffiliatePage} />
      </> : <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted">No affiliates have joined yet.</p>}
    </Card>
    <ReferralHistory data={data.referrals} admin onPage={setPage} />
  </div>;
}
