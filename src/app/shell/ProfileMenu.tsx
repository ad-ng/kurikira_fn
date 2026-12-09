import { LogOut, UserCog } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import type { User } from '../../features/auth/auth-api';
import type { View } from '../workspace-route';

export function ProfileMenu({ user, onView, onLogout }: { user: User | null; onView: (view: View) => void; onLogout: () => void }) {
  const initial = user?.email?.[0]?.toUpperCase() || 'U';
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Open account menu" className="group inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface pl-1 pr-3 text-foreground transition-colors hover:bg-raised">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-sm font-extrabold text-primary-fg">{initial}</span>
          <span aria-hidden="true" className="mb-0.5 size-2 rotate-45 border-b-2 border-r-2 border-current transition-transform group-data-[state=open]:-rotate-135 group-data-[state=open]:mb-0 group-data-[state=open]:mt-1" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-72">
        <div className="px-3 py-2.5">
          <p className="m-0 truncate font-extrabold tracking-tight">{user?.email || 'Your account'}</p>
          <p className="m-0 text-sm text-muted">{user?.role === 'ADMIN' ? 'Administrator' : 'Client account'}</p>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onView('profile')}><UserCog size={18} aria-hidden="true" />Account settings</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={onLogout}><LogOut size={18} aria-hidden="true" />Log out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
