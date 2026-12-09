import { LayoutDashboard, LogOut } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { Skeleton } from '../../components/ui/skeleton';
import type { SessionState } from '../../features/auth/use-session';

export function AccountMenu({ session, className }: { session: SessionState; className?: string }) {
  if (session.status === 'loading') return <Skeleton className="hidden h-9 w-36 rounded-full sm:block" />;
  if (session.status === 'signed-out') {
    return <Button asChild size="sm" className={className ?? 'hidden sm:inline-flex'}><a href="/app">Open workspace</a></Button>;
  }
  const email = session.user?.email ?? 'Your account';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Open account menu" className="group inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-border bg-surface pl-1 pr-3 text-foreground transition-colors hover:bg-raised data-[state=open]:bg-raised">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-fg">{email[0].toUpperCase()}</span>
          <span aria-hidden="true" className="mb-0.5 size-2 rotate-45 border-b-2 border-r-2 border-current transition-transform motion-reduce:transition-none group-data-[state=open]:mb-0 group-data-[state=open]:mt-1 group-data-[state=open]:-rotate-135" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64">
        <div className="px-3 py-2.5">
          <p className="m-0 truncate font-extrabold tracking-tight">{email}</p>
          <p className="m-0 text-sm text-muted">{session.user?.role === 'ADMIN' ? 'Administrator' : 'Client account'}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild><a href="/app" className="no-underline"><LayoutDashboard size={18} aria-hidden="true" />Workspace</a></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => void session.logout()}><LogOut size={18} aria-hidden="true" />Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
