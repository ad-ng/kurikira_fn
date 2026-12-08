import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Section, SectionHeading } from './Section';
import { Reveal } from '../../components/motion/Reveal';
import { CountUp } from '../../components/motion/CountUp';
import type { billingApi } from '../../features/billing/billing-api';

type Offer = Awaited<ReturnType<typeof billingApi.offer>>;

const FALLBACK = {
  amount: 4000,
  currency: 'RWF',
  durationDays: 30,
  trialDays: 14,
  features: ['Instagram automation', 'Customer qualification', 'Lead management', 'Campaign analytics'],
};

export function Pricing({ offer }: { offer: Offer | null }) {
  const paused = Boolean(offer && !offer.available);
  const amount = offer?.available ? offer.amount : FALLBACK.amount;
  const currency = offer?.available ? offer.currency : FALLBACK.currency;
  const durationDays = offer?.available ? offer.durationDays : FALLBACK.durationDays;
  const trialDays = offer ? offer.trialDays : FALLBACK.trialDays;
  const features = offer?.features.length ? offer.features : FALLBACK.features;
  const trial = Boolean(trialDays);
  const nf = new Intl.NumberFormat('en-RW');

  return (
    <Section id="pricing" labelledBy="price-title" className="bg-raised">
      <SectionHeading id="price-title" eyebrow="Pricing" title={`${offer?.name || 'Kurikira'} subscription`} lead={offer?.description || 'Access Kurikira workspace features.'} />

      <Reveal delay={0.1} className="mt-12 grid overflow-hidden rounded-[2rem] border border-border bg-surface transition-colors duration-150 hover:border-foreground lg:grid-cols-[1fr_1.1fr]">
        {/* Price pane */}
        <div className="flex flex-col justify-between gap-12 bg-inverse p-8 text-inverse-fg sm:p-12">
          <div>{trial && <Badge variant="solid">{trialDays} days free</Badge>}</div>
          <div>
            {paused ? (
              <strong className="text-4xl font-extrabold leading-tight tracking-tighter sm:text-5xl">Purchases paused</strong>
            ) : (
              <>
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <strong className="text-[clamp(3.5rem,8vw,6rem)] font-extrabold leading-none tracking-tighter text-primary">
                    <CountUp value={amount} format={n => nf.format(n)} />
                  </strong>
                  <span className="text-xl font-bold tracking-tight text-inverse-muted">{currency}</span>
                </p>
                <p className="mt-4 text-lg leading-relaxed text-inverse-muted">Every {durationDays} days. Renew manually with Mobile Money.</p>
              </>
            )}
            {trial && (
              <p className="mt-8 rounded-2xl border border-inverse-border bg-inverse-surface px-5 py-4 leading-relaxed">
                New eligible customers get {trialDays} free days, with no payment details required.
              </p>
            )}
          </div>
        </div>

        {/* Value + action pane */}
        <div className="flex flex-col p-8 sm:p-12">
          <p className="text-sm font-semibold uppercase tracking-widest text-muted">What’s included</p>
          <ul className="mt-4 divide-y divide-border border-y border-border">
            {features.map((feature, i) => (
              <li key={feature} className="flex items-baseline gap-5 py-4">
                <span aria-hidden="true" className="w-6 text-sm font-extrabold tabular-nums text-accent">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-xl font-bold leading-snug tracking-tight">{feature}</span>
              </li>
            ))}
          </ul>
          <div className="mt-auto pt-10">
            <Button asChild size="lg" className="w-full"><a href="/app">{trial ? `Start your ${trialDays}-day free trial` : 'Open workspace'}</a></Button>
            <p className="mt-3 text-center text-sm text-muted">{trial ? 'No payment details needed to start.' : 'For Instagram professional accounts.'}</p>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}
