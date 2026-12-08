import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '../../lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold tracking-wide',
  {
    variants: {
      variant: {
        outline: 'border-border bg-surface text-foreground',
        solid: 'border-transparent bg-primary text-primary-fg',
        success: 'border-transparent bg-success-surface text-success',
        inverse: 'border-inverse-border bg-inverse-surface text-inverse-fg',
        warning: 'border-transparent bg-[var(--w-tint-amber)] text-[var(--w-ink-amber)]',
        danger: 'border-transparent bg-danger-surface text-danger',
        info: 'border-transparent bg-[var(--w-tint-blue)] text-[var(--w-ink-blue)]',
        neutral: 'border-border bg-raised text-muted',
      },
    },
    defaultVariants: { variant: 'outline' },
  },
);

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
