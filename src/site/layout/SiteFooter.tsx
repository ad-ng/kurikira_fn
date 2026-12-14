import { Wordmark } from '../../shared/Brand';
import { COMPANY_URL } from '../constants';

export function SiteFooter() {
  return (
    <footer className="bg-inverse text-inverse-fg">
      <div className="mx-auto w-full max-w-7xl px-5 pb-8 pt-16 sm:px-8 sm:pt-24">
        <div className="flex flex-col justify-between gap-10 sm:flex-row sm:items-end">
          <div>
            <Wordmark className="text-3xl" markClassName="h-9" />
            <p className="mt-6 max-w-sm text-2xl font-bold leading-snug tracking-tight">
              From the first comment<br />to the next conversation.
            </p>
          </div>
          <a href="#top" className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
            Back to top ↑
          </a>
        </div>
        <div className="mt-14 flex flex-col gap-4 border-t border-inverse-border pt-6 text-sm text-inverse-muted md:flex-row md:items-center md:justify-between">
          <span>© {new Date().getFullYear()} NGOGA Digitals</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-1">
            {[
              { href: '/#contact', label: 'Support' },
              { href: '/integrations/', label: 'AI integrations' },
              { href: '/affiliates', label: 'Affiliate program' },
              { href: COMPANY_URL, label: 'NGOGA Digitals ↗', external: true },
              { href: '/privacy/', label: 'Privacy policy' },
              { href: '/terms/', label: 'Terms & conditions' },
              { href: '/data-deletion/', label: 'Data deletion' },
            ].map(({ href, label, external }) => (
              <a key={href} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="inline-flex min-h-11 items-center hover:text-inverse-fg">
                {label}
              </a>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
