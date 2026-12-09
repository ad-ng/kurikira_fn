import type { ReactNode } from 'react';
import { SiteProviders } from '../../components/theme/ThemeProvider';
import { ThemeToggle } from '../../components/theme/ThemeToggle';
import { Button } from '../../components/ui/button';
import { Wordmark } from '../../shared/Brand';
import { AuthShowcase } from './AuthShowcase';

/**
 * Auth layout shell. ≥1024px: exactly one viewport tall (100dvh, page cannot scroll), two columns.
 * <1024px: single column, brand header + form, showcase hidden. The form column scrolls internally only if the viewport is very short.
 */
export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <SiteProviders>
      <div className="site grid min-h-dvh bg-background text-foreground lg:h-dvh lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:overflow-hidden">
        <AuthShowcase />
        <section className="flex min-h-dvh min-w-0 justify-center px-5 sm:px-8 lg:min-h-0 lg:overflow-y-auto">
          {/* One column shared by the top bar and the form, so Back / theme switch align exactly with the card edges. */}
          <div className="flex w-full max-w-md flex-col">
            <header className="flex items-center justify-between gap-3 py-4 lg:py-5">
              <Button asChild variant="secondary" size="sm"><a href="/">← Back to home</a></Button>
              <ThemeToggle id="auth" />
            </header>
            <div className="flex flex-1 flex-col justify-center pb-6">
              <a href="/" aria-label="Kurikira home" className="mb-6 inline-block self-start text-foreground lg:hidden"><Wordmark className="text-2xl" markClassName="h-7" /></a>
              {children}
            </div>
          </div>
        </section>
      </div>
    </SiteProviders>
  );
}
