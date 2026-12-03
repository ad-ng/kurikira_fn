import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { CreditCard } from 'lucide-react';
import { ApiError } from './api';
import { billingApi, type AccessStatus, type BillingSummary, type Dashboard, type Environment, type Payment, type PaymentStatus, type Provider } from './billing-api';
import './billing.css';

export const accessLabels: Record<AccessStatus, string> = {
  TRIAL: 'Free trial', PAID: 'Active subscription', GRANTED: 'Complimentary access',
  EXPIRED_TRIAL: 'Trial expired', EXPIRED_SUBSCRIPTION: 'Subscription expired', SUSPENDED: 'Suspended', NONE: 'Subscription required'
};
export const paymentLabels: Record<PaymentStatus, string> = {
  PENDING: 'Awaiting confirmation', COMPLETED: 'Confirmed', FAILED: 'Failed', UNCERTAIN: 'Needs verification'
};
export const money = (amount: number | string, currency: string) =>
  new Intl.NumberFormat('en-RW', { maximumFractionDigits: 2 }).format(Number(amount)) + ' ' + currency;
export const dateTime = (value?: string | null) => value ? new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Africa/Kigali'
}).format(new Date(value)) : '—';
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Billing is temporarily unavailable.';
export const unresolved = (payment?: Payment | null) => payment?.status === 'PENDING' || payment?.status === 'UNCERTAIN';

export function BillingBanner({ data, onOpen }: { data: BillingSummary | null; onOpen: () => void }) {
  if (!data) return null;
  const { subscription, plan, enforcementEnabled } = data;
  if (subscription.status === 'TRIAL') return <aside className="billing-banner">
    <CreditCard size={20} /><p>Your free trial ends in <strong>{subscription.trialDaysRemaining} {subscription.trialDaysRemaining === 1 ? 'day' : 'days'}</strong>.
      {plan.available && <> Continue with Kurikira for <strong>{money(plan.amount, plan.currency)}</strong> every {plan.durationDays} days.</>}</p>
    <button type="button" className="subtle-button" onClick={onOpen}>View billing</button>
  </aside>;
  if ((!enforcementEnabled && !subscription.suspended) || subscription.allowed) return null;
  return <aside className="billing-banner billing-banner-restricted"><CreditCard size={20} /><div>
    <strong>{accessLabels[subscription.status]}</strong>
    <p>Automation is paused. Your campaigns, leads and analytics are preserved. {subscription.suspended
      ? 'Contact support to request a review of the suspension.' : 'Pay for a subscription to restore automation.'}</p>
  </div><button type="button" className="primary-button" onClick={onOpen}>{subscription.suspended ? 'View billing' : 'Subscribe'}</button></aside>;
}

export function BillingPager({ page, pageSize, total, onChange }: { page: number; pageSize: number; total: number; onChange: (page: number) => void }) {
  if (total <= pageSize && page <= 1) return null;
  return <div className="billing-pager"><button type="button" className="subtle-button" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
    <span>Page {page} of {Math.max(1, Math.ceil(total / pageSize))}</span>
    <button type="button" className="subtle-button" disabled={page * pageSize >= total} onClick={() => onChange(page + 1)}>Next</button></div>;
}

export function Billing({ userId, refreshKey, onUpdated }: { userId: string; refreshKey: number; onUpdated: (data: BillingSummary) => void }) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [providerInfo, setProviderInfo] = useState<{ environment: Environment; providers: Provider[] } | null>(null);
  const [providerError, setProviderError] = useState('');
  const [selected, setSelected] = useState('');
  const [phone, setPhone] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const [transaction, setTransaction] = useState<Payment | null>(null);
  const [pollEnded, setPollEnded] = useState(false);
  const [pollKey, setPollKey] = useState(0);
  const storageKey = `kurikira:billing-attempt:${userId}`;

  const refresh = useCallback(async () => {
    const next = await billingApi.dashboard(page);
    setData(next);
    onUpdated(next);
    setTransaction(current => current ?? next.openPayment ?? null);
  }, [page, onUpdated]);

  useEffect(() => {
    let active = true;
    billingApi.dashboard(page).then(next => {
      if (!active) return;
      setData(next); onUpdated(next);
      setTransaction(current => current ?? next.openPayment ?? null);
    }).catch(cause => { if (active) setError(errorMessage(cause)); });
    return () => { active = false; };
  }, [page, refreshKey, onUpdated]);

  const loadProviders = useCallback(() => {
    setProviderError('');
    billingApi.providers().then(setProviderInfo).catch(cause => setProviderError(errorMessage(cause)));
  }, []);
  const available = data?.plan.available;
  useEffect(() => { if (available) loadProviders(); }, [available, refreshKey, loadProviders]);

  const transactionId = transaction?.id;
  const isOpen = unresolved(transaction);
  const hasOtherOpen = unresolved(data?.openPayment) && data?.openPayment?.id !== transactionId;
  useEffect(() => {
    if (!transactionId || !isOpen) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let checks = 0;
    setPollEnded(false);
    const check = async () => {
      checks++;
      try {
        const current = await billingApi.payment(transactionId, controller.signal);
        if (controller.signal.aborted) return;
        setTransaction(current);
        if (!unresolved(current)) {
          try { localStorage.removeItem(storageKey); } catch { /* Browser storage is optional. */ }
          void refresh().catch(cause => setError(errorMessage(cause)));
          return;
        }
      } catch (cause) {
        if (controller.signal.aborted) return;
        if (cause instanceof ApiError && cause.status === 401) { setPollEnded(true); return; }
      }
      if (checks < 15) timer = setTimeout(() => void check(), 5000);
      else setPollEnded(true);
    };
    timer = setTimeout(() => void check(), pollKey ? 0 : 3000);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [transactionId, isOpen, pollKey, refresh, storageKey]);

  async function initiate() {
    if (sending.current || !data || !selected || !confirm) return;
    sending.current = true;
    setBusy(true); setError('');
    try {
      const key = localStorage.getItem(storageKey) ?? crypto.randomUUID();
      localStorage.setItem(storageKey, key);
      const current = await billingApi.initiate({ provider: selected, phone, expectedAmount: data.plan.amount,
        expectedDurationDays: data.plan.durationDays, idempotencyKey: key });
      localStorage.removeItem(storageKey);
      setTransaction(current); setPhone(''); setConfirm(false); setPollEnded(false);
      await refresh();
    } catch (cause) {
      setError(errorMessage(cause));
      if (cause instanceof ApiError && (cause.status === 400 || cause.status === 409)) localStorage.removeItem(storageKey);
      await refresh().catch(() => {});
    } finally { sending.current = false; setBusy(false); }
  }

  const confirmDetails = (event: FormEvent) => { event.preventDefault(); setConfirm(true); };
  if (!data) return <section className="panel billing-panel"><h1>Billing</h1><p role={error ? 'alert' : 'status'}>{error || 'Loading billing…'}</p></section>;
  const { plan, subscription } = data;
  const provider = providerInfo?.providers.find(item => item.id === (transaction?.provider || selected));
  return <>
    <div className="page-heading"><div><h1>Billing<span className="heading-dot">.</span></h1><p>Manage your workspace subscription and Mobile Money payments.</p></div></div>
    <BillingBanner data={data} onOpen={() => document.getElementById('mobile-money-payment')?.scrollIntoView({ behavior: 'smooth' })} />
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="billing-grid">
      <section className="panel billing-panel">
        <h2>{subscription.paid?.payment?.planName ?? plan.name}</h2>
        <p className="billing-badge">{accessLabels[subscription.status]}</p>
        <p className="billing-price">{money(plan.amount, plan.currency)} <small>every {plan.durationDays} days</small></p>
        <p>{plan.description}</p>
        <dl className="billing-details">
          {subscription.trial && <><dt>Trial started</dt><dd>{dateTime(subscription.trial.startsAt)}</dd>
            <dt>Trial ends</dt><dd>{dateTime(subscription.trial.endsAt)} · {subscription.trialDaysRemaining} days left</dd></>}
          {subscription.paid && <><dt>Paid period started</dt><dd>{dateTime(subscription.paid.startsAt)}</dd>
            <dt>Paid access ends</dt><dd>{dateTime(subscription.paidEndsAt)} · {subscription.paidDaysRemaining} days left</dd></>}
          {subscription.scheduled && <><dt>Next paid period starts</dt><dd>{dateTime(subscription.scheduled.startsAt)}</dd></>}
          {subscription.manual && <><dt>Complimentary access ends</dt><dd>{subscription.manual.endsAt ? dateTime(subscription.manual.endsAt) : 'Indefinite'}</dd></>}
          <dt>Renewal</dt><dd>{subscription.paidEndsAt ? `Renew before ${dateTime(subscription.paidEndsAt)}` : 'Renew when you’re ready'} · Manual payment</dd>
        </dl>
        <ul className="billing-features">{plan.features.map((feature, i) => <li key={i}>{feature}</li>)}</ul>
      </section>
      <section className="panel billing-panel" id="mobile-money-payment">
        <h2>Mobile Money payment</h2>
        {providerInfo?.environment === 'SANDBOX' && <p className="billing-badge">Sandbox payment testing</p>}
        {transaction && <div className="billing-payment-state" role="status">
          <strong>{paymentLabels[transaction.status]} · {money(transaction.amount, transaction.currency)}</strong>
          <p>{transaction.status === 'PENDING' ? 'Approve the payment on your phone and wait for confirmation.'
            : transaction.status === 'UNCERTAIN' ? 'We’re verifying this payment. Keep your payment reference for support.'
            : transaction.status === 'FAILED' ? 'The provider reported that the payment failed. You can try again.'
            : transaction.environment === 'SANDBOX' ? 'The sandbox transaction was verified.'
            : 'Your payment was verified. Review your subscription dates in Billing.'}</p>
          <small className="billing-reference">{transaction.id}</small>
          {isOpen && provider?.pinInstructions.map(instruction => <p key={instruction}>{instruction}</p>)}
          {isOpen && pollEnded && <button type="button" className="subtle-button" onClick={() => setPollKey(key => key + 1)}>Check payment status</button>}
        </div>}
        {hasOtherOpen ? <button type="button" className="subtle-button" onClick={() => setTransaction(data.openPayment)}>View the payment awaiting verification</button> : isOpen ? null : !plan.available ? <p>Subscriptions are currently unavailable.</p>
          : providerError ? <><p className="form-error" role="alert">{providerError}</p><button className="subtle-button" onClick={loadProviders}>Reload providers</button></>
          : !providerInfo ? <p role="status">Loading payment providers…</p>
          : !providerInfo.providers.length ? <p>No Mobile Money provider is available for this offer.</p>
          : confirm ? <div className="billing-confirm">
            <p>Pay <strong>{money(plan.amount, plan.currency)}</strong> for {plan.durationDays} days of {plan.name} using {providerInfo.providers.find(item => item.id === selected)?.name}.</p>
            <p>Payment request for the number ending in {phone.replace(/\D/g, '').slice(-4)}. Approve it on your phone.</p>
            {subscription.suspended && <p>Only an administrator can lift the workspace suspension.</p>}
            <div className="billing-actions"><button className="primary-button" disabled={busy} onClick={() => void initiate()}>{busy ? 'Submitting…' : 'Confirm payment'}</button>
              <button className="subtle-button" disabled={busy} onClick={() => setConfirm(false)}>Edit payment details</button></div>
          </div> : <form className="billing-form" onSubmit={confirmDetails}>
            <label>Mobile Money provider<select required value={selected} onChange={event => setSelected(event.target.value)}>
              <option value="">Choose a provider</option>{providerInfo.providers.map(item => <option key={item.id} value={item.id}>{item.name}{item.status === 'DELAYED' ? ' (delayed)' : ''}</option>)}
            </select></label>
            <label>Mobile Money number<input type="tel" inputMode="tel" autoComplete="tel" required maxLength={30} value={phone} onChange={event => setPhone(event.target.value)} /></label>
            <button className="primary-button" type="submit">{subscription.paid ? 'Renew subscription' : 'Continue to payment'}</button>
          </form>}
      </section>
    </div>
    <section className="panel billing-panel">
      <h2>Payment history</h2>
      {data.payments.length ? <div className="billing-table"><table><thead><tr><th scope="col">Date</th><th scope="col">Amount</th>
        <th scope="col">Provider</th><th scope="col">Status</th><th scope="col">Reference</th></tr></thead><tbody>
        {data.payments.map(payment => <tr key={payment.id}><td>{dateTime(payment.createdAt)}</td><td>{money(payment.amount, payment.currency)}</td>
          <td>{providerInfo?.providers.find(item => item.id === payment.provider)?.name ?? payment.provider}</td>
          <td>{paymentLabels[payment.status]}{payment.environment === 'SANDBOX' ? ' · Sandbox' : ''}</td>
          <td><button className="subtle-button billing-reference" onClick={() => { setTransaction(payment); setConfirm(false); document.getElementById('mobile-money-payment')?.scrollIntoView(); }}>{payment.id}</button></td></tr>)}
      </tbody></table></div> : <p>No payments yet.</p>}
      <BillingPager page={page} pageSize={20} total={data.count} onChange={setPage} />
    </section>
    <p className="billing-actions"><a href="/#contact">Contact support</a><a href="/data-deletion/">Request account or data deletion</a></p>
  </>;
}
