import { SiteProviders } from '../../components/theme/ThemeProvider';
import { Spinner } from '../../components/ui/spinner';
import { BrandMark } from '../../shared/Brand';

/** Shown while the session is being resolved. Solid surface, brand mark, wordmark, spinner. */
export function AuthSplash() {
  return (
    <SiteProviders>
      <div className="site grid min-h-dvh place-items-center bg-background px-5 text-foreground">
        <div role="status" aria-live="polite" className="flex flex-col items-center gap-6 text-center">
          <div className="grid size-24 place-items-center rounded-[1.75rem] border border-border bg-surface">
            <BrandMark className="h-10" />
          </div>
          <p className="text-3xl font-extrabold tracking-tighter">Kurikira</p>
          <div className="flex items-center gap-3 text-muted">
            <Spinner className="size-4" label="Loading" />
            <span className="text-sm font-semibold">Opening your workspace…</span>
          </div>
        </div>
      </div>
    </SiteProviders>
  );
}
