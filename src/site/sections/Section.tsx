import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';
import { Reveal } from '../../components/motion/Reveal';

export function Section({ id, className, children, labelledBy }: { id?: string; className?: string; children: ReactNode; labelledBy?: string }) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={cn('py-16 sm:py-24', className)}>
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">{children}</div>
    </section>
  );
}

export function SectionHeading({ id, eyebrow, title, lead, className }: { id: string; eyebrow: string; title: ReactNode; lead?: ReactNode; className?: string }) {
  return (
    <Reveal className={cn('max-w-3xl', className)}>
      <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-accent">{eyebrow}</p>
      <h2 id={id} className="text-4xl font-extrabold leading-[1.02] tracking-tight text-balance sm:text-6xl">{title}</h2>
      {lead && <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">{lead}</p>}
    </Reveal>
  );
}
