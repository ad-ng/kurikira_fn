import * as React from 'react';
import { cn } from '../../lib/utils';

export const fieldClass =
  'w-full rounded-xl border border-border bg-surface px-4 text-[15px] text-foreground placeholder:text-muted transition-colors hover:border-foreground/40 focus-visible:border-foreground disabled:opacity-50';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input ref={ref} type={type} className={cn(fieldClass, 'h-12', className)} {...props} />
  ),
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea ref={ref} className={cn(fieldClass, 'min-h-32 resize-y py-3 leading-relaxed', className)} {...props} />
  ),
);
Textarea.displayName = 'Textarea';
