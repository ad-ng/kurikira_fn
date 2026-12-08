import { Fragment } from 'react';
import { cn } from '../../lib/utils';

export type Crumb = { label: string; onSelect?: () => void };

/** In-page breadcrumb trail (lives at the top of the page content, not in the header). */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 p-0 text-[15px]">
        {crumbs.map((crumb, i) => {
          const last = i === crumbs.length - 1;
          return (
            <Fragment key={`${crumb.label}-${i}`}>
              {i > 0 && <li aria-hidden="true" className="text-muted">/</li>}
              <li>
                {last || !crumb.onSelect
                  ? <span aria-current={last ? 'page' : undefined} className={cn(last ? 'font-extrabold tracking-tight' : 'font-semibold text-muted')}>{crumb.label}</span>
                  : <button type="button" onClick={crumb.onSelect} className="rounded-md font-semibold text-muted underline-offset-4 transition-colors hover:text-foreground hover:underline">{crumb.label}</button>}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
