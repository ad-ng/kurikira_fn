import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Wordmark } from '../../shared/Brand';
import { Button } from '../../components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetOverlay, SheetPortal, SheetTitle, SheetTrigger } from '../../components/ui/sheet';
import { ThemeMenu } from '../../components/theme/ThemeMenu';
import type { SessionState } from '../../features/auth/use-session';
import { AccountMenu } from './AccountMenu';

export const NAV_LINKS = [
  { href: '#how', label: 'How it works' },
  { href: '#controls', label: 'Controls' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Support' },
  { href: '/affiliates', label: 'Affiliates' },
] as const;

const ease = [0.2, 0.8, 0.2, 1] as const;

export function FloatingNav({ session, home = true }: { session: SessionState; home?: boolean }) {
  const links = NAV_LINKS.map(link => ({
    ...link,
    href: !home && link.href.startsWith('#') ? `/${link.href}` : link.href,
  }));
  const [hovered, setHovered] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <header className="fixed inset-x-0 top-3 z-50 sm:top-5">
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
        <div className="flex h-14 w-full items-center justify-between gap-3 rounded-full border border-border bg-nav py-2 pl-5 pr-2 backdrop-blur-md sm:h-16 sm:pl-6">
          <a href="/" aria-label="Kurikira home" className="shrink-0 text-foreground">
            <Wordmark className="text-xl" markClassName="h-6" />
          </a>

          <nav aria-label="Site navigation" className="hidden items-center lg:flex" onMouseLeave={() => setHovered(null)}>
            {links.map(({ href, label }) => (
              <a
                key={href}
                href={href}
                onMouseEnter={() => setHovered(href)}
                onFocus={() => setHovered(href)}
                onBlur={() => setHovered(null)}
                className="relative rounded-full px-4 py-2 text-sm font-semibold tracking-tight text-foreground"
              >
                {hovered === href && (
                  <motion.span layoutId="nav-hover" className="absolute inset-0 -z-10 rounded-full bg-raised" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />
                )}
                {label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeMenu className="size-10" />
            <AccountMenu session={session} />

            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="secondary" size="sm" className="lg:hidden" aria-label="Open menu">Menu</Button>
              </SheetTrigger>
              <AnimatePresence>
                {open && (
                  <SheetPortal>
                    <SheetOverlay asChild forceMount>
                      <motion.div
                        className="fixed inset-0 z-[60] bg-foreground/35 backdrop-blur-md"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.25 }}
                      />
                    </SheetOverlay>
                    <SheetContent asChild forceMount>
                      <motion.div
                        className="fixed inset-x-5 top-3 z-[70] mx-auto max-w-xl rounded-[1.75rem] border border-border bg-surface p-6 text-foreground outline-none sm:inset-x-8 sm:top-5"
                        style={{ transformOrigin: 'top center' }}
                        initial={{ opacity: 0, y: -20, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease } }}
                        exit={{ opacity: 0, y: -16, scale: 0.98, transition: { duration: 0.25, ease: 'easeIn' } }}
                      >
                        <div className="mb-4 flex items-center justify-between">
                          <SheetTitle asChild>
                            <span className="text-foreground"><Wordmark className="text-xl" markClassName="h-6" /></span>
                          </SheetTitle>
                          <SheetClose asChild><Button variant="ghost" size="sm">Close</Button></SheetClose>
                        </div>
                        <SheetDescription className="sr-only">Site navigation and theme settings</SheetDescription>
                        <nav aria-label="Mobile navigation" className="flex flex-col">
                          {links.map(({ href, label }, i) => (
                            <SheetClose asChild key={href}>
                              <motion.a
                                href={href}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0, transition: { delay: 0.08 + i * 0.05, duration: 0.35, ease } }}
                                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                                className="border-b border-border py-4 text-3xl font-extrabold tracking-tighter text-foreground active:text-accent"
                              >
                                {label}
                              </motion.a>
                            </SheetClose>
                          ))}
                        </nav>
                        <div className="mt-6 flex flex-col gap-4">
                          {session.status === 'signed-in' ? (
                            <>
                              <Button asChild size="lg" className="w-full"><a href="/app">Workspace</a></Button>
                              <SheetClose asChild><Button type="button" variant="secondary" size="lg" className="w-full" onClick={() => void session.logout()}>Log out</Button></SheetClose>
                            </>
                          ) : <Button asChild size="lg" className="w-full"><a href="/app">Open workspace</a></Button>}
                        </div>
                      </motion.div>
                    </SheetContent>
                  </SheetPortal>
                )}
              </AnimatePresence>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
}
