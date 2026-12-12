import { CircleCheck, MessageCircle, Send, type LucideIcon } from 'lucide-react';
import { formatDate } from '../../shared/format-date';
import type { Overview } from './overview-api';

type Step = { icon: LucideIcon; title: string; body: string; stat: string };

export function JourneyCard({ overview, recentComments }: { overview: Overview; recentComments: number }) {
  const recorded = overview.accepted + overview.rejected + overview.needsReview + overview.pending;
  const steps: Step[] = [
    { icon: MessageCircle, title: 'Someone comments', body: 'We listen for your keyword on the selected post.', stat: `${recentComments.toLocaleString()} recent` },
    { icon: Send, title: 'A private reply goes out', body: 'Your opening message lands in their Instagram inbox.', stat: `${overview.accepted.toLocaleString()} delivered` },
    { icon: CircleCheck, title: 'Every result is recorded', body: 'Follow accepted, rejected, and uncertain sends.', stat: `${recorded.toLocaleString()} tracked` },
  ];
  return (
    <section className="panel flex flex-col p-5 sm:p-6" aria-label="How Kurikira works">
      <div className="mb-5"><p className="section-kicker">THE JOURNEY</p><h2 className="m-0 text-lg font-bold tracking-tight">From comment to conversation</h2></div>
      <ol className="m-0 grid list-none gap-0 p-0">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const last = index === steps.length - 1;
          return (
            <li key={step.title} className="relative flex gap-4 pb-6 last:pb-0">
              {!last && <span aria-hidden="true" className="absolute left-5 top-11 bottom-1 w-px -translate-x-1/2 bg-border" />}
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-border bg-raised text-brand"><Icon size={18} aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <p className="m-0 text-base font-extrabold tracking-tight"><span className="mr-2 text-xs font-bold tracking-widest text-muted">0{index + 1}</span>{step.title}</p>
                  <span className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs font-bold tabular-nums text-muted">{step.stat}</span>
                </div>
                <p className="m-0 mt-1 leading-relaxed text-muted">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="mt-auto flex items-center gap-2.5 border-t border-border pt-4 text-sm text-muted">
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
        <span>Last comment received</span>
        <strong className="ml-auto text-foreground">{formatDate(overview.lastWebhookAt)}</strong>
      </div>
    </section>
  );
}
