import { useEffect, useState, type FormEvent } from 'react';
import { accessLabels, BillingPager, dateTime, errorMessage, money, paymentLabels, unresolved } from './Billing';
import { billingApi, type AdminOverview, type AdminPayment, type Page, type PaymentDetail, type Plan, type Workspace, type WorkspaceDetail } from './billing-api';

type Tab = 'overview' | 'workspaces' | 'payments' | 'plan';
const tabs: Record<Tab, string> = { overview: 'Overview', workspaces: 'Subscriptions', payments: 'Payments', plan: 'Plan settings' };
const options = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>);
const dateBoundary = (value: string, inclusiveEnd = false) => {
  if (!value) return '';
  const midnight = Date.parse(`${value}T00:00:00+02:00`);
  return new Date(midnight + (inclusiveEnd ? 86400000 : 0)).toISOString();
};

function Overview({ data }: { data: AdminOverview }) {
  const counts = [
    ['Registered customers', data.registeredCustomers], ['Workspaces', data.workspaces],
    ...Object.entries(accessLabels).map(([key, label]) => [label, data.statuses[key as keyof typeof data.statuses] ?? 0]),
    ...Object.entries(paymentLabels).map(([key, label]) => [`${label} payments`, data.payments[key as keyof typeof data.payments] ?? 0])
  ];
  const amounts = (rows: { amount: number | string; currency: string }[]) => rows.length
    ? rows.map(row => money(row.amount, row.currency)).join(' · ') : money(0, data.plan.currency);
  return <>
    <section className="panel billing-panel"><h2>Production revenue</h2><dl className="billing-metrics">
      <div><dt>Collected revenue</dt><dd>{amounts(data.collected)}</dd></div>
      <div><dt>Collected this month</dt><dd>{amounts(data.collectedThisMonth)}</dd></div>
      <div><dt>Estimated monthly recurring revenue</dt><dd>{amounts(data.estimatedMonthlyRevenue.map(item => ({ ...item, amount: item.estimate })))}</dd></div>
    </dl><small>Estimated recurring revenue uses active paid periods, normalized to 30 days.</small></section>
    <section className="panel billing-panel"><h2>Customers and subscriptions</h2><dl className="billing-metrics">
      {counts.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl></section>
  </>;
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
  return <section className="panel billing-panel"><h2>Customer subscriptions</h2>
    <div className="billing-filters">
      <label>Search customers or workspaces<input type="search" value={query.search} onChange={event => setQuery({ ...query, page: '1', search: event.target.value })} /></label>
      <label>Access status<select value={query.status} onChange={event => setQuery({ ...query, page: '1', status: event.target.value })}>
        <option value="">All subscriptions</option>{options(accessLabels)}</select></label>
      <label>Payment status<select value={query.paymentStatus} onChange={event => setQuery({ ...query, page: '1', paymentStatus: event.target.value })}>
        <option value="">All payments</option>{options(paymentLabels)}</select></label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {data ? <>
      <div className="billing-table"><table><thead><tr><th>Workspace</th><th>Customer</th><th>Registered</th><th>Plan</th><th>Access</th>
        <th>Trial ends</th><th>Paid access ends</th><th>Complimentary access</th><th>Latest verified payment</th><th>Payments</th><th>Administrative status</th></tr></thead>
        <tbody>{data.rows.map(row => <tr key={row.id}>
          <td><button className="subtle-button" onClick={() => onOpen(row.id)}>{row.name}</button></td><td>{row.customer?.email || 'None'}</td>
          <td>{dateTime(row.customer?.createdAt ?? row.createdAt)}</td><td>{row.subscription.paid?.payment?.planName ?? row.subscription.scheduled?.payment?.planName ?? 'Kurikira'}</td>
          <td>{accessLabels[row.subscription.status]}</td><td>{dateTime(row.subscription.trial?.endsAt)}</td><td>{dateTime(row.subscription.paidEndsAt)}</td>
          <td>{row.subscription.manual ? row.subscription.manual.endsAt ? dateTime(row.subscription.manual.endsAt) : 'Indefinite' : 'None'}</td>
          <td>{dateTime(row.latestPayment?.verifiedAt)}</td><td>{row.totalPayments}</td><td>{row.subscription.suspended ? 'Suspended' : 'Clear'}</td>
        </tr>)}</tbody></table></div>
      {data.rows.length === 0 && <p>No matching workspaces.</p>}
      <BillingPager {...data} onChange={page => setQuery({ ...query, page: String(page) })} />
    </> : <p role="status">Loading subscriptions…</p>}
  </section>;
}

const accessActions = {
  GRANT: 'Grant complimentary access', EXTEND_GRANT: 'Extend a complimentary grant', REVOKE_GRANT: 'Revoke a complimentary grant',
  EXTEND_TRIAL: 'Extend current trial', ADDITIONAL_TRIAL: 'Grant an additional trial', SUSPEND: 'Suspend workspace access', RESTORE: 'Restore workspace eligibility'
};
type Action = keyof typeof accessActions;
const validDate = (value: number) => Number.isFinite(value) ? new Date(value).toISOString() : null;

function AccessForm({ workspace, onSaved }: { workspace: WorkspaceDetail; onSaved: () => void }) {
  const [action, setAction] = useState<Action>('GRANT');
  const [duration, setDuration] = useState('14');
  const [trialDays, setTrialDays] = useState(14);
  const [custom, setCustom] = useState('');
  const [grantId, setGrantId] = useState('');
  const [reason, setReason] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const grants = workspace.billingGrants.filter(item => !item.revokedAt && (!item.endsAt || Date.parse(item.endsAt) > Date.now()));
  const grant = grants.find(item => item.id === grantId);
  const grantLength = ['GRANT', 'EXTEND_GRANT'].includes(action);
  const trialLength = ['EXTEND_TRIAL', 'ADDITIONAL_TRIAL'].includes(action);
  const wantsGrant = ['EXTEND_GRANT', 'REVOKE_GRANT'].includes(action);
  const baseline = action === 'EXTEND_GRANT' && grant?.endsAt ? Date.parse(grant.endsAt)
    : trialLength && workspace.subscription.trial ? Math.max(Date.now(), Date.parse(workspace.subscription.trial.endsAt)) : Date.now();
  const endsAt = grantLength && duration === 'custom' && custom ? validDate(Date.parse(`${custom}:00+02:00`)) : null;
  const indefinite = grantLength && duration === 'indefinite';
  const days = trialLength ? trialDays : Number(duration);
  const preview = endsAt ?? (indefinite ? null : validDate(baseline + days * 86400000));

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!confirm || busy) return;
    setBusy(true); setError('');
    try {
      await billingApi.changeAccess(workspace.id, { action, days, endsAt, indefinite, grantId, reason,
        confirmed: true, expectedState: workspace.revision });
      setReason(''); setConfirm(false); onSaved();
    } catch (cause) { setError(errorMessage(cause)); setConfirm(false); }
    finally { setBusy(false); }
  }

  return <form className="billing-form" onSubmit={submit} onChange={() => setConfirm(false)}>
    <label>Action<select value={action} onChange={event => { setAction(event.target.value as Action); setGrantId(''); setError(''); }}>
      {options(Object.fromEntries(Object.entries(accessActions).filter(([value]) =>
        value !== (workspace.subscription.suspended ? 'SUSPEND' : 'RESTORE'))))}</select></label>
    {wantsGrant && <label>Complimentary grant<select value={grantId} required onChange={event => setGrantId(event.target.value)}>
      <option value="">Choose a grant</option>{grants.filter(item => action !== 'EXTEND_GRANT' || item.endsAt).map(item =>
        <option value={item.id} key={item.id}>{item.endsAt ? dateTime(item.endsAt) : 'Indefinite access'} · {item.reason}</option>)}</select></label>}
    {grantLength && <label>Duration<select value={duration} onChange={event => setDuration(event.target.value)}>
      {[7, 14, 30, 90].map(days => <option key={days} value={days}>{days} days</option>)}
      <option value="custom">Custom expiration</option><option value="indefinite">Indefinite</option></select></label>}
    {grantLength && duration === 'custom' && <label>Expiration in Kigali time<input type="datetime-local" required value={custom} onChange={event => setCustom(event.target.value)} /></label>}
    {trialLength && <label>Additional trial days<input required type="number" min={1} max={365} value={trialDays} onChange={event => setTrialDays(Number(event.target.value))} /></label>}
    {(grantLength || trialLength) && <p>Resulting expiration {indefinite ? 'is indefinite' : preview ? `is ${dateTime(preview)}` : 'depends on the date selected'}.</p>}
    {action === 'SUSPEND' && <p>Suspension immediately blocks workspace automation and preserves billing history.</p>}
    {action === 'REVOKE_GRANT' && <p>The selected grant ends immediately. Any valid trial or paid access continues.</p>}
    {action === 'RESTORE' && <p>Automation resumes only if the workspace still has a valid entitlement.</p>}
    <label>Administrative reason<textarea required maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></label>
    <label className="billing-checkbox" onChange={event => event.stopPropagation()}><input type="checkbox" required checked={confirm} onChange={event => setConfirm(event.target.checked)} /> I confirm this access change</label>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button type="submit" className="primary-button" disabled={!confirm || busy}>{busy ? 'Saving…' : 'Apply access change'}</button>
  </form>;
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
  return <section className="panel billing-panel">
    <div className="billing-actions"><button className="subtle-button" onClick={onBack}>Back to subscriptions</button>
      <button className="subtle-button" onClick={onPayments}>View workspace payments</button></div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {data ? <>
      <h2>{data.name}</h2>
      <p className="billing-badge">{accessLabels[data.subscription.status]}</p>
      <p>{data.users.map(user => user.email).join(', ') || 'No workspace users'}</p>
      <dl className="billing-details">
        <dt>Registered</dt><dd>{dateTime(data.createdAt)}</dd>
        <dt>Trial ends</dt><dd>{dateTime(data.subscription.trial?.endsAt)}</dd>
        <dt>Paid access ends</dt><dd>{dateTime(data.subscription.paidEndsAt)}</dd>
        <dt>Next paid period starts</dt><dd>{dateTime(data.subscription.scheduled?.startsAt)}</dd>
      </dl>
      {data.billingGrants.length > 0 && <details><summary>Complimentary grant history</summary><ul>
        {data.billingGrants.map(grant => <li key={grant.id}>{dateTime(grant.startsAt)} to {grant.endsAt ? dateTime(grant.endsAt) : 'indefinite'}
          {grant.revokedAt && ` · Revoked ${dateTime(grant.revokedAt)}`} · {grant.reason}</li>)}
      </ul></details>}
      {data.billingTrials.length > 0 && <details><summary>Trial history</summary><ul>{data.billingTrials.map(period =>
        <li key={period.startsAt}>{dateTime(period.startsAt)} to {dateTime(period.endsAt)}</li>)}</ul></details>}
      {data.billingPeriods.length > 0 && <details><summary>Paid subscription periods</summary><ul>{data.billingPeriods.map(period =>
        <li key={period.startsAt}>{dateTime(period.startsAt)} to {dateTime(period.endsAt)}</li>)}</ul></details>}
      <h3>Manage access</h3><AccessForm key={data.revision} workspace={data} onSaved={onSaved} />
      <h3>Access audit history</h3>
      {data.audit.length ? <ul className="billing-events">{data.audit.map(entry => <li key={entry.id}>
        <strong>{accessActions[entry.action as Action] ?? entry.action}</strong><span>{dateTime(entry.createdAt)} · Administrator {entry.adminId}</span>
        <p>{entry.reason}</p><small>{accessLabels[entry.previous.status]} → {accessLabels[entry.resulting.status]}</small></li>)}</ul>
        : <p>No access changes have been recorded.</p>}
      <BillingPager page={page} pageSize={data.pageSize} total={data.auditTotal} onChange={setPage} />
    </> : <p role="status">Loading workspace…</p>}
  </section>;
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
  return <section className="panel billing-panel"><h2>Payments</h2>
    {scopedWorkspace && <button className="subtle-button" onClick={onClearWorkspace}>Show all workspaces</button>}
    <div className="billing-filters">
      <label>Reference, customer or workspace<input type="search" value={query.search} onChange={event => field('search', event.target.value)} /></label>
      <label>Status<select value={query.status} onChange={event => field('status', event.target.value)}><option value="">All payments</option>{options(paymentLabels)}</select></label>
      <label>Provider code<input value={query.provider} onChange={event => field('provider', event.target.value)} placeholder="MTN_MOMO_RWA" /></label>
      <label>Environment<select value={query.environment} onChange={event => field('environment', event.target.value)}><option value="">All environments</option><option value="PRODUCTION">Production</option><option value="SANDBOX">Sandbox</option></select></label>
      <label>From (Kigali)<input type="date" value={query.from} onChange={event => field('from', event.target.value)} /></label>
      <label>Through (Kigali)<input type="date" value={query.to} onChange={event => field('to', event.target.value)} /></label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {data ? <><div className="billing-table"><table><thead><tr><th>Reference</th><th>Workspace</th><th>Created</th><th>Amount</th>
      <th>Provider</th><th>Environment</th><th>Status</th></tr></thead><tbody>{data.rows.map(payment => <tr key={payment.id}>
        <td><button className="subtle-button billing-reference" onClick={() => onOpen(payment.id)}>{payment.id}</button></td><td>{payment.client.name}</td>
        <td>{dateTime(payment.createdAt)}</td><td>{money(payment.amount, payment.currency)}</td><td>{payment.provider}</td>
        <td>{payment.environment}</td><td>{paymentLabels[payment.status]}</td>
      </tr>)}</tbody></table></div>{!data.rows.length && <p>No matching payments.</p>}
      <BillingPager {...data} onChange={page => field('page', String(page))} /></> : <p role="status">Loading payments…</p>}
  </section>;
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
  return <section className="panel billing-panel"><button className="subtle-button" onClick={onBack}>Back to payments</button>
    <h2>Payment details</h2><p className="billing-reference">{id}</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    {data ? <><dl className="billing-details">
      <dt>Workspace</dt><dd>{data.client.name}</dd><dt>Status</dt><dd>{paymentLabels[data.status]}</dd>
      <dt>Amount and term</dt><dd>{money(data.amount, data.currency)} · {data.durationDays} days</dd>
      <dt>Provider</dt><dd>{data.provider} · {data.environment}</dd>
      <dt>Created</dt><dd>{dateTime(data.createdAt)}</dd><dt>Verified</dt><dd>{dateTime(data.verifiedAt)}</dd>
      <dt>Provider or reconciliation code</dt><dd>{data.failureCode ?? 'None'}</dd>
      <dt>Paid period</dt><dd>{data.period ? `${dateTime(data.period.startsAt)} to ${dateTime(data.period.endsAt)}` : 'None'}</dd>
      <dt>Next automatic check</dt><dd>{dateTime(data.nextCheckAt)} · {data.checkAttempts} automatic checks</dd>
    </dl>
    {unresolved(data) && <button className="primary-button" type="button" disabled={busy} onClick={() => void reconcile()}>{busy ? 'Verifying…' : 'Verify with PawaPay'}</button>}
    <h3>Status history</h3><ul className="billing-events">{data.events.map(event => <li key={event.id}>
      <strong>{paymentLabels[event.status]}</strong><span>{dateTime(event.createdAt)} · {event.source}</span>{event.code && <small>{event.code}</small>}</li>)}</ul>
    </> : <p role="status">Loading payment details…</p>}
  </section>;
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
  return <section className="panel billing-panel"><h2>{plan.name} plan</h2><p>New trials and payments use the saved terms. Existing trial dates, paid terms and payment amounts stay fixed.</p>
    <form className="billing-form" onSubmit={submit}>
      <label>Price ({plan.currency})<input type="number" min={1} max={100000000} required value={data.amount} onChange={event => setData({ ...data, amount: Number(event.target.value) })} /></label>
      <label>Billing duration (days)<input type="number" min={1} max={365} required value={data.durationDays} onChange={event => setData({ ...data, durationDays: Number(event.target.value) })} /></label>
      <label>Trial duration (days)<input type="number" min={0} max={365} required value={data.trialDays} onChange={event => setData({ ...data, trialDays: Number(event.target.value) })} /></label>
      <label className="billing-checkbox"><input type="checkbox" checked={data.available} onChange={event => setData({ ...data, available: event.target.checked })} /> Available for purchase</label>
      <label>Plan description<textarea maxLength={1000} value={data.description} onChange={event => setData({ ...data, description: event.target.value })} /></label>
      <label>Included features (one per line)<textarea rows={5} value={features} onChange={event => setFeatures(event.target.value)} /></label>
      <label>Trial reminder offsets (days, comma-separated)<input value={trialReminders} onChange={event => setTrialReminders(event.target.value)} /></label>
      <label>Paid reminder offsets (days, comma-separated)<input value={paidReminders} onChange={event => setPaidReminders(event.target.value)} /></label>
      <label>Reason for this change<textarea required maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary-button" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save plan settings'}</button>
    </form>
  </section>;
}

export function AdminBilling({ refreshKey }: { refreshKey: number }) {
  const [tab, setTab] = useState<Tab>('overview');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [workspace, setWorkspace] = useState('');
  const [payment, setPayment] = useState('');
  const [scopedWorkspace, setScopedWorkspace] = useState('');
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const version = refreshKey + revision;
  const refresh = () => setRevision(current => current + 1);
  useEffect(() => {
    let live = true;
    setError('');
    billingApi.overview().then(result => { if (live) setOverview(result); }).catch(cause => { if (live) setError(errorMessage(cause)); });
    return () => { live = false; };
  }, [version]);
  return <>
    <div className="page-heading"><div><h1>Billing management<span className="heading-dot">.</span></h1><p>Review revenue, manage subscriptions and verify payments.</p></div></div>
    <nav className="filter-tabs billing-tabs" aria-label="Billing management">{Object.entries(tabs).map(([id, label]) =>
      <button key={id} className={tab === id ? 'selected' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id as Tab)}>{label}</button>)}</nav>
    {error && <p className="form-error" role="alert">{error}</p>}
    {tab === 'overview' && (overview ? <Overview data={overview} /> : <p role="status">Loading billing overview…</p>)}
    {tab === 'workspaces' && (workspace ? <WorkspaceRecord key={workspace} id={workspace} refreshKey={version} onBack={() => setWorkspace('')}
      onPayments={() => { setScopedWorkspace(workspace); setPayment(''); setTab('payments'); }} onSaved={refresh} /> : <Workspaces refreshKey={version} onOpen={setWorkspace} />)}
    {tab === 'payments' && (payment ? <PaymentRecord key={payment} id={payment} refreshKey={version} onBack={() => setPayment('')} />
      : <Payments refreshKey={version} scopedWorkspace={scopedWorkspace} onClearWorkspace={() => setScopedWorkspace('')} onOpen={setPayment} />)}
    {tab === 'plan' && (overview ? <PlanSettings key={overview.plan.updatedAt} plan={overview.plan} onSaved={refresh} /> : <p role="status">Loading plan settings…</p>)}
  </>;
}
