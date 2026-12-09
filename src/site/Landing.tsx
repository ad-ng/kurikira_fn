import { useEffect, useState } from 'react';
import { billingApi } from '../features/billing/billing-api';
import { useSession } from '../features/auth/use-session';
import { SiteProviders } from '../components/theme/ThemeProvider';
import { FloatingNav } from './layout/FloatingNav';
import { SiteFooter } from './layout/SiteFooter';
import { Hero } from './sections/Hero';
import { Workflow } from './sections/Workflow';
import { Controls } from './sections/Controls';
import { Pricing } from './sections/Pricing';
import { Faq } from './sections/Faq';
import { Contact } from './sections/Contact';
import { Cta } from './sections/Cta';

export function Landing() {
  const session = useSession();
  const [offer, setOffer] = useState<Awaited<ReturnType<typeof billingApi.offer>> | null>(null);
  useEffect(() => {
    let live = true;
    billingApi.offer().then(result => { if (live) setOffer(result); }).catch(() => { });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
  }, []);

  return (
    <SiteProviders>
      <div id="top" className="site min-h-screen overflow-x-clip bg-background text-foreground">
        <a href="#main" className="sr-only z-[100] rounded-full bg-primary px-5 py-3 font-bold text-primary-fg focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>
        <FloatingNav session={session} />
        <main id="main">
          <Hero trialDays={offer?.trialDays || undefined} signedIn={session.status === 'signed-in'} />
          <Workflow />
          <Controls />
          <Pricing offer={offer} />
          <Faq />
          <Cta trialDays={offer?.trialDays || undefined} />
          <Contact />
        </main>
        <SiteFooter />
      </div>
    </SiteProviders>
  );
}
