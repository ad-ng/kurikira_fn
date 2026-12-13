import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, CreditCard, FileText, LayoutDashboard, ReceiptText, ShieldCheck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Spinner } from '../../components/ui/spinner';
import { Switch } from '../../components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { accessLabels, dateTime, errorMessage, money, paymentLabels, unresolved } from './Billing';
import { billingApi, manualPaymentProvider, type AdminOverview, type AdminPayment, type Page, type PaymentDetail, type Plan, type Workspace, type WorkspaceDetail } from './billing-api';

type Tab = 'overview' | 'workspaces' | 'payments' | 'plan';
const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard }, { id: 'workspaces', label: 'Subscriptions', icon: Users },
  { id: 'payments', label: 'Payments', icon: CreditCard }, { id: 'plan', label: 'Plan settings', icon: FileText }
];
type AccessKey = keyof typeof accessLabels;
type PaymentKey = keyof typeof paymentLabels;
const accessTone: Record<AccessKey, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
  TRIAL: 'info', PAID: 'success', GRANTED: 'info', EXPIRED_TRIAL: 'warning', EXPIRED_SUBSCRIPTION: 'warning', SUSPENDED: 'danger', NONE: 'neutral'
};
const paymentTone: Record<PaymentKey, 'success' | 'info' | 'warning' | 'danger' | 'neutral'> = {
  PENDING: 'warning', COMPLETED: 'success', FAILED: 'danger', UNCERTAIN: 'warning'
};
const AccessBadge = ({ status }: { status: AccessKey }) => <Badge variant={accessTone[status]}>{accessLabels[status]}</Badge>;
const PaymentBadge = ({ status }: { status: PaymentKey }) => <Badge variant={paymentTone[status]}>{paymentLabels[status]}</Badge>;

const dateBoundary = (value: string, inclusiveEnd = false) => {
  if (!value) return '';
  const midnight = Date.parse(`${value}T00:00:00+02:00`);
  return new Date(midnight + (inclusiveEnd ? 86400000 : 0)).toISOString();
};

const ALL = 'all';
const panelClass = 'grid min-w-0 content-start gap-5 p-5 sm:p-6';

function Panel({ title, description, action, children, className = '' }: { title?: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return <Card className={`${panelClass} ${className}`}>
    {(title || action) && <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="grid gap-1">{title && <h2 className="m-0 text-xl font-bold tracking-tight">{title}</h2>}{description && <p className="m-0 text-sm text-muted">{description}</p>}</div>
      {action}
    </div>}
    {children}
  </Card>;
}

function Field({ label, id, children, hint }: { label: string; id?: string; children: ReactNode; hint?: string }) {
  return <div className="grid min-w-0 gap-2"><Label htmlFor={id}>{label}</Label>{children}{hint && <p className="m-0 text-xs text-muted">{hint}</p>}</div>;
}

function FilterSelect({ id, value, onChange, allLabel, labels }: { id: string; value: string; onChange: (value: string) => void; allLabel: string; labels: Record<string, string> }) {
  return <Select value={value || ALL} onValueChange={next => onChange(next === ALL ? '' : next)}>
    <SelectTrigger id={id}><SelectValue /></SelectTrigger>
    <SelectContent><SelectItem value={ALL}>{allLabel}</SelectItem>{Object.entries(labels).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
  </Select>;
}

function ErrorNote({ message }: { message: string }) {
  return message ? <p className="m-0 rounded-xl border border-danger/40 bg-danger-surface px-4 py-3 text-sm font-semibold text-danger" role="alert">{message}</p> : null;
}

function Stat({ label, value, icon: Icon, large = false, className = '' }: { label: string; value: ReactNode; icon?: LucideIcon; large?: boolean; className?: string }) {
  return <div className={`grid min-w-0 content-between gap-3 rounded-xl border border-border bg-raised p-4 ${className}`}>
    <div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold text-muted">{label}</span>{Icon && <Icon className="size-4 shrink-0 text-muted" aria-hidden="true" />}</div>
    <strong className={`break-words font-bold tracking-tight ${large ? 'text-2xl sm:text-3xl' : 'text-2xl'}`}>{value}</strong>
  </div>;
}

function Pager({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  if (total <= pageSize && page <= 1) return null;
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
    <Button type="button" size="sm" variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft className="size-4" aria-hidden="true" />Previous</Button>
    <span className="text-sm font-semibold text-muted">Page {page} of {Math.max(1, Math.ceil(total / pageSize))}</span>
    <Button type="button" size="sm" variant="secondary" disabled={page * pageSize >= total} onClick={() => onChange(page + 1)}>Next<ChevronRight className="size-4" aria-hidden="true" /></Button>
  </div>;
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="m-0 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">{children}</p>;
}

function Overview({ data }: { data: AdminOverview }) {
  const amounts = (rows: { amount: number | string; currency: string }[]) => rows.length
    ? rows.map(row => money(row.amount, row.currency)).join(' · ') : money(0, data.plan.currency);
  return <div className="grid gap-5">
    <Panel title="Production revenue" description="Estimated recurring revenue uses active paid periods, normalized to 30 days.">
      <div className="grid gap-4 md:grid-cols-3">
        <Stat large icon={Wallet} label="Collected revenue" value={amounts(data.collected)} />
        <Stat large icon={ReceiptText} label="Collected this month" value={amounts(data.collectedThisMonth)} />
        <Stat large icon={CreditCard} label="Monthly recurring revenue" value={amounts(data.estimatedMonthlyRevenue.map(item => ({ ...item, amount: item.estimate })))} />
      </div>
    </Panel>
    <div className="grid items-stretch gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title="Subscription status" description="Workspaces grouped by current access.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.entries(accessLabels) as [AccessKey, string][]).map(([key, label], index, all) =>
            <Stat key={key} className={index === all.length - 1 ? 'sm:col-span-2 lg:col-span-3' : ''} label={label} value={data.statuses[key] ?? 0} />)}
        </div>
      </Panel>
      <div className="grid content-stretch gap-5">
        <Panel title="Customers"><div className="grid gap-3 sm:grid-cols-2"><Stat icon={Users} label="Registered customers" value={data.registeredCustomers} /><Stat icon={ShieldCheck} label="Workspaces" value={data.workspaces} /></div></Panel>
        <Panel title="Payments"><div className="grid gap-3 sm:grid-cols-2">
          {(Object.entries(paymentLabels) as [PaymentKey, string][]).map(([key, label]) => <Stat key={key} label={label} value={data.payments[key] ?? 0} />)}
        </div></Panel>
      </div>
    </div>
  </div>;
}

function Workspaces({ refreshKey, onOpen }: { refreshKey: number; onOpen: (id: string) => void }) {
  const [data, setData] = useState<Page<Workspace> | null>(null);
  const [query, setQuery] = useState({ search: '', status: '', paymentStatus: '', page: '1' });
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      setError('');
      billingApi.workspaces(new URLSearchParams(query)).then(value => { if (live) setData(value); })
        .catch(cause => { if (live) setError(errorMessage(cause)); });
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [query, refreshKey]);
  const field = (key: keyof typeof query, value: string) => setQuery(current => ({ ...current, page: '1', [key]: value }));
  return <Panel title="Customer subscriptions" description="Open a workspace to review its access history and make changes.">
    <div className="grid gap-4 md:grid-cols-3">
      <Field label="Search customers or workspaces" id="ws-search"><Input id="ws-search" type="search" value={query.search} onChange={event => field('search', event.target.value)} /></Field>
      <Field label="Access status" id="ws-status"><FilterSelect id="ws-status" value={query.status} onChange={value => field('status', value)} allLabel="All subscriptions" labels={accessLabels} /></Field>
      <Field label="Payment status" id="ws-payment"><FilterSelect id="ws-payment" value={query.paymentStatus} onChange={value => field('paymentStatus', value)} allLabel="All payments" labels={paymentLabels} /></Field>
    </div>
    <ErrorNote message={error} />
    {data ? <>
      <div className="overflow-hidden rounded-xl border border-border"><Table className="min-w-[64rem]"><TableHeader><TableRow className="bg-raised hover:bg-raised"><TableHead>Workspace</TableHead><TableHead>Customer</TableHead><TableHead>Registered</TableHead><TableHead>Plan</TableHead><TableHead>Access</TableHead>
        <TableHead>Trial ends</TableHead><TableHead>Paid access ends</TableHead><TableHead>Complimentary</TableHead><TableHead>Last verified payment</TableHead><TableHead>Payments</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
        <TableBody>{data.rows.map(row => <TableRow key={row.id}>
          <TableCell><Button variant="link" size="sm" className="h-auto font-bold" onClick={() => onOpen(row.id)}>{row.name}</Button></TableCell>
          <TableCell>{row.customer?.email || 'None'}</TableCell>
          <TableCell className="whitespace-nowrap">{dateTime(row.customer?.createdAt ?? row.createdAt)}</TableCell>
          <TableCell>{row.subscription.paid?.payment?.planName ?? row.subscription.scheduled?.payment?.planName ?? 'Kurikira'}</TableCell>
          <TableCell><AccessBadge status={row.subscription.status} /></TableCell>
          <TableCell className="whitespace-nowrap">{dateTime(row.subscription.trial?.endsAt)}</TableCell>
          <TableCell className="whitespace-nowrap">{dateTime(row.subscription.paidEndsAt)}</TableCell>
          <TableCell className="whitespace-nowrap">{row.subscription.manual ? row.subscription.manual.endsAt ? dateTime(row.subscription.manual.endsAt) : 'Indefinite' : 'None'}</TableCell>
          <TableCell className="whitespace-nowrap">{dateTime(row.latestPayment?.verifiedAt)}</TableCell>
          <TableCell>{row.totalPayments}</TableCell>
          <TableCell><Badge variant={row.subscription.suspended ? 'danger' : 'neutral'}>{row.subscription.suspended ? 'Suspended' : 'Clear'}</Badge></TableCell>
        </TableRow>)}</TableBody></Table></div>
      {data.rows.length === 0 && <Empty>No matching workspaces.</Empty>}
      <Pager {...data} onChange={page => setQuery({ ...query, page: String(page) })} />
    </> : <PageLoading layout="table" label="Loading subscriptions" />}
  </Panel>;
}

const accessActions = {
  RECORD_MANUAL_PAYMENT: 'Grant paid subscription',
  GRANT: 'Grant complimentary access', EXTEND_GRANT: 'Extend a complimentary grant', SHORTEN_GRANT: 'Shorten a complimentary grant', REVOKE_GRANT: 'Revoke a complimentary grant',
  EXTEND_TRIAL: 'Extend current trial', SHORTEN_TRIAL: 'Shorten current trial', END_TRIAL: 'End trial now', ADDITIONAL_TRIAL: 'Grant an additional trial', SUSPEND: 'Suspend workspace access', RESTORE: 'Restore workspace eligibility'
};
type Action = keyof typeof accessActions;
const validDate = (value: number) => Number.isFinite(value) ? new Date(value).toISOString() : null;

function AccessForm({ workspace, onSaved }: { workspace: WorkspaceDetail; onSaved: () => void }) {
  const [action, setAction] = useState<Action>('GRANT');
  const [duration, setDuration] = useState('14');
  const [trialDays, setTrialDays] = useState(14);
  const [subscriptionMonths, setSubscriptionMonths] = useState('1');
  const [paymentAmount, setPaymentAmount] = useState('');
  const [custom, setCustom] = useState('');
  const [grantId, setGrantId] = useState('');
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const now = Date.now();
  const trial = workspace.subscription.trial;
  const trialEnd = trial ? Date.parse(trial.endsAt) : 0;
  const trialActive = trialEnd > now;
  const manualPayment = action === 'RECORD_MANUAL_PAYMENT';
  const plan = workspace.plan;
  const months = Number(subscriptionMonths);
  const amount = Number(paymentAmount);
  const paymentFieldsValid = Boolean(plan) && Number.isSafeInteger(months) && months > 0
    && Number.isInteger(amount) && amount > 0 && amount <= 2147483647;
  const paidStart = Math.max(now, trialEnd, Date.parse(workspace.subscription.prepaidThrough ?? '') || 0);
  const paidEnd = plan ? paidStart + months * plan.durationDays * 86400000 : NaN;
  const paidDatesValid = Number.isFinite(new Date(paidEnd).getTime());
  const hasScheduledTrial = workspace.billingTrials.some(period => !period.cancelledAt && Date.parse(period.startsAt) > now);
  const grants = workspace.billingGrants.filter(item => !item.revokedAt && (!item.endsAt || Date.parse(item.endsAt) > now));
  const grant = grants.find(item => item.id === grantId);
  const grantLength = action === 'GRANT' || action === 'EXTEND_GRANT';
  const trialLength = action === 'EXTEND_TRIAL' || action === 'ADDITIONAL_TRIAL';
  const shortening = action === 'SHORTEN_TRIAL' || action === 'SHORTEN_GRANT';
  const wantsGrant = action === 'EXTEND_GRANT' || action === 'SHORTEN_GRANT' || action === 'REVOKE_GRANT';
  const baseline = action === 'EXTEND_GRANT' && grant?.endsAt ? Date.parse(grant.endsAt)
    : action === 'EXTEND_TRIAL' ? trialEnd
    : action === 'ADDITIONAL_TRIAL' ? Math.max(now, ...workspace.billingTrials.filter(period => !period.cancelledAt).map(period => Date.parse(period.endsAt)))
    : now;
  const wantsDate = shortening || (grantLength && duration === 'custom');
  const endsAt = wantsDate && custom ? validDate(Date.parse(`${custom}:00+02:00`)) : null;
  const indefinite = grantLength && duration === 'indefinite';
  const days = trialLength ? trialDays : Number(duration);
  const preview = endsAt ?? (indefinite || shortening ? null : validDate(baseline + days * 86400000));
  const latestEnd = action === 'SHORTEN_TRIAL' ? trialEnd : action === 'SHORTEN_GRANT' && grant?.endsAt ? Date.parse(grant.endsAt) : Infinity;
  const dateValid = !wantsDate || (endsAt !== null && Date.parse(endsAt) > (shortening ? now : baseline) && Date.parse(endsAt) < latestEnd);
  const ready = confirm && !busy && reason.trim().length > 0 && (!wantsGrant || Boolean(grantId))
    && dateValid && (!manualPayment || (paymentFieldsValid && paidDatesValid));

  useEffect(() => { setConfirm(false); }, [action, duration, trialDays, subscriptionMonths, paymentAmount, custom, grantId, reason, plan?.updatedAt]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready) return;
    setBusy(true); setError('');
    try {
      const details = manualPayment ? { months, amount, expectedPlanUpdatedAt: plan?.updatedAt } : { days, endsAt, indefinite, grantId };
      await billingApi.changeAccess(workspace.id, { action, ...details, reason,
        confirmed: true, expectedState: workspace.revision });
      setReason(''); setConfirm(false); onSaved();
    } catch (cause) { setError(errorMessage(cause)); setConfirm(false); }
    finally { setBusy(false); }
  }

  const allowed = Object.entries(accessActions).filter(([value]) => {
    if (value === 'RECORD_MANUAL_PAYMENT') return Boolean(plan);
    if (value === 'SUSPEND' || value === 'RESTORE') return workspace.subscription.suspended === (value === 'RESTORE');
    if (value === 'EXTEND_TRIAL' || value === 'SHORTEN_TRIAL') return trialActive;
    if (value === 'END_TRIAL') return trialActive || hasScheduledTrial;
    if (value === 'EXTEND_GRANT') return grants.some(item => item.endsAt);
    if (value === 'SHORTEN_GRANT' || value === 'REVOKE_GRANT') return grants.length > 0;
    return true;
  });
  return <form className="grid max-w-3xl gap-4" onSubmit={submit}>
    <Field label="Action" id="access-action"><Select value={action} onValueChange={value => { setAction(value as Action); setGrantId(''); setCustom(''); setError(''); }}>
      <SelectTrigger id="access-action"><SelectValue /></SelectTrigger>
      <SelectContent>{allowed.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent></Select></Field>
    {manualPayment && plan && <>
      <Field label="Subscription months" id="access-months" hint={`Each billing month includes ${plan.durationDays} days of access.`}>
        <Input id="access-months" type="number" required min={1} step={1} value={subscriptionMonths} onChange={event => setSubscriptionMonths(event.target.value)} />
      </Field>
      <Field label={`Manual payment received (${plan.currency})`} id="access-paid-amount">
        <Input id="access-paid-amount" type="number" required min={1} max={2147483647} step={1} value={paymentAmount} onChange={event => setPaymentAmount(event.target.value)} />
      </Field>
      {months > 0 && Number.isInteger(months) && paidDatesValid && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">
        Paid access {paidStart > now ? `starts ${dateTime(new Date(paidStart).toISOString())}` : 'starts when saved'} and ends {dateTime(new Date(paidEnd).toISOString())}.
      </p>}
    </>}
    {wantsGrant && <Field label="Complimentary grant" id="access-grant"><Select value={grantId} onValueChange={setGrantId}>
      <SelectTrigger id="access-grant"><SelectValue placeholder="Choose a grant" /></SelectTrigger>
      <SelectContent>{grants.filter(item => action !== 'EXTEND_GRANT' || item.endsAt).map(item =>
        <SelectItem value={item.id} key={item.id}>{item.endsAt ? dateTime(item.endsAt) : 'Indefinite access'} · {item.reason}</SelectItem>)}</SelectContent></Select></Field>}
    {grantLength && <Field label="Duration" id="access-duration"><Select value={duration} onValueChange={setDuration}>
      <SelectTrigger id="access-duration"><SelectValue /></SelectTrigger>
      <SelectContent>{[7, 14, 30, 90].map(count => <SelectItem key={count} value={String(count)}>{count} days</SelectItem>)}
        <SelectItem value="custom">Custom expiration</SelectItem><SelectItem value="indefinite">Indefinite</SelectItem></SelectContent></Select></Field>}
    {wantsDate && <Field label="Expiration in Kigali time" id="access-custom" hint={shortening ? 'Choose a future time before the current end, if one is set.' : undefined}>
      <Input id="access-custom" type="datetime-local" required value={custom} onChange={event => setCustom(event.target.value)} />
      {custom && !dateValid && <p className="text-sm text-danger" role="alert">Choose a valid expiration for this action.</p>}
    </Field>}
    {trialLength && <Field label="Additional trial days" id="access-trial"><Input id="access-trial" required type="number" min={1} max={365} value={trialDays} onChange={event => setTrialDays(Number(event.target.value))} /></Field>}
    {(grantLength || trialLength) && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">Resulting expiration {indefinite ? 'is indefinite' : preview ? `is ${dateTime(preview)}` : 'depends on the date selected'}.</p>}
    {action === 'SHORTEN_TRIAL' && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">Trial access ends at the selected time, including any scheduled trial time beyond it. Paid and complimentary access keep their dates.</p>}
    {action === 'END_TRIAL' && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">Current and scheduled trials end now. Any valid paid or complimentary access continues.</p>}
    {action === 'SUSPEND' && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">Suspension immediately blocks workspace automation and preserves billing history.</p>}
    {action === 'REVOKE_GRANT' && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">The selected grant ends immediately. Any valid trial or paid access continues.</p>}
    {action === 'RESTORE' && <p className="m-0 rounded-xl bg-raised px-4 py-3 text-sm">Automation resumes only if the workspace still has a valid entitlement.</p>}
    <Field label="Administrative reason" id="access-reason"><Textarea id="access-reason" required maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></Field>
    <div className="flex items-center gap-3"><Switch id="access-confirm" checked={confirm} onCheckedChange={setConfirm} /><Label htmlFor="access-confirm">I confirm this access change</Label></div>
    <ErrorNote message={error} />
    <Button type="submit" className="justify-self-start" disabled={!ready}>{busy && <Spinner className="size-4" />}{busy ? 'Saving' : 'Apply access change'}</Button>
  </form>;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid min-w-0 gap-1 rounded-xl border border-border bg-raised p-4"><dt className="text-sm font-semibold text-muted">{label}</dt><dd className="m-0 break-words font-bold">{children}</dd></div>;
}

function History({ title, children }: { title: string; children: ReactNode }) {
  return <details className="group rounded-xl border border-border bg-surface px-4 py-3">
    <summary className="cursor-pointer text-sm font-bold">{title}</summary>
    <ul className="m-0 mt-3 grid gap-2 pl-5 text-sm text-muted">{children}</ul>
  </details>;
}

function WorkspaceRecord({ id, refreshKey, onBack, onPayments, onSaved }: { id: string; refreshKey: number; onBack: () => void; onPayments: () => void; onSaved: () => void }) {
  const [data, setData] = useState<WorkspaceDetail | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setError('');
    billingApi.workspace(id, page).then(result => { if (live) setData(result); }).catch(cause => { if (live) setError(errorMessage(cause)); });
    return () => { live = false; };
  }, [id, page, refreshKey]);
  return <div className="grid gap-5">
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" onClick={onBack}><ArrowLeft className="size-4" aria-hidden="true" />Back to subscriptions</Button>
      <Button variant="secondary" size="sm" onClick={onPayments}><CreditCard className="size-4" aria-hidden="true" />View workspace payments</Button>
    </div>
    <ErrorNote message={error} />
    {data ? <>
      <Panel title={data.name} description={data.users.map(user => user.email).join(', ') || 'No workspace users'} action={<AccessBadge status={data.subscription.status} />}>
        <dl className="m-0 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Detail label="Registered">{dateTime(data.createdAt)}</Detail>
          <Detail label="Trial ends">{dateTime(data.subscription.trial?.endsAt)}</Detail>
          <Detail label="Paid access ends">{dateTime(data.subscription.paidEndsAt)}</Detail>
          <Detail label="Next paid period starts">{dateTime(data.subscription.scheduled?.startsAt)}</Detail>
        </dl>
        {(data.billingGrants.length > 0 || data.billingTrials.length > 0 || data.billingPeriods.length > 0) && <div className="grid gap-3">
          {data.billingGrants.length > 0 && <History title="Complimentary grant history">{data.billingGrants.map(grant => <li key={grant.id}>{dateTime(grant.startsAt)} to {grant.endsAt ? dateTime(grant.endsAt) : 'indefinite'}
            {grant.revokedAt && ` · Revoked ${dateTime(grant.revokedAt)}`} · {grant.reason}</li>)}</History>}
          {data.billingTrials.length > 0 && <History title="Trial history">{data.billingTrials.map(period => <li key={period.id}>{dateTime(period.startsAt)} to {dateTime(period.endsAt)}{period.cancelledAt && ` · Cancelled ${dateTime(period.cancelledAt)}`}</li>)}</History>}
          {data.billingPeriods.length > 0 && <History title="Paid subscription periods">{data.billingPeriods.map(period => <li key={period.startsAt}>{dateTime(period.startsAt)} to {dateTime(period.endsAt)}</li>)}</History>}
        </div>}
      </Panel>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel title="Manage access" description="Changes apply immediately and are recorded in the audit history."><AccessForm key={data.revision} workspace={data} onSaved={onSaved} /></Panel>
        <Panel title="Access audit history">
          {data.audit.length ? <ul className="m-0 grid list-none gap-3 p-0">{data.audit.map(entry => <li key={entry.id} className="grid gap-1 rounded-xl border border-border p-4 [overflow-wrap:anywhere]">
            <strong>{accessActions[entry.action as Action] ?? entry.action}</strong>
            <span className="text-sm text-muted">{dateTime(entry.createdAt)} · Administrator {entry.adminId}</span>
            <p className="m-0 text-sm">{entry.reason}</p>
            <span className="flex flex-wrap items-center gap-2 pt-1"><AccessBadge status={entry.previous.status} /><ChevronRight className="size-4 text-muted" aria-hidden="true" /><AccessBadge status={entry.resulting.status} /></span>
          </li>)}</ul> : <Empty>No access changes have been recorded.</Empty>}
          <Pager page={page} pageSize={data.pageSize} total={data.auditTotal} onChange={setPage} />
        </Panel>
      </div>
    </> : <PageLoading layout="cards" label="Loading workspace" />}
  </div>;
}

function Payments({ refreshKey, scopedWorkspace, onClearWorkspace, onOpen }: {
  refreshKey: number; scopedWorkspace: string; onClearWorkspace: () => void; onOpen: (id: string) => void
}) {
  const [data, setData] = useState<Page<AdminPayment> | null>(null);
  const [query, setQuery] = useState({ search: '', status: '', from: '', to: '', provider: '', environment: '', page: '1' });
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      setError('');
      const params = new URLSearchParams({ ...query, workspace: scopedWorkspace, from: dateBoundary(query.from), to: dateBoundary(query.to, true) });
      billingApi.payments(params).then(result => { if (live) setData(result); }).catch(cause => { if (live) setError(errorMessage(cause)); });
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [query, scopedWorkspace, refreshKey]);
  const field = (key: keyof typeof query, value: string) => setQuery(current => ({ ...current, page: '1', [key]: value }));
  return <Panel title="Payments" description="Search, filter and open any payment to verify it."
    action={scopedWorkspace ? <Button variant="secondary" size="sm" onClick={onClearWorkspace}>Show all workspaces</Button> : undefined}>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <Field label="Reference, customer or workspace" id="pay-search"><Input id="pay-search" type="search" value={query.search} onChange={event => field('search', event.target.value)} /></Field>
      <Field label="Status" id="pay-status"><FilterSelect id="pay-status" value={query.status} onChange={value => field('status', value)} allLabel="All payments" labels={paymentLabels} /></Field>
      <Field label="Provider code" id="pay-provider"><Input id="pay-provider" value={query.provider} onChange={event => field('provider', event.target.value)} placeholder="MTN_MOMO_RWA" /></Field>
      <Field label="Environment" id="pay-env"><FilterSelect id="pay-env" value={query.environment} onChange={value => field('environment', value)} allLabel="All environments" labels={{ PRODUCTION: 'Production', SANDBOX: 'Sandbox' }} /></Field>
      <Field label="From (Kigali)" id="pay-from"><Input id="pay-from" type="date" value={query.from} onChange={event => field('from', event.target.value)} /></Field>
      <Field label="Through (Kigali)" id="pay-to"><Input id="pay-to" type="date" value={query.to} onChange={event => field('to', event.target.value)} /></Field>
    </div>
    <ErrorNote message={error} />
    {data ? <>
      <div className="overflow-hidden rounded-xl border border-border"><Table className="min-w-[48rem]"><TableHeader><TableRow className="bg-raised hover:bg-raised"><TableHead>Reference</TableHead><TableHead>Workspace</TableHead><TableHead>Created</TableHead><TableHead>Amount</TableHead>
        <TableHead>Provider</TableHead><TableHead>Environment</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{data.rows.map(payment => <TableRow key={payment.id}>
          <TableCell><Button variant="link" size="sm" className="h-auto font-mono text-[13px] font-bold" onClick={() => onOpen(payment.id)}>{payment.id}</Button></TableCell>
          <TableCell>{payment.client.name}</TableCell><TableCell className="whitespace-nowrap">{dateTime(payment.createdAt)}</TableCell>
          <TableCell className="whitespace-nowrap font-semibold">{money(payment.amount, payment.currency)}</TableCell><TableCell>{payment.provider === manualPaymentProvider ? 'Manual payment' : payment.provider}</TableCell>
          <TableCell><Badge variant={payment.environment === 'SANDBOX' ? 'warning' : 'neutral'}>{payment.environment}</Badge></TableCell>
          <TableCell><PaymentBadge status={payment.status} /></TableCell>
        </TableRow>)}</TableBody></Table></div>
      {!data.rows.length && <Empty>No matching payments.</Empty>}
      <Pager {...data} onChange={page => field('page', String(page))} />
    </> : <PageLoading layout="table" label="Loading payments" />}
  </Panel>;
}

function PaymentRecord({ id, refreshKey, onBack }: { id: string; refreshKey: number; onBack: () => void }) {
  const [data, setData] = useState<PaymentDetail | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    billingApi.adminPayment(id).then(result => { if (live) setData(result); }).catch(cause => { if (live) setError(errorMessage(cause)); });
    return () => { live = false; };
  }, [id, refreshKey]);
  async function reconcile() {
    setError(''); setBusy(true);
    try { setData(await billingApi.reconcile(id)); }
    catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  return <div className="grid gap-5">
    <div><Button variant="secondary" size="sm" onClick={onBack}><ArrowLeft className="size-4" aria-hidden="true" />Back to payments</Button></div>
    <ErrorNote message={error} />
    {data ? <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title="Payment details" description={id} action={<PaymentBadge status={data.status} />}>
        <dl className="m-0 grid gap-3 sm:grid-cols-2">
          <Detail label="Workspace">{data.client.name}</Detail>
          <Detail label="Amount and term">{money(data.amount, data.currency)} · {data.durationDays} days</Detail>
          <Detail label="Provider">{data.provider === manualPaymentProvider ? 'Manual payment' : data.provider} · {data.environment}</Detail>
          <Detail label="Created">{dateTime(data.createdAt)}</Detail>
          <Detail label="Verified">{dateTime(data.verifiedAt)}</Detail>
          <Detail label="Provider or reconciliation code">{data.failureCode ?? 'None'}</Detail>
          <Detail label="Paid period">{data.period ? `${dateTime(data.period.startsAt)} to ${dateTime(data.period.endsAt)}` : 'None'}</Detail>
          <Detail label="Next automatic check">{dateTime(data.nextCheckAt)} · {data.checkAttempts} automatic checks</Detail>
        </dl>
        {unresolved(data) && <Button type="button" className="justify-self-start" disabled={busy} onClick={() => void reconcile()}>{busy && <Spinner className="size-4" />}{busy ? 'Verifying' : 'Verify with PawaPay'}</Button>}
      </Panel>
      <Panel title="Status history">
        <ul className="m-0 grid list-none gap-3 p-0">{data.events.map(event => <li key={event.id} className="grid gap-1 rounded-xl border border-border p-4">
          <PaymentBadge status={event.status} /><span className="text-sm text-muted">{dateTime(event.createdAt)} · {event.source}</span>{event.code && <small className="font-mono text-xs">{event.code}</small>}</li>)}</ul>
      </Panel>
    </div> : <PageLoading layout="detail" label="Loading payment details" />}
  </div>;
}

function PlanSettings({ plan, onSaved }: { plan: Plan; onSaved: () => void }) {
  const [data, setData] = useState(plan);
  const [features, setFeatures] = useState(plan.features.join('\n'));
  const [trialReminders, setTrialReminders] = useState(plan.trialReminderDays.join(', '));
  const [paidReminders, setPaidReminders] = useState(plan.paidReminderDays.join(', '));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const parseDays = (value: string) => value.split(',').map(part => part.trim()).filter(Boolean).map(Number);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError('');
    try {
      await billingApi.updatePlan({ ...data, reason, features: features.split('\n').map(line => line.trim()).filter(Boolean),
        trialReminderDays: parseDays(trialReminders), paidReminderDays: parseDays(paidReminders) });
      setReason(''); onSaved();
    } catch (cause) { setError(errorMessage(cause)); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="grid items-start gap-5 xl:grid-cols-2">
    <Panel title={`${plan.name} plan`} description="New trials and payments use the saved terms. Existing trial dates, paid terms and payment amounts stay fixed."
      action={<Badge variant={data.available ? 'success' : 'neutral'}>{data.available ? 'Available' : 'Unavailable'}</Badge>}>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={`Price (${plan.currency})`} id="plan-price"><Input id="plan-price" type="number" min={1} max={100000000} required value={data.amount} onChange={event => setData({ ...data, amount: Number(event.target.value) })} /></Field>
        <Field label="Billing days" id="plan-duration"><Input id="plan-duration" type="number" min={1} max={365} required value={data.durationDays} onChange={event => setData({ ...data, durationDays: Number(event.target.value) })} /></Field>
        <Field label="Trial days" id="plan-trial"><Input id="plan-trial" type="number" min={0} max={365} required value={data.trialDays} onChange={event => setData({ ...data, trialDays: Number(event.target.value) })} /></Field>
      </div>
      <div className="flex items-center gap-3 rounded-xl border border-border bg-raised px-4 py-3"><Switch id="plan-available" checked={data.available} onCheckedChange={available => setData({ ...data, available })} /><Label htmlFor="plan-available">Available for purchase</Label></div>
      <Field label="Plan description" id="plan-description"><Textarea id="plan-description" maxLength={1000} value={data.description} onChange={event => setData({ ...data, description: event.target.value })} /></Field>
      <Field label="Included features (one per line)" id="plan-features"><Textarea id="plan-features" rows={5} value={features} onChange={event => setFeatures(event.target.value)} /></Field>
    </Panel>
    <Panel title="Reminders and change record" description="Offsets are days before access ends.">
      <Field label="Trial reminder offsets (days, comma-separated)" id="plan-trial-reminders"><Input id="plan-trial-reminders" value={trialReminders} onChange={event => setTrialReminders(event.target.value)} /></Field>
      <Field label="Paid reminder offsets (days, comma-separated)" id="plan-paid-reminders"><Input id="plan-paid-reminders" value={paidReminders} onChange={event => setPaidReminders(event.target.value)} /></Field>
      <Field label="Reason for this change" id="plan-reason"><Textarea id="plan-reason" required maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></Field>
      <ErrorNote message={error} />
      <Button type="submit" className="justify-self-start" disabled={busy}>{busy && <Spinner className="size-4" />}{busy ? 'Saving' : 'Save plan settings'}</Button>
    </Panel>
  </form>;
}

export function AdminBilling({ refreshKey, onAccessRefresh }: { refreshKey: number; onAccessRefresh: () => void }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [workspace, setWorkspace] = useState('');
  const [payment, setPayment] = useState('');
  const [scopedWorkspace, setScopedWorkspace] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const version = refreshKey + revision;
  const refresh = () => {
    setRevision(current => current + 1);
    onAccessRefresh();
  };
  useEffect(() => {
    let live = true;
    setError('');
    billingApi.overview().then(result => { if (live) setOverview(result); }).catch(cause => { if (live) setError(errorMessage(cause)); });
    return () => { live = false; };
  }, [version]);
  return <>
    <div className="page-heading"><div><h1>Billing management<span className="heading-dot">.</span></h1><p>Review revenue, manage subscriptions and verify payments.</p></div></div>
    <Tabs value={tab} onValueChange={value => setTab(value as Tab)} className="mb-5 max-w-full">
      <TabsList aria-label="Billing management">{tabs.map(({ id, label, icon: Icon }) =>
        <TabsTrigger key={id} value={id}><Icon className="size-4" aria-hidden="true" />{label}</TabsTrigger>)}</TabsList>
    </Tabs>
    <ErrorNote message={error} />
    {tab === 'overview' && (overview ? <Overview data={overview} /> : <PageLoading layout="overview" label="Loading billing overview" />)}
    {tab === 'workspaces' && (workspace ? <WorkspaceRecord key={workspace} id={workspace} refreshKey={version} onBack={() => setWorkspace('')}
      onPayments={() => { setScopedWorkspace(workspace); setPayment(''); setTab('payments'); }} onSaved={refresh} /> : <Workspaces refreshKey={version} onOpen={setWorkspace} />)}
    {tab === 'payments' && (payment ? <PaymentRecord key={payment} id={payment} refreshKey={version} onBack={() => setPayment('')} />
      : <Payments refreshKey={version} scopedWorkspace={scopedWorkspace} onClearWorkspace={() => setScopedWorkspace('')} onOpen={setPayment} />)}
    {tab === 'plan' && (overview ? <PlanSettings key={overview.plan.updatedAt} plan={overview.plan} onSaved={refresh} /> : <PageLoading layout="form" label="Loading plan settings" />)}
  </>;
}
