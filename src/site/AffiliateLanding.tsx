import { useEffect, useState } from 'react';
import { ArrowRight, BadgeCheck, Link2, Users } from 'lucide-react';
import { SiteProviders } from '../components/theme/ThemeProvider';
import { Button } from '../components/ui/button';
import { useSession } from '../features/auth/use-session';
import { affiliatesApi, type Offer } from '../features/affiliates/affiliates-api';
import { money } from '../features/billing/Billing';
import { FloatingNav } from './layout/FloatingNav';
import { SiteFooter } from './layout/SiteFooter';
import { Section } from './sections/Section';

const steps = [
  { icon: Link2, title: 'Get your link', description: 'Join from your Kurikira account to get a personal referral link. A subscription is optional.' },
  { icon: Users, title: 'Share it with new customers', description: 'Invite creators and businesses to sign up for Kurikira through your link.' },
  { icon: BadgeCheck, title: 'Earn when they subscribe', description: 'Each customer earns you one commission after their first confirmed subscription payment. You can refer as many new customers as you like.' },
];

export function AffiliateLanding() {
  const session = useSession();
  const [offer, setOffer] = useState<Offer>();
  useEffect(() => {
    let active = true;
    affiliatesApi.offer().then(value => { if (active) setOffer(value); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const signedIn = session.status === 'signed-in';

  return (
    <SiteProviders>
      <div id="top" className="site min-h-screen overflow-x-clip bg-background text-foreground">
        <a href="#main" className="sr-only z-[100] rounded-full bg-primary px-5 py-3 font-bold text-primary-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <FloatingNav session={session} home={false} />
        <main id="main">
          <section aria-labelledby="affiliate-title" className="px-5 pb-16 pt-32 text-center sm:px-8 sm:pb-24 sm:pt-40">
            <div className="mx-auto flex max-w-4xl flex-col items-center">
              <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-accent">Kurikira affiliate program</p>
              <h1 id="affiliate-title" className="text-balance text-[clamp(2.75rem,7.5vw,5.5rem)] font-extrabold leading-[0.95] tracking-tighter">
                Refer new customers. <span className="text-accent">Earn a commission.</span>
              </h1>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
                {offer ? <>Earn <strong className="text-foreground">{money(offer.commissionAmount, 'RWF')}</strong> for each new customer who signs up through your link and pays for their first eligible subscription.</> : 'Earn a commission for each new customer who signs up through your link and pays for their first eligible subscription.'}
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg"><a href={signedIn ? '/app?view=affiliates' : '/app?view=affiliates&signup=1'}>{signedIn ? 'Open affiliate dashboard' : 'Join the affiliate program'} <ArrowRight className="size-5" /></a></Button>
                {!signedIn && <Button asChild size="lg" variant="link"><a href="/app?view=affiliates">Sign in</a></Button>}
              </div>
            </div>
          </section>
          <Section id="affiliate-steps" labelledBy="affiliate-steps-title" className="border-t border-border bg-surface">
            <h2 id="affiliate-steps-title" className="text-4xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl">How it works</h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-3xl border border-border bg-background p-6 sm:p-8">
                  <Icon className="size-6 text-accent" aria-hidden="true" />
                  <h3 className="mt-5 text-2xl font-bold tracking-tight">{title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{description}</p>
                </article>
              ))}
            </div>
            <p className="mt-6 text-sm text-muted">Commissions apply only to first subscription payments. Signups, free trials, and renewals are excluded.</p>
          </Section>
        </main>
        <SiteFooter />
      </div>
    </SiteProviders>
  );
}
