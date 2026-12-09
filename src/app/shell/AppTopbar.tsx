import { PanelLeft, PanelLeftClose, PanelLeftOpen, Search } from 'lucide-react';
import { ThemeMenu } from '../../components/theme/ThemeMenu';
import type { User } from '../../features/auth/auth-api';
import type { NotificationInbox } from '../../features/notifications/Notifications';
import type { View } from '../workspace-route';
import { SHORTCUT_LABEL } from './CommandPalette';
import { NotificationsMenu } from './NotificationsMenu';
import { ProfileMenu } from './ProfileMenu';

const iconButton = 'size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface transition-colors hover:bg-raised';

export function AppTopbar({ user, inbox, sidebarCollapsed, onMenu, onToggleSidebar, onSearch, onView, onOpenNotification, onLogout }: {
  user: User | null; inbox: NotificationInbox; sidebarCollapsed: boolean;
  onMenu: () => void; onToggleSidebar: () => void; onSearch: () => void; onView: (view: View) => void; onOpenNotification: (href: string) => void; onLogout: () => void;
}) {
  return (
    <header className="sticky top-0 z-40 flex h-[4.5rem] items-center justify-between gap-3 border-b border-border bg-nav px-4 backdrop-blur-md sm:px-6 lg:px-10">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <button type="button" onClick={onMenu} aria-label="Open navigation" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface transition-colors hover:bg-raised lg:hidden"><PanelLeft size={20} aria-hidden="true" /></button>
        <button type="button" onClick={onToggleSidebar} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!sidebarCollapsed} className={`${iconButton} hidden lg:inline-flex`}>
          {sidebarCollapsed ? <PanelLeftOpen size={20} aria-hidden="true" /> : <PanelLeftClose size={20} aria-hidden="true" />}
        </button>
        <button type="button" onClick={onSearch} aria-label="Search the workspace" className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-full border border-border bg-surface px-4 text-left text-base text-muted transition-colors hover:border-foreground sm:max-w-md sm:flex-none sm:basis-[28rem]">
          <Search size={18} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1 truncate">Search or jump to</span>
          <kbd className="hidden rounded-md border border-border bg-raised px-2 py-0.5 text-xs font-bold sm:inline">{SHORTCUT_LABEL}</kbd>
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <ThemeMenu />
        <NotificationsMenu inbox={inbox} onOpenItem={onOpenNotification} onViewAll={() => onView('notifications')} />
        <ProfileMenu user={user} onView={onView} onLogout={onLogout} />
      </div>
    </header>
  );
}
