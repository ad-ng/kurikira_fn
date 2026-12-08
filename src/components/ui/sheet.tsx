import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';

/** Thin Radix Dialog wrappers. Open/close motion is driven by Framer Motion in the consumer (forceMount + AnimatePresence). */
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;
export const SheetOverlay = DialogPrimitive.Overlay;
export const SheetContent = DialogPrimitive.Content;

/** Portal that re-applies the `.site` token scope (html.dark still cascades in). */
export function SheetPortal({ children }: { children: React.ReactNode }) {
  return (
    <DialogPrimitive.Portal forceMount>
      <div className="site" style={{ display: 'contents' }}>{children}</div>
    </DialogPrimitive.Portal>
  );
}
