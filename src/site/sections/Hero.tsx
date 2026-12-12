import { Button } from '../../components/ui/button';
import { DashboardShowcase } from './DashboardShowcase';

export function Hero({ trialDays, signedIn = false }: { trialDays?: number; signedIn?: boolean }) {
  const trial = Boolean(trialDays) && !signedIn;
  return (
    <section aria-labelledby="site-title" className="pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <h1 id="site-title" className="text-[clamp(2.75rem,7.5vw,5.5rem)] font-extrabold leading-[0.95] tracking-tighter">
            They comment.<br /><span className="text-accent">You connect.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
            Send a private Instagram reply with your link when someone comments your keyword on a Reel, photo, or carousel.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
            <Button asChild size="lg"><a href="/app">{trial ? `Start your ${trialDays}-day free trial` : 'Open workspace'}</a></Button>
            <Button asChild variant="link" size="lg"><a href="#how">See how it works ↓</a></Button>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">{trial && 'No payment details needed for the trial. '}For Instagram professional accounts.</p>
        </div>
        <div className="mt-12 sm:mt-16"><DashboardShowcase /></div>
      </div>
    </section>
  );
}
