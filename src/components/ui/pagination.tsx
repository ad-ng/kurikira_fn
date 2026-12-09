import { Button } from './button';
import { cn } from '../../lib/utils';

function pageWindow(page: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const set = new Set([1, count, page - 1, page, page + 1].filter(n => n >= 1 && n <= count));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  sorted.forEach((n, i) => { if (i && n - sorted[i - 1] > 1) out.push('gap'); out.push(n); });
  return out;
}

export function Pagination({ page, pageCount, total, pageSize, noun = 'items', onPage, className }: { page: number; pageCount: number; total: number; pageSize: number; noun?: string; onPage: (page: number) => void; className?: string }) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <nav aria-label="Pagination" className={cn('flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row', className)}>
      <p className="text-sm text-muted" aria-live="polite">Showing <strong className="text-foreground">{from} to {to}</strong> of {total} {noun}</p>
      <div className="flex items-center gap-1">
        <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">Previous</Button>
        <div className="hidden items-center gap-1 sm:flex">
          {pageWindow(page, pageCount).map((n, i) => n === 'gap'
            ? <span key={`g${i}`} className="px-1 text-muted" aria-hidden="true">…</span>
            : <button key={n} type="button" onClick={() => onPage(n)} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`}
                className={cn('size-9 rounded-full text-sm font-bold transition-colors', n === page ? 'bg-foreground text-background' : 'text-foreground hover:bg-raised')}>{n}</button>)}
        </div>
        <span className="px-2 text-sm font-semibold sm:hidden">{page} / {pageCount}</span>
        <Button variant="ghost" size="sm" disabled={page >= pageCount} onClick={() => onPage(page + 1)} aria-label="Next page">Next</Button>
      </div>
    </nav>
  );
}
