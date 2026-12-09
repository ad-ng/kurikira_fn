import * as React from 'react';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cn } from '../../lib/utils';

export const Switch = React.forwardRef<React.ElementRef<typeof SwitchPrimitive.Root>, React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>>(
  ({ className, ...props }, ref) => (
    <SwitchPrimitive.Root ref={ref} className={cn('relative h-7 w-12 shrink-0 rounded-full border border-border bg-raised transition-colors data-[state=checked]:border-transparent data-[state=checked]:bg-primary', className)} {...props}>
      <SwitchPrimitive.Thumb className="block size-5 translate-x-1 rounded-full bg-foreground transition-transform data-[state=checked]:translate-x-6 data-[state=checked]:bg-primary-fg motion-reduce:transition-none" />
    </SwitchPrimitive.Root>
  ),
);
Switch.displayName = 'Switch';
