import * as React from 'react';
import * as AccordionPrimitive from '@radix-ui/react-accordion';
import { cn } from '../../lib/utils';

export const Accordion = AccordionPrimitive.Root;

export const AccordionItem = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Item>
>(({ className, ...props }, ref) => (
  <AccordionPrimitive.Item ref={ref} className={cn('border-b border-border first:border-t', className)} {...props} />
));
AccordionItem.displayName = 'AccordionItem';

/** The +/− marker is drawn with two CSS bars rather than an icon. */
export const AccordionTrigger = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Header className="flex">
    <AccordionPrimitive.Trigger
      ref={ref}
      className={cn(
        'group flex flex-1 items-center justify-between gap-6 py-6 text-left text-lg font-bold tracking-tight transition-colors hover:text-accent sm:text-xl',
        className,
      )}
      {...props}
    >
      {children}
      <span aria-hidden="true" className="relative size-4 shrink-0">
        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" />
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform duration-200 group-data-[state=open]:rotate-90 motion-reduce:transition-none" />
      </span>
    </AccordionPrimitive.Trigger>
  </AccordionPrimitive.Header>
));
AccordionTrigger.displayName = 'AccordionTrigger';

export const AccordionContent = React.forwardRef<
  React.ElementRef<typeof AccordionPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof AccordionPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <AccordionPrimitive.Content ref={ref} className="overflow-hidden" {...props}>
    <p className={cn('max-w-2xl pb-6 leading-relaxed text-muted', className)}>{children}</p>
  </AccordionPrimitive.Content>
));
AccordionContent.displayName = 'AccordionContent';
