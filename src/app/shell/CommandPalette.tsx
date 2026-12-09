import { useEffect, type ReactNode } from 'react';
import { Command } from 'cmdk';
import { useTheme } from 'next-themes';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import type { Campaign } from '../../features/campaigns/campaigns-api';
import type { User } from '../../features/auth/auth-api';
import type { View, WorkspaceRoute } from '../workspace-route';
import { navItems } from './nav-config';

const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform);
export const SHORTCUT_LABEL = isMac ? '⌘ K' : 'Ctrl K';

export function useCommandShortcut(toggle: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) { event.preventDefault(); toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);
}

const itemClass = 'flex min-h-12 cursor-pointer select-none items-center justify-between gap-3 rounded-xl px-3 text-base font-semibold outline-none data-[selected=true]:bg-raised';
const groupClass = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-widest [&_[cmdk-group-heading]]:text-muted';

function Hint({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-border bg-raised px-1.5 py-0.5 text-xs font-bold text-muted">{children}</kbd>;
}

export function CommandPalette({ open, onOpenChange, user, campaigns, onView, onNavigate, onLogout, onToggleSidebar, onRefresh }: {
  open: boolean; onOpenChange: (open: boolean) => void; user: User | null; campaigns: Campaign[];
  onView: (view: View) => void; onNavigate: (route: WorkspaceRoute) => void; onLogout: () => void; onToggleSidebar: () => void; onRefresh: () => void;
}) {
  const { setTheme } = useTheme();
  const run = (action: () => void) => () => { onOpenChange(false); action(); };
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <div className="ws" style={{ display: 'contents' }}>
          <DialogPrimitive.Overlay className="fixed inset-0 z-[80] bg-foreground/35 backdrop-blur-md backdrop-saturate-150 data-[state=open]:animate-[fade-in_150ms_ease-out] motion-reduce:animate-none" />
          <DialogPrimitive.Content aria-label="Command palette" className="fixed inset-x-3 top-[12dvh] z-[90] mx-auto w-auto max-w-2xl overflow-hidden rounded-[1.5rem] border border-border/70 bg-surface/85 text-foreground outline-none backdrop-blur-2xl backdrop-saturate-150 data-[state=open]:animate-[dialog-in_160ms_ease-out] motion-reduce:animate-none">
            <DialogPrimitive.Title className="sr-only">Search the workspace</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Type to find a page, campaign or action, then press Enter.</DialogPrimitive.Description>
            <Command loop label="Search the workspace">
              <div className="flex items-center gap-3 border-b border-border px-5">
                <Command.Input autoFocus placeholder="Search pages, campaigns, actions" className="h-16 min-w-0 flex-1 bg-transparent text-lg font-semibold text-foreground outline-none placeholder:text-muted" style={{ border: 0, borderRadius: 0, background: 'transparent' }} />
                <Hint>Esc</Hint>
              </div>
              <Command.List className="max-h-[min(26rem,55dvh)] overflow-y-auto p-2">
                <Command.Empty className="px-4 py-10 text-center text-base text-muted">No results. Try a page name or a campaign keyword.</Command.Empty>
                <Command.Group heading="Pages" className={groupClass}>
                  {navItems(user).map(item => <Command.Item key={item.id} value={`page ${item.label}`} onSelect={run(() => onView(item.id))} className={itemClass}>{item.label}<span className="text-sm font-normal text-muted">Go to page</span></Command.Item>)}
                </Command.Group>
                <Command.Group heading="Actions" className={groupClass}>
                  <Command.Item value="action new campaign create" onSelect={run(() => onNavigate({ view: 'campaigns', creating: true }))} className={itemClass}>New campaign</Command.Item>
                  <Command.Item value="action light theme" onSelect={run(() => setTheme('light'))} className={itemClass}>Switch to light theme</Command.Item>
                  <Command.Item value="action dark theme" onSelect={run(() => setTheme('dark'))} className={itemClass}>Switch to dark theme</Command.Item>
                  <Command.Item value="action system theme auto" onSelect={run(() => setTheme('system'))} className={itemClass}>Use system theme</Command.Item>
                  <Command.Item value="action refresh reload data" onSelect={run(onRefresh)} className={itemClass}>Refresh this page</Command.Item>
                  <Command.Item value="action collapse expand sidebar toggle" onSelect={run(onToggleSidebar)} className={itemClass}>Collapse or expand sidebar</Command.Item>
                  <Command.Item value="action log out sign out" onSelect={run(onLogout)} className={`${itemClass} text-danger`}>Log out</Command.Item>
                </Command.Group>
                {campaigns.length > 0 && (
                  <Command.Group heading="Campaigns" className={groupClass}>
                    {campaigns.map(item => (
                      <Command.Item key={item.id} value={`campaign ${item.keyword} ${item.mediaId} ${item.replyText}`} onSelect={run(() => onNavigate({ view: 'campaigns', campaignId: item.id }))} className={itemClass}>
                        <span className="min-w-0 truncate">{item.keyword}<span className="ml-2 font-normal text-muted">Reel {item.mediaId}</span></span>
                        <span className="text-sm font-normal text-muted">{item.active ? 'Active' : 'Paused'}</span>
                      </Command.Item>
                    ))}
                  </Command.Group>
                )}
              </Command.List>
              <div className="flex items-center gap-4 border-t border-border bg-raised px-5 py-3 text-sm text-muted">
                <span className="flex items-center gap-1.5"><Hint>↑</Hint><Hint>↓</Hint> Move</span>
                <span className="flex items-center gap-1.5"><Hint>Enter</Hint> Open</span>
              </div>
            </Command>
          </DialogPrimitive.Content>
        </div>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
