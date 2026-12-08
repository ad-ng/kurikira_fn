import * as React from 'react';
import * as DropdownPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '../../lib/utils';

export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;
export const DropdownMenuGroup = DropdownPrimitive.Group;

export const DropdownMenuContent = React.forwardRef<
  React.ElementRef<typeof DropdownPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Content>
>(({ className, sideOffset = 10, align = 'end', ...props }, ref) => (
  <DropdownPrimitive.Portal>
    <div className="ws" style={{ display: 'contents' }}>
      <DropdownPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        collisionPadding={12}
        className={cn(
          'z-[100] min-w-56 max-w-[calc(100vw-1.5rem)] origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-2xl border border-border bg-surface/90 p-2 text-foreground backdrop-blur-xl shadow-[0_16px_40px_rgb(0_0_0/0.18)] data-[state=open]:animate-[menu-in_140ms_ease-out] motion-reduce:animate-none',
          className,
        )}
        {...props}
      />
    </div>
  </DropdownPrimitive.Portal>
));
DropdownMenuContent.displayName = 'DropdownMenuContent';

export const DropdownMenuItem = React.forwardRef<
  React.ElementRef<typeof DropdownPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Item> & { destructive?: boolean }
>(({ className, destructive, ...props }, ref) => (
  <DropdownPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex min-h-12 cursor-pointer select-none items-center gap-2 rounded-xl px-4 text-[15px] font-semibold outline-none transition-colors data-[disabled]:opacity-50 data-[highlighted]:bg-raised',
      destructive && 'text-danger data-[highlighted]:bg-danger-surface',
      className,
    )}
    {...props}
  />
));
DropdownMenuItem.displayName = 'DropdownMenuItem';

export const DropdownMenuLabel = ({ className, ...props }: React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Label>) => (
  <DropdownPrimitive.Label className={cn('px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-widest text-muted', className)} {...props} />
);
export const DropdownMenuSeparator = ({ className, ...props }: React.ComponentPropsWithoutRef<typeof DropdownPrimitive.Separator>) => (
  <DropdownPrimitive.Separator className={cn('-mx-2 my-2 h-px bg-border', className)} {...props} />
);
