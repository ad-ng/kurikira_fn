import { cn } from '../lib/utils';

export function BrandMark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('brand-mark', className)} />;
}

export function Wordmark({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-extrabold tracking-tighter', className)}>
      <BrandMark className={cn('h-7', markClassName)} />
      <span>Kurikira</span>
    </span>
  );
}

/** Workspace lockup keeps its existing class hooks (.brand-logo / .brand-icon) with the new artwork. */
export function Brand() {
  return (
    <div className="brand" aria-label="Kurikira">
      <span className="brand-logo" style={{ color: '#1d2435' }}><Wordmark className="text-[26px]" markClassName="h-[26px]" /></span>
      <img className="brand-icon" src="/kurikira-icon.png" alt="" aria-hidden="true" style={{ borderRadius: 10 }} />
    </div>
  );
}
