import { cn } from '../../lib/utils';
import type { BillingSummary } from '../../features/billing/billing-api';
import { Skeleton } from '../../components/ui/skeleton';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../components/ui/tooltip';

const DAY = 86_400_000;

type Progress = { label: string; detail: string; value: number; tone: 'ok' | 'warn' | 'bad' };

export function subscriptionProgress(billing: BillingSummary): Progress {
  const { subscription: sub, plan } = billing;
  const share = (start: string | undefined, end: string | null | undefined, fallbackTotal: number, remaining: number) => {
    const total = start && end ? Math.max(1, (new Date(end).getTime() - new Date(start).getTime()) / DAY) : fallbackTotal;
    return Math.min(100, Math.max(0, Math.round(((total - remaining) / total) * 100)));
  };
  const days = (count: number) => `${count} ${count === 1 ? 'day' : 'days'} left`;
  switch (sub.status) {
    case 'TRIAL': return { label: 'Free trial', detail: days(sub.trialDaysRemaining), value: share(sub.trial?.startsAt, sub.trial?.endsAt, plan.trialDays, sub.trialDaysRemaining), tone: sub.trialDaysRemaining <= 3 ? 'warn' : 'ok' };
    case 'PAID': return { label: plan.name, detail: days(sub.paidDaysRemaining), value: share(sub.paid?.startsAt, sub.paid?.endsAt, plan.durationDays, sub.paidDaysRemaining), tone: sub.paidDaysRemaining <= 5 ? 'warn' : 'ok' };
    case 'GRANTED': return { label: 'Complimentary access', detail: sub.manual?.endsAt ? 'Time limited' : 'No end date', value: 100, tone: 'ok' };
    case 'SUSPENDED': return { label: 'Access suspended', detail: 'Contact support', value: 100, tone: 'bad' };
    case 'EXPIRED_TRIAL': return { label: 'Trial ended', detail: 'Subscribe to continue', value: 100, tone: 'bad' };
    case 'EXPIRED_SUBSCRIPTION': return { label: 'Subscription ended', detail: 'Renew to continue', value: 100, tone: 'bad' };
    default: return { label: 'No subscription', detail: 'Start your plan', value: 0, tone: 'bad' };
  }
}

const fill = { ok: 'bg-brand', warn: 'bg-[var(--w-ink-amber)]', bad: 'bg-danger' } as const;

export function SubscriptionProgress({ billing, collapsed, onOpen }: { billing: BillingSummary | null; collapsed: boolean; onOpen: () => void }) {
  if (!billing) return collapsed ? <Skeleton className="mx-auto h-1.5 w-8" /> : <div className="grid gap-2 rounded-2xl border border-border bg-raised/60 p-3.5"><Skeleton className="h-3 w-24" /><Skeleton className="h-1.5 w-full" /></div>;
  const progress = subscriptionProgress(billing);
  const bar = (
    <div role="progressbar" aria-label={`${progress.label}, ${progress.detail}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.value} className={cn('overflow-hidden rounded-full bg-border', collapsed ? 'mx-auto h-1.5 w-8' : 'h-1.5 w-full')}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none', fill[progress.tone])} style={{ width: `${progress.value}%` }} />
    </div>
  );
  if (collapsed) return <Tooltip><TooltipTrigger asChild><button type="button" onClick={onOpen} aria-label={`${progress.label}, ${progress.detail}`} className="grid h-8 place-items-center rounded-xl hover:bg-raised">{bar}</button></TooltipTrigger><TooltipContent side="right">{progress.label}: {progress.detail}</TooltipContent></Tooltip>;
  return (
    <button type="button" onClick={onOpen} className="grid gap-2.5 rounded-2xl border border-border bg-raised/60 p-3.5 text-left transition-colors hover:bg-raised">
      <span className="flex items-baseline justify-between gap-2"><span className="truncate text-sm font-bold">{progress.label}</span><span className="shrink-0 text-xs font-semibold text-muted">{progress.detail}</span></span>
      {bar}
    </button>
  );
}
