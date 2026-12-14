import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, LogOut, Plug } from 'lucide-react';
import { Wordmark, BrandMark } from '../../shared/Brand';
import { cn } from '../../lib/utils';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../components/ui/tooltip';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetOverlay, SheetPortal, SheetTitle } from '../../components/ui/sheet';
import type { User } from '../../features/auth/auth-api';
import type { View } from '../workspace-route';
import type { BillingSummary } from '../../features/billing/billing-api';
import { navItems } from './nav-config';
import { SubscriptionProgress } from './SubscriptionProgress';

const STORE = 'kurikira-sidebar';
const EXPANDED = 264;
const COLLAPSED = 76;
const navItemClass = 'group relative flex h-12 w-full items-center gap-3 rounded-2xl px-3.5 text-base font-semibold tracking-tight transition-colors';
const inactiveNavItemClass = 'text-muted hover:bg-raised hover:text-foreground';

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try { const saved = localStorage.getItem(STORE); if (saved) return saved === '1'; } catch { /* storage unavailable */ }
    return window.innerWidth < 1280;
  });
  useEffect(() => { try { localStorage.setItem(STORE, collapsed ? '1' : '0'); } catch { /* storage unavailable */ } }, [collapsed]);
  return [collapsed, setCollapsed] as const;
}

function NavButton({ item, active, collapsed, onSelect }: { item: ReturnType<typeof navItems>[number]; active: boolean; collapsed: boolean; onSelect: () => void }) {
  const Icon = item.icon;
  const button = (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      aria-label={item.label}
      onClick={onSelect}
      className={cn(
        navItemClass,
        collapsed && 'justify-center px-0',
        active ? 'bg-foreground text-background' : inactiveNavItemClass,
      )}
    >
      <Icon size={19} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </button>
  );
  if (!collapsed) return button;
  return <Tooltip><TooltipTrigger asChild>{button}</TooltipTrigger><TooltipContent side="right">{item.label}</TooltipContent></Tooltip>;
}

function NavList({ view, user, collapsed, onView }: { view: View; user: User | null; collapsed: boolean; onView: (view: View) => void }) {
  const integrationsLink = (
    <a
      href="/integrations/"
      target="_blank"
      rel="noopener"
      aria-label="AI Integrations (opens in a new tab)"
      className={cn(navItemClass, inactiveNavItemClass, 'no-underline', collapsed && 'justify-center px-0')}
    >
      <Plug size={19} strokeWidth={1.9} className="shrink-0" aria-hidden="true" />
      {!collapsed && <>
        <span className="truncate">AI Integrations</span>
        <ArrowUpRight size={15} className="ml-auto shrink-0" aria-hidden="true" />
      </>}
    </a>
  );
  return (
    <nav aria-label="Main navigation" className="flex min-h-0 flex-col gap-1">
      {navItems(user).filter(item => item.id !== 'profile').map(item => <NavButton key={item.id} item={item} active={view === item.id} collapsed={collapsed} onSelect={() => onView(item.id)} />)}
      {collapsed ? <Tooltip><TooltipTrigger asChild>{integrationsLink}</TooltipTrigger><TooltipContent side="right">AI Integrations</TooltipContent></Tooltip> : integrationsLink}
    </nav>
  );
}

/** Account card + Log out pinned to the bottom of the rail. */
function SidebarAccount({ user, billing, collapsed, onBilling, onLogout }: { user: User | null; billing: BillingSummary | null; collapsed: boolean; onBilling: () => void; onLogout: () => void }) {
  const initial = user?.email?.[0]?.toUpperCase() || 'U';
  const logout = (
    <button type="button" onClick={onLogout} aria-label="Log out" className={cn('flex h-12 items-center gap-3 rounded-2xl text-base font-semibold text-danger transition-colors hover:bg-danger-surface', collapsed ? 'w-full justify-center' : 'w-full px-3.5')}>
      <LogOut size={19} strokeWidth={1.9} aria-hidden="true" className="shrink-0" />
      {!collapsed && <span>Log out</span>}
    </button>
  );
  return (
    <div className="flex shrink-0 flex-col gap-2 border-t border-border pt-3">
      <SubscriptionProgress billing={billing} collapsed={collapsed} onOpen={onBilling} />
      {!collapsed && (
        <div className="flex items-center gap-3 px-2 py-1">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-base font-extrabold text-primary-fg">{initial}</span>
          <span className="min-w-0"><span className="block truncate text-[15px] font-bold">{user?.email || 'Your workspace'}</span><span className="block text-sm text-muted">{user?.role === 'ADMIN' ? 'Administrator' : 'Client account'}</span></span>
        </div>
      )}
      {collapsed ? <Tooltip><TooltipTrigger asChild>{logout}</TooltipTrigger><TooltipContent side="right">Log out</TooltipContent></Tooltip> : logout}
    </div>
  );
}

/** Desktop rail (1024px and up). Fixed to the viewport height; never scrolls internally. Collapse control lives in the top bar. */
export function AppSidebar({ view, user, billing, collapsed, onView, onLogout }: { view: View; user: User | null; billing: BillingSummary | null; collapsed: boolean; onView: (view: View) => void; onLogout: () => void }) {
  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? COLLAPSED : EXPANDED }}
      transition={{ type: 'spring', stiffness: 380, damping: 38 }}
      aria-label="Workspace sidebar"
      className="sticky top-0 hidden h-dvh shrink-0 flex-col justify-between gap-3 overflow-hidden border-r border-border bg-surface px-3 py-4 lg:flex"
    >
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain">
        <a href="/" aria-label="Kurikira home" className={cn('flex h-10 items-center px-2 text-foreground no-underline', collapsed && 'justify-center px-0')}>
          {collapsed ? <BrandMark className="h-7" /> : <Wordmark className="text-xl" markClassName="h-7" />}
        </a>
        <div>
          <AnimatePresence initial={false}>
            {!collapsed && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mb-2 px-3.5 text-[13px] font-semibold uppercase tracking-widest text-muted">Workspace</motion.p>}
          </AnimatePresence>
          <NavList view={view} user={user} collapsed={collapsed} onView={onView} />
        </div>
      </div>
      <SidebarAccount user={user} billing={billing} collapsed={collapsed} onBilling={() => onView('billing')} onLogout={onLogout} />
    </motion.aside>
  );
}

export function MobileSidebar({ open, onOpenChange, view, user, billing, onView, onLogout }: { open: boolean; onOpenChange: (open: boolean) => void; view: View; user: User | null; billing: BillingSummary | null; onView: (view: View) => void; onLogout: () => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <SheetPortal>
            <SheetOverlay asChild forceMount>
              <motion.div className="ws fixed inset-0 z-[60] bg-foreground/35 backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} />
            </SheetOverlay>
            <SheetContent asChild forceMount>
              <motion.div
                className="ws fixed inset-y-0 left-0 z-[70] flex w-[min(20rem,calc(100vw-2.5rem))] flex-col justify-between overflow-hidden border-r border-border bg-surface p-4 text-foreground outline-none"
                initial={{ x: '-100%' }}
                animate={{ x: 0, transition: { type: 'spring', stiffness: 380, damping: 40 } }}
                exit={{ x: '-100%', transition: { duration: 0.2, ease: 'easeIn' } }}
              >
                <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain">
                  <div className="flex items-center justify-between">
                    <SheetTitle asChild><span className="px-2"><Wordmark className="text-xl" markClassName="h-7" /></span></SheetTitle>
                    <SheetClose className="h-9 rounded-full border border-border px-4 text-sm font-bold hover:bg-raised">Close</SheetClose>
                  </div>
                  <SheetDescription className="sr-only">Workspace navigation</SheetDescription>
                  <NavList view={view} user={user} collapsed={false} onView={next => { onView(next); onOpenChange(false); }} />
                </div>
                <SidebarAccount user={user} billing={billing} collapsed={false} onBilling={() => { onOpenChange(false); onView('billing'); }} onLogout={() => { onOpenChange(false); onLogout(); }} />
              </motion.div>
            </SheetContent>
          </SheetPortal>
        )}
      </AnimatePresence>
    </Sheet>
  );
}
