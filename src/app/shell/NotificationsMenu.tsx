import { Bell } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { cn } from '../../lib/utils';
import type { NotificationInbox } from '../../features/notifications/Notifications';
import { timeAgo } from './time';

export function NotificationsMenu({ inbox, onOpenItem, onViewAll }: { inbox: NotificationInbox; onOpenItem: (href: string) => void; onViewAll: () => void }) {
  const recent = inbox.notifications.slice(0, 5);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label={`Notifications${inbox.unreadCount ? `, ${inbox.unreadCount} unread` : ''}`} className="relative inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors hover:bg-raised">
          <Bell size={18} aria-hidden="true" />
          {inbox.unreadCount > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-primary px-1 text-[11px] font-extrabold leading-5 text-primary-fg">{inbox.unreadCount > 9 ? '9+' : inbox.unreadCount}</span>}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[22rem] p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <p className="font-extrabold tracking-tight">Notifications</p>
          <Button variant="link" size="sm" className="h-auto text-xs" disabled={!inbox.unreadCount || inbox.busy} onClick={() => void inbox.readAll()}>Mark all read</Button>
        </div>
        {recent.length ? (
          <ul className="max-h-[min(28rem,60dvh)] overflow-y-auto p-2">
            {recent.map(item => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => { void inbox.read(item); onOpenItem(item.href); }}
                  className={cn('flex w-full gap-3 rounded-xl px-4 py-3 text-left transition-colors hover:bg-raised focus-visible:bg-raised', !item.readAt && 'bg-raised/60')}
                >
                  <span aria-hidden="true" className={cn('mt-2 size-2 shrink-0 rounded-full', item.readAt ? 'border border-border' : 'bg-primary')} />
                  <span className="min-w-0 flex-1">
                    <span className={cn('block truncate text-sm', item.readAt ? 'font-semibold text-muted' : 'font-extrabold')}>{item.title}</span>
                    <span className="mt-0.5 line-clamp-2 block text-sm leading-snug text-muted">{item.body}</span>
                    <span className="mt-1 block text-xs font-semibold text-muted">{timeAgo(item.createdAt)}{!item.readAt && <span className="text-accent"> · New</span>}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-6 py-10 text-center"><p className="font-bold">You are all caught up</p><p className="mt-1 text-sm text-muted">New leads and delivery alerts will show here.</p></div>
        )}
        <div className="border-t border-border p-2">
          <button type="button" onClick={onViewAll} className="flex h-10 w-full items-center justify-center rounded-xl text-sm font-bold text-accent transition-colors hover:bg-raised">View all notifications</button>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
