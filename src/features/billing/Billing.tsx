import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { CalendarDays, CreditCard, Smartphone } from 'lucide-react';
import { ApiError } from '../../shared/http';
import { billingApi, manualPaymentProvider, type AccessStatus, type BillingSummary, type CheckoutQuote, type Dashboard, type Environment, type Payment, type PaymentStatus, type Provider } from './billing-api';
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
}).format(new Date(value)) : 'Not set';
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Billing is temporarily unavailable.';
export const unresolved = (payment?: Payment | null) => payment?.status === 'PENDING' || payment?.status === 'UNCERTAIN';
const monthLabel = (months: number) => `${months} ${months === 1 ? 'month' : 'months'}`;
const billingTerms = [1, 2, 3, 6, 12];
const approvalWaitMs = 60_000;
const supportsTerm = (provider: Provider, months: number) => months >= provider.minMonths && months <= provider.maxMonths;
const scrollToPayment = () => document.getElementById('mobile-money-payment')?.scrollIntoView({ block: 'start' });

export function BillingBanner({ data, onOpen }: { data: BillingSummary | null; onOpen: () => void }) {
  if (!data) return null;
  const { subscription, plan, enforcementEnabled } = data;
  if (subscription.status === 'TRIAL') return <aside className="billing-banner">
    <CreditCard size={20} /><p>Your free trial ends <strong>{dateTime(subscription.trial?.endsAt)} (Kigali time)</strong>.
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

export function Billing({ userId, refreshKey, summary, onAccessRefresh }: {
  userId: string;
  refreshKey: number;
  summary: BillingSummary | null;
  onAccessRefresh: () => void;
}) {
  const [data, setData] = useState<Dashboard | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [providerInfo, setProviderInfo] = useState<{ environment: Environment; providers: Provider[] } | null>(null);
  const [providerError, setProviderError] = useState('');
  const [selected, setSelected] = useState('');
  const [selectedMonths, setSelectedMonths] = useState(1);
  const [phone, setPhone] = useState('');
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const sending = useRef(false);
  const attemptKey = useRef<string | null>(null);
  const [transaction, setTransaction] = useState<Payment | null>(null);
  const [expiredWaitId, setExpiredWaitId] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const storageKey = `kurikira:billing-attempt:${userId}`;

  const refresh = useCallback(async () => {
    onAccessRefresh();
    const next = await billingApi.dashboard(page);
    setData(next);
    setTransaction(current => current ?? next.openPayment ?? null);
  }, [page, onAccessRefresh]);

  useEffect(() => {
    let active = true;
    billingApi.dashboard(page).then(next => {
      if (!active) return;
      setError('');
      setData(next);
      setTransaction(current => current ?? next.openPayment ?? null);
    }).catch(cause => { if (active) setError(errorMessage(cause)); });
    return () => { active = false; };
  }, [page, refreshKey]);

  const loadProviders = useCallback(() => {
    setProviderError('');
    billingApi.providers().then(setProviderInfo).catch(cause => {
      setProviderInfo(null);
      setProviderError(errorMessage(cause));
    });
  }, []);
  const access = summary ?? data;
  const available = access?.plan.available;
  useEffect(() => { if (available) loadProviders(); }, [available, refreshKey, loadProviders]);

  const transactionId = transaction?.id;
  const isOpen = unresolved(transaction);
  const approvalDeadline = transaction ? Date.parse(transaction.createdAt) + approvalWaitMs : 0;
  const approvalWaitEnded = isOpen && (expiredWaitId === transactionId || Date.now() >= approvalDeadline);
  const hasOtherOpen = unresolved(data?.openPayment) && data?.openPayment?.id !== transactionId;

  const checkPayment = useCallback(async (id: string, signal: AbortSignal) => {
    const current = await billingApi.payment(id, signal);
    if (signal.aborted) return false;
    setTransaction(current);
    if (unresolved(current)) return true;
    setQuote(null);
    setPhone('');
    attemptKey.current = null;
    try { localStorage.removeItem(storageKey); } catch { /* Browser storage is optional. */ }
    void refresh().catch(cause => setError(errorMessage(cause)));
    return false;
  }, [refresh, storageKey]);

  useEffect(() => {
    if (!transactionId || !isOpen || approvalWaitEnded) return;
    const controller = new AbortController();
    let pollTimer: ReturnType<typeof setTimeout>;
    const expire = () => {
      controller.abort();
      setExpiredWaitId(transactionId);
    };
    const expiryTimer = setTimeout(expire, Math.max(0, approvalDeadline - Date.now()));
    const check = async () => {
      try {
        if (!await checkPayment(transactionId, controller.signal)) return;
      } catch (cause) {
        if (cause instanceof ApiError && cause.status === 401) return;
      }
      if (!controller.signal.aborted && Date.now() + 5000 < approvalDeadline) {
        pollTimer = setTimeout(() => void check(), 5000);
      }
    };
    if (Date.now() + 3000 < approvalDeadline) {
      pollTimer = setTimeout(() => void check(), 3000);
    }
    return () => {
      controller.abort();
      clearTimeout(pollTimer);
      clearTimeout(expiryTimer);
    };
  }, [transactionId, isOpen, approvalDeadline, approvalWaitEnded, checkPayment]);

  async function checkPaymentStatus() {
    if (!transactionId || checkingStatus) return;
    setCheckingStatus(true);
    setError('');
    try {
      await checkPayment(transactionId, AbortSignal.timeout(10_000));
    } catch {
      setError('Couldn’t check the payment status. Please try again.');
    } finally {
      setCheckingStatus(false);
    }
  }

  function clearAttempt() {
    attemptKey.current = null;
    try { localStorage.removeItem(storageKey); } catch { /* Browser storage is optional. */ }
  }

  async function initiate() {
    if (sending.current || !quote || isOpen || hasOtherOpen) return;
    sending.current = true;
    setBusy(true); setError('');
    try {
      try { attemptKey.current ??= localStorage.getItem(storageKey); } catch { /* Browser storage is optional. */ }
      const key = attemptKey.current ??= crypto.randomUUID();
      try { localStorage.setItem(storageKey, key); } catch { /* Browser storage is optional. */ }
      const current = await billingApi.initiate({ ...quote, idempotencyKey: key });
      clearAttempt();
      setTransaction(current); setPhone(''); setQuote(null);
    } catch (cause) {
      setError(errorMessage(cause));
      if (cause instanceof ApiError && (cause.status === 400 || cause.status === 409)) {
        clearAttempt();
        setQuote(null);
        setSelected('');
        loadProviders();
      }
    } finally {
      await refresh().catch(cause => setError(current => current || errorMessage(cause)));
      sending.current = false;
      setBusy(false);
    }
  }

  if (!data && !error) return <><div className="page-heading"><div><h1>Billing<span className="heading-dot">.</span></h1><p>Manage your subscription and Mobile Money payments.</p></div></div><PageLoading layout="cards" label="Loading billing" /></>;
  if (!data) return <section className="panel billing-panel"><h1>Billing</h1>
    <p role="alert">{error}</p>
    {error && <button type="button" className="subtle-button" onClick={() => {
      setError('');
      void refresh().catch(cause => setError(errorMessage(cause)));
    }}>Try again</button>}
  </section>;
  const { plan, subscription } = summary ?? data;
  const providers = providerInfo?.providers ?? [];
  const terms = billingTerms.filter(term => providers.some(provider => supportsTerm(provider, term)));
  const months = terms.includes(selectedMonths) ? selectedMonths : (terms[0] ?? 1);
  const termProviders = providers.filter(provider => supportsTerm(provider, months));
  const checkoutProvider = termProviders.find(provider => provider.id === selected);
  const paymentProvider = providers.find(provider => provider.id === transaction?.provider);
  const sandbox = providerInfo?.environment === 'SANDBOX';
  const total = plan.amount * months;
  const durationDays = plan.durationDays * months;
  const prepaidThrough = subscription.prepaidThrough ?? (subscription.paidDaysRemaining > 0 ? subscription.paidEndsAt : null);
  const trialActive = Boolean(subscription.trialDaysRemaining);
  const checkoutTiming = sandbox ? 'A successful test payment leaves your subscription dates unchanged.'
    : prepaidThrough ? `New time starts after your prepaid access ends on ${dateTime(prepaidThrough)}.`
      : trialActive ? `Paid access starts after your trial ends on ${dateTime(subscription.trial?.endsAt)}.`
        : 'Paid access starts when the payment is verified.';

  function reviewPayment(event: FormEvent) {
    event.preventDefault();
    if (!checkoutProvider) return;
    setError('');
    setQuote({
      provider: checkoutProvider.id,
      phone,
      months,
      expectedAmount: total,
      expectedDurationDays: durationDays,
      expectedCurrency: plan.currency
    });
  }

  return <>
    <div className="page-heading"><div><h1>Billing<span className="heading-dot">.</span></h1><p>Manage your subscription and Mobile Money payments.</p></div></div>
    {subscription.status !== 'TRIAL' && <BillingBanner data={access} onOpen={scrollToPayment} />}
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="billing-grid client-billing-grid">
      <section className="panel billing-panel client-billing-card" aria-labelledby="subscription-heading">
        <header className="client-billing-heading">
          <span className="client-billing-icon"><CalendarDays size={20} aria-hidden="true" /></span>
          <h2 id="subscription-heading">Your subscription</h2>
        </header>
        <div className="client-plan">
          <p className={`billing-badge client-access-status client-access-${subscription.status.toLowerCase()}`}>{accessLabels[subscription.status]}</p>
          <h3>{subscription.paid?.payment?.planName ?? plan.name}</h3>
          <p className="billing-price">{money(plan.amount, plan.currency)} <small>per {plan.durationDays} days</small></p>
          <p>{plan.description}</p>
        </div>
        <dl className="client-billing-details">
          {prepaidThrough ? <div><dt>Paid through</dt><dd>{dateTime(prepaidThrough)}</dd></div>
            : subscription.paidEndsAt && <div><dt>Paid access ended</dt><dd>{dateTime(subscription.paidEndsAt)}</dd></div>}
          {subscription.scheduled && <div><dt>Next paid period starts</dt><dd>{dateTime(subscription.scheduled.startsAt)}</dd></div>}
          {subscription.trial && (trialActive || !prepaidThrough) && <div><dt>{trialActive ? 'Trial ends' : 'Trial ended'}</dt>
            <dd>{dateTime(subscription.trial.endsAt)}</dd></div>}
          {subscription.manual && <div><dt>Complimentary access</dt>
            <dd>{subscription.manual.endsAt ? `Until ${dateTime(subscription.manual.endsAt)}` : 'Indefinite'}</dd></div>}
          <div><dt>Renewal</dt><dd>Manual Mobile Money payment</dd></div>
        </dl>
        {plan.features.length > 0 && <ul className="billing-features">{plan.features.map((feature, i) => <li key={i}>{feature}</li>)}</ul>}
      </section>
      <section className="panel billing-panel client-billing-card" id="mobile-money-payment" aria-labelledby="payment-heading">
        <header className="client-billing-heading">
          <span className="client-billing-icon"><Smartphone size={20} aria-hidden="true" /></span>
          <h2 id="payment-heading">{sandbox ? 'Test a payment' : prepaidThrough ? 'Extend subscription' : 'Buy subscription time'}</h2>
        </header>
        {sandbox && <p className="client-billing-sandbox"><strong>PawaPay sandbox.</strong> Only test payments are available.</p>}
        {transaction && <div className={`billing-payment-state client-payment-${transaction.status.toLowerCase()}`} role="status">
          <strong>{approvalWaitEnded ? 'Confirmation delayed' : paymentLabels[transaction.status]} · {money(transaction.amount, transaction.currency)} · {transaction.durationDays} days</strong>
          <p>{approvalWaitEnded ? 'We haven’t received a final result from your Mobile Money provider. Check the status before trying again.'
            : transaction.status === 'PENDING' ? 'Approve the payment on your phone and wait for confirmation.'
            : transaction.status === 'UNCERTAIN' ? 'We’re verifying this payment. Keep your payment reference for support.'
              : transaction.status === 'FAILED' ? (
                transaction.failureCode === 'INSUFFICIENT_BALANCE'
                  ? 'Your Mobile Money balance is too low. Top up your wallet or use a different Mobile Money number, then try again.'
                  : 'The provider reported that the payment failed. You can try again.'
              )
                : transaction.environment === 'SANDBOX' ? 'Your test payment was verified. Your subscription dates are unchanged.'
                  : 'Your payment was verified. Your updated access dates appear under Your subscription.'}</p>
          <small className="billing-reference">{transaction.id}</small>
          {isOpen && !approvalWaitEnded && paymentProvider?.pinInstructions.map(instruction => <p key={instruction}>{instruction}</p>)}
          {approvalWaitEnded && <button type="button" className="subtle-button" disabled={checkingStatus} onClick={() => void checkPaymentStatus()}>
            {checkingStatus ? 'Checking…' : 'Check payment status'}
          </button>}
        </div>}
        {hasOtherOpen ? <button type="button" className="subtle-button" disabled={checkingStatus} onClick={() => setTransaction(data.openPayment)}>View the payment awaiting verification</button> : isOpen ? null : !plan.available ? <p>Subscriptions are currently unavailable.</p>
          : providerError ? <><p className="form-error" role="alert">{providerError}</p><button className="subtle-button" onClick={loadProviders}>Reload providers</button></>
            : !providerInfo ? <p role="status">Loading payment providers…</p>
              : !terms.length ? <p>No Mobile Money provider is available for this offer.</p>
                : quote ? <div className="billing-confirm">
                  <h3>Review payment</h3>
                  <dl className="client-checkout-total">
                    <div><dt>Access purchased</dt><dd>{monthLabel(quote.months)} · {quote.expectedDurationDays} days</dd></div>
                    <div><dt>Mobile Money provider</dt><dd>{providers.find(item => item.id === quote.provider)?.name ?? quote.provider}</dd></div>
                    <div><dt>Mobile Money number</dt><dd className="client-checkout-phone">{quote.phone}</dd></div>
                    <div><dt>Total</dt><dd>{money(quote.expectedAmount, quote.expectedCurrency)}</dd></div>
                  </dl>
                  <p className="client-checkout-timing">{checkoutTiming}</p>
                  <p>Approve the payment on your phone after submitting.</p>
                  {subscription.suspended && <p>Only an administrator can lift the workspace suspension.</p>}
                  <div className="billing-actions"><button type="button" className="primary-button" disabled={busy} onClick={() => void initiate()}>{busy ? 'Submitting…' : sandbox ? 'Submit test payment' : 'Confirm payment'}</button>
                    <button type="button" className="subtle-button" disabled={busy} onClick={() => setQuote(null)}>Edit payment details</button></div>
                </div> : <form className="billing-form client-billing-form" onSubmit={reviewPayment}>
                  <label>Billing duration<select value={months} aria-describedby="billing-month-length" onChange={event => {
                    const next = Number(event.target.value);
                    setSelectedMonths(next);
                    if (checkoutProvider && !supportsTerm(checkoutProvider, next)) setSelected('');
                  }}>
                    {terms.map(term => <option key={term} value={term}>{monthLabel(term)}</option>)}
                  </select></label>
                  <small id="billing-month-length">Each billing month includes {plan.durationDays} days of access.</small>
                  <label>Mobile Money provider<select required value={checkoutProvider?.id ?? ''} onChange={event => setSelected(event.target.value)}>
                    <option value="">Choose a provider</option>{termProviders.map(item => <option key={item.id} value={item.id}>{item.name}{item.status === 'DELAYED' ? ' (delayed)' : ''}</option>)}
                  </select></label>
                  <label>Mobile Money number<input type="tel" inputMode="tel" autoComplete="tel" required maxLength={30} value={phone} onChange={event => setPhone(event.target.value)} /></label>
                  <dl className="client-checkout-total" aria-live="polite">
                    <div><dt>Access purchased</dt><dd>{durationDays} days</dd></div>
                    <div><dt>Total</dt><dd>{money(total, plan.currency)}</dd></div>
                  </dl>
                  <p className="client-checkout-timing">{checkoutTiming}</p>
                  <button className="primary-button" type="submit" disabled={busy}>Review payment</button>
                </form>}
      </section>
    </div>
    <section className="panel billing-panel">
      <h2>Payment history</h2>
      {data.payments.length ? <div className="billing-table"><table><thead><tr><th scope="col">Date</th><th scope="col">Amount</th>
        <th scope="col">Duration</th><th scope="col">Provider</th><th scope="col">Status</th><th scope="col">Reference</th></tr></thead><tbody>
          {data.payments.map(payment => <tr key={payment.id}><td>{dateTime(payment.createdAt)}</td><td>{money(payment.amount, payment.currency)}</td>
            <td>{payment.durationDays} days</td>
            <td>{payment.provider === manualPaymentProvider ? 'Manual payment' : providerInfo?.providers.find(item => item.id === payment.provider)?.name ?? payment.provider}</td>
            <td>{paymentLabels[payment.status]}{payment.environment === 'SANDBOX' ? ' · Sandbox' : ''}</td>
            <td><button type="button" className="subtle-button billing-reference" disabled={busy || checkingStatus} onClick={() => {
              setTransaction(payment); setQuote(null); scrollToPayment();
            }}>{payment.id}</button></td></tr>)}
        </tbody></table></div> : <p>No payments yet.</p>}
      <BillingPager page={page} pageSize={20} total={data.count} onChange={setPage} />
    </section>
    <p className="billing-actions"><a href="/#contact">Contact support</a><a href="/data-deletion/">Request account or data deletion</a></p>
  </>;
}
