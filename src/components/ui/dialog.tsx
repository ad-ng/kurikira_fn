import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & { size?: 'md' | 'lg' | 'full' }
>(({ className, children, size = 'md', ...props }, ref) => (
  <DialogPrimitive.Portal>
    <div className="ws" style={{ display: 'contents' }}>
      <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-foreground/35 backdrop-blur-md backdrop-saturate-150 data-[state=open]:animate-[fade-in_150ms_ease-out] motion-reduce:animate-none" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'fixed inset-0 z-[90] flex flex-col overflow-hidden text-foreground outline-none',
          '[&_h2]:m-0 [&_h3]:m-0 [&_p]:m-0 [&_dl]:m-0 [&_dd]:m-0',
          size === 'full'
            ? 'h-dvh w-full bg-surface'
            : 'm-auto h-fit max-h-[calc(100dvh-1.5rem)] w-[calc(100vw-1.5rem)] rounded-[1.75rem] border border-border/70 bg-surface/85 backdrop-blur-2xl backdrop-saturate-150 data-[state=open]:animate-[dialog-in_180ms_ease-out] motion-reduce:animate-none',
          size !== 'full' && (size === 'lg' ? 'max-w-3xl' : 'max-w-xl'),
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </div>
  </DialogPrimitive.Portal>
));
DialogContent.displayName = 'DialogContent';

export const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col gap-1.5 border-b border-border/70 p-6 pr-16', className)} {...props} />
);
export const DialogBody = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('min-h-0 flex-1 overflow-y-auto p-6', className)} {...props} />
);
export const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div className={cn('flex flex-col-reverse gap-2 border-t border-border/70 bg-raised/70 p-4 sm:flex-row sm:justify-end sm:px-6', className)} {...props} />
);
export const DialogTitle = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Title>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>>(
  ({ className, ...props }, ref) => <DialogPrimitive.Title ref={ref} className={cn('text-2xl font-extrabold tracking-tight', className)} {...props} />,
);
DialogTitle.displayName = 'DialogTitle';
export const DialogDescription = React.forwardRef<React.ElementRef<typeof DialogPrimitive.Description>, React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>>(
  ({ className, ...props }, ref) => <DialogPrimitive.Description ref={ref} className={cn('leading-relaxed text-muted', className)} {...props} />,
);
DialogDescription.displayName = 'DialogDescription';

/** Corner close control: an X with an accessible label. */
export function DialogCloseButton() {
  return (
    <DialogPrimitive.Close aria-label="Close" title="Close" className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
      <X size={18} aria-hidden="true" />
    </DialogPrimitive.Close>
  );
}
