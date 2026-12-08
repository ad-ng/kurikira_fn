import type { ReactNode } from 'react';
import { motion, type HTMLMotionProps, type Variants } from 'framer-motion';

const ease = [0.2, 0.8, 0.2, 1] as const;

export const revealVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
};

const staggerVariants = (gap: number): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: 0.05 } },
});

type DivProps = Omit<HTMLMotionProps<'div'>, 'variants' | 'initial' | 'whileInView' | 'viewport'>;

export function Reveal({ children, delay = 0, ...rest }: DivProps & { children?: ReactNode; delay?: number }) {
  return (
    <motion.div
      variants={revealVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '0px 0px -12% 0px' }}
      transition={{ delay }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

export function Stagger({ children, gap = 0.09, as = 'div', ...rest }: DivProps & { children?: ReactNode; gap?: number; as?: 'div' | 'ul' | 'ol' }) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp variants={staggerVariants(gap)} initial="hidden" whileInView="show" viewport={{ once: true, margin: '0px 0px -12% 0px' }} {...rest}>
      {children}
    </Comp>
  );
}

export function RevealItem({ children, as = 'div', ...rest }: DivProps & { children?: ReactNode; as?: 'div' | 'li' }) {
  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp variants={revealVariants} {...rest}>
      {children}
    </Comp>
  );
}
