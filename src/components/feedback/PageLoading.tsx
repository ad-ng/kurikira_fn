import { Spinner } from '../ui/spinner';
import { Skeleton } from '../ui/skeleton';

export type LoadingLayout = 'overview' | 'list' | 'table' | 'chart' | 'cards' | 'form' | 'detail';

const panel = 'rounded-2xl border border-border bg-surface p-5';

function Rows({ count = 5 }: { count?: number }) {
  return (
    <div className={`${panel} grid gap-4`}>
      <div className="flex gap-3"><Skeleton className="h-10 w-full max-w-xs" /><Skeleton className="h-10 w-40" /></div>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-t border-border pt-4">
          <Skeleton className="size-11 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div>
          <Skeleton className="hidden h-6 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

function Metrics() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => <div key={i} className={`${panel} grid gap-3`}><Skeleton className="h-3 w-1/2" /><Skeleton className="h-9 w-24" /><Skeleton className="h-3 w-2/3" /></div>)}
    </div>
  );
}

function Skeletons({ layout }: { layout: LoadingLayout }) {
  switch (layout) {
    case 'overview':
      return <div className="grid gap-5"><Metrics /><div className="grid gap-5 lg:grid-cols-2"><div className={`${panel} grid gap-4`}><Skeleton className="h-5 w-40" /><Skeleton className="h-24" /><Skeleton className="h-16" /></div><div className={`${panel} grid gap-4`}><Skeleton className="h-5 w-48" /><Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" /></div></div></div>;
    case 'chart':
      return <div className="grid gap-5"><div className="flex gap-3"><Skeleton className="h-11 w-48" /><Skeleton className="h-11 w-40" /></div><Metrics /><div className="grid gap-5 lg:grid-cols-[2fr_1fr]"><div className={`${panel} grid gap-4`}><Skeleton className="h-5 w-48" /><Skeleton className="h-64" /></div><div className={`${panel} grid gap-3`}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-8" />)}</div></div></div>;
    case 'cards':
      return <div className="grid gap-5 lg:grid-cols-2">{[0, 1].map((i) => <div key={i} className={`${panel} grid content-start gap-4`}><div className="flex items-center gap-3"><Skeleton className="size-11 rounded-xl" /><Skeleton className="h-5 w-40" /></div><Skeleton className="h-28" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-12" /></div>)}</div>;
    case 'form':
      return <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]"><div className={`${panel} grid justify-items-start gap-4`}><Skeleton className="size-16 rounded-full" /><Skeleton className="h-5 w-40" /><Skeleton className="h-4 w-56" /><Skeleton className="h-4 w-48" /></div><div className={`${panel} grid gap-4`}><Skeleton className="h-5 w-56" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-11 w-32" /></div></div>;
    case 'detail':
      return <div className="grid gap-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-12" /><Skeleton className="h-12" /><Skeleton className="h-24" /></div>;
    case 'table':
      return <div className={`${panel} grid gap-3`}><Skeleton className="h-10 w-full max-w-xs" />{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-11" />)}</div>;
    default:
      return <Rows />;
  }
}

export function PageLoading({ layout = 'list', label = 'Loading' }: { layout?: LoadingLayout; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="grid gap-5 py-1">
      <div className="inline-flex items-center gap-3 text-sm font-semibold text-muted"><Spinner className="size-4" label={label} />{label}</div>
      <Skeletons layout={layout} />
    </div>
  );
}
