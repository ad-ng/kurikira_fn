import { Button } from '../../components/ui/button';
import { Reveal } from '../../components/motion/Reveal';

export function Cta({ trialDays }: { trialDays?: number }) {
  return (
    <section aria-labelledby="cta-title" className="pb-16 sm:pb-24">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col items-start justify-between gap-8 rounded-[2rem] bg-primary p-8 text-primary-fg sm:p-12 lg:flex-row lg:items-center">
          <h2 id="cta-title" className="max-w-2xl text-4xl font-extrabold leading-[1.02] tracking-tight text-balance sm:text-5xl">
            Turn your next Reel’s comments into conversations.
          </h2>
          <Button asChild size="lg" variant="inverse" className="w-full shrink-0 lg:w-auto">
            <a href="/app">{trialDays ? `Start your ${trialDays}-day free trial` : 'Open workspace'}</a>
          </Button>
        </Reveal>
      </div>
    </section>
  );
}
