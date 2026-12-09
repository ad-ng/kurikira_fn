import { Button } from '../../components/ui/button';
import { ReelDemo } from './ReelDemo';

export function Hero({ trialDays }: { trialDays?: number }) {
  const trial = Boolean(trialDays);
  return (
    <section aria-labelledby="site-title" className="pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="grid items-end gap-8 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div>
            <p className="mb-5 text-sm font-semibold uppercase tracking-widest text-accent">Instagram Reel comments → private replies</p>
            <h1 id="site-title" className="text-[clamp(3rem,8vw,6.5rem)] font-extrabold leading-[0.92] tracking-tighter">
              They comment.<br /><span className="text-accent">You connect.</span>
            </h1>
          </div>
          <div>
            <p className="max-w-md text-lg leading-relaxed text-muted sm:text-xl">
              Automatically send a private Instagram reply with your link when someone comments your keyword on a Reel.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild size="lg"><a href="/app">{trial ? `Start your ${trialDays}-day free trial` : 'Open workspace'}</a></Button>
              <Button asChild variant="link" size="lg"><a href="#how">See how it works ↓</a></Button>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">{trial && 'No payment details needed for the trial. '}For Instagram professional accounts.</p>
          </div>
        </div>
        <div className="mt-12 sm:mt-14"><ReelDemo /></div>
      </div>
    </section>
  );
}
