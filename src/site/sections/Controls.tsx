import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Badge } from '../../components/ui/badge';
import { Card } from '../../components/ui/card';
import { Section, SectionHeading } from './Section';
import { Reveal, Stagger, RevealItem } from '../../components/motion/Reveal';
import { cn } from '../../lib/utils';

const controls = [
  ['Choose exactly which Reel and keyword to use.', 'Only comments with your keyword as a whole word, on your selected Reel, can match.'],
  ['Edit your message or pause your campaign.', 'Change the Reel, keyword, message or link at any time.'],
  ['Review delivered, rejected, and uncertain sends.', 'Delivery depends on Meta’s rules; your activity view shows each result.'],
] as const;

/** Interactive campaign switch: shared-layout thumb + animated status copy. */
function CampaignPanel() {
  const [active, setActive] = useState(true);
  return (
    <Card className="p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-muted">Campaign</p>
          <p className="mt-1 text-2xl font-extrabold tracking-tight">Keyword “LINK”</p>
        </div>
        <Badge variant={active ? 'success' : 'outline'}>{active ? 'Active' : 'Paused'}</Badge>
      </div>

      <div role="group" aria-label="Campaign status" className="relative mt-6 inline-flex rounded-full border border-border bg-raised p-1">
        {([true, false] as const).map(value => (
          <button
            key={String(value)}
            type="button"
            aria-pressed={active === value}
            onClick={() => setActive(value)}
            className={cn('relative h-10 rounded-full px-6 text-sm font-semibold transition-colors', active === value ? 'text-primary-fg' : 'text-muted hover:text-foreground')}
          >
            {active === value && <motion.span layoutId="campaign-thumb" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
            <span className="relative">{value ? 'Active' : 'Paused'}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-16" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={String(active)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="leading-relaxed text-muted"
          >
            {active ? 'Matching comments on this Reel are sent a private reply request.' : 'Comments are left alone until you resume. Nothing is sent while paused.'}
          </motion.p>
        </AnimatePresence>
      </div>
    </Card>
  );
}

export function Controls() {
  return (
    <Section id="controls" labelledBy="controls-title">
      <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading id="controls-title" eyebrow="Campaign controls" title={<>Less copying.<br />More control.</>} lead="Send the resource or product link they asked for, in the words you choose." />
          <Stagger as="ul" className="mt-10 divide-y divide-border border-y border-border">
            {controls.map(([title, body]) => (
              <RevealItem as="li" key={title} className="py-6">
                <p className="text-lg font-bold tracking-tight sm:text-xl">{title}</p>
                <p className="mt-1.5 leading-relaxed text-muted">{body}</p>
              </RevealItem>
            ))}
          </Stagger>
        </div>
        <Reveal delay={0.1} className="lg:sticky lg:top-32"><CampaignPanel /></Reveal>
      </div>
    </Section>
  );
}
