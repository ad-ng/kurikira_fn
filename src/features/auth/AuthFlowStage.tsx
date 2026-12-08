import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Badge } from '../../components/ui/badge';
import { cn } from '../../lib/utils';

const SCENES = [
  { keyword: 'LINK', reply: 'Hi Amina! Here is the link to the bag you asked about: shop.example/bag' },
  { keyword: 'PRICE', reply: 'Hi Amina! The bag is 45,000 RWF. You can order here: shop.example/bag' },
  { keyword: 'GUIDE', reply: 'Hi Amina! Here is the free care guide for your woven bag: shop.example/guide' },
] as const;

const STEPS = ['Comment', 'Match', 'Private reply'] as const;
/** ms spent on each step; the last step holds longer so the reply can be read. */
const STEP_MS = [1700, 1500, 3600] as const;
type Phase = 0 | 1 | 2;

const spring = { type: 'spring', stiffness: 380, damping: 30 } as const;

/** Looping comment → match → private-reply stage. Static final frame under prefers-reduced-motion. */
export function AuthFlowStage() {
  const reduced = useReducedMotion();
  const [scene, setScene] = useState(0);
  const [phase, setPhase] = useState<Phase>(reduced ? 2 : 0);
  const { keyword, reply } = SCENES[scene];

  useEffect(() => {
    if (reduced) { setPhase(2); return; }
    const timer = setTimeout(() => {
      if (phase === 2) { setScene(s => (s + 1) % SCENES.length); setPhase(0); }
      else setPhase(p => (p + 1) as Phase);
    }, STEP_MS[phase]);
    return () => clearTimeout(timer);
  }, [phase, scene, reduced]);

  return (
    <div role="img" aria-label="Animated example: a viewer comments a keyword, Kurikira matches it, and a private reply is requested through Meta" className="rounded-3xl border border-inverse-border bg-inverse-surface p-5 xl:p-6">
      {/* Progress rail */}
      <ol aria-hidden="true" className="grid grid-cols-3 gap-3">
        {STEPS.map((label, i) => (
          <li key={label}>
            <div className="h-1 overflow-hidden rounded-full bg-inverse-border">
              <motion.div
                key={`${scene}-${i}-${phase > i ? 'done' : phase === i ? 'run' : 'idle'}`}
                className="h-full origin-left rounded-full bg-primary"
                initial={{ scaleX: phase > i || reduced ? 1 : 0 }}
                animate={{ scaleX: phase >= i ? 1 : 0 }}
                transition={phase === i && !reduced ? { duration: STEP_MS[i] / 1000, ease: 'linear' } : { duration: 0 }}
              />
            </div>
            <p className={cn('mt-2 text-xs font-semibold uppercase tracking-widest transition-colors duration-300', phase >= i ? 'text-inverse-fg' : 'text-inverse-muted')}>
              <span className="text-primary">0{i + 1}</span> {label}
            </p>
          </li>
        ))}
      </ol>

      {/* Stage */}
      <div aria-hidden="true" className="mt-5 flex min-h-[11.5rem] flex-col gap-3">
        <motion.div layout className={cn('rounded-2xl border bg-inverse px-4 py-3 transition-colors duration-300', phase >= 1 ? 'border-primary' : 'border-inverse-border')}>
          <div className="flex items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-fg">A</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">amina_r <span className="font-normal text-inverse-muted">· on “Handwoven bag”</span></p>
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={keyword}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="text-lg font-extrabold tracking-tight text-primary"
                >
                  {keyword}
                </motion.p>
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {phase >= 1 && (
                <motion.span initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={spring}>
                  <Badge variant="solid">Whole-word match</Badge>
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </motion.div>

        <AnimatePresence mode="wait" initial={false}>
          {phase >= 2 && (
            <motion.div
              key={keyword}
              initial={{ opacity: 0, y: 22, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              style={{ transformOrigin: 'left bottom' }}
              className="max-w-[92%] rounded-3xl rounded-bl-md bg-inverse px-4 py-3"
            >
              <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-inverse-muted">Private reply · requested via Meta</p>
              <p className="leading-relaxed">{reply}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Keyword indicator (decorative) */}
      <div aria-hidden="true" className="mt-4 flex items-center gap-2 border-t border-inverse-border pt-4">
        <span className="mr-1 text-xs font-semibold uppercase tracking-widest text-inverse-muted">Keyword</span>
        {SCENES.map((s, i) => (
          <span key={s.keyword} className={cn('rounded-full border px-3 py-1 text-xs font-bold transition-colors duration-300', i === scene ? 'border-transparent bg-primary text-primary-fg' : 'border-inverse-border text-inverse-muted')}>
            {s.keyword}
          </span>
        ))}
      </div>
    </div>
  );
}
