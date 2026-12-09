import { useEffect, useState } from 'react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { CircleAlert, CircleCheck, Plus, Search, ShieldCheck, UserRound } from 'lucide-react';
import { usersApi, type ManagedUser, type UserPage } from './users-api';
import type { User } from '../auth/auth-api';
import { ApiError } from '../../shared/http';
import { UserDialog } from './UserDialog';
import { Pagination } from '../../components/ui/pagination';

export function UserManagement({ currentUser, onSessionChanged, refreshKey }: { currentUser: User; onSessionChanged: () => Promise<void>; refreshKey: number }) {
  const [result, setResult] = useState<UserPage | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editor, setEditor] = useState<{ user: ManagedUser | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    const timer = setTimeout(() => {
      usersApi.users(search, page).then((data) => { if (!cancelled) setResult(data); }).catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'Could not load users.');
        if (cause instanceof ApiError && [401, 403].includes(cause.status)) void onSessionChanged().catch(() => {});
      }).finally(() => { if (!cancelled) setLoading(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [search, page, reload, refreshKey, onSessionChanged]);

  async function saved(message: string) {
    setNotice(message); setReload((key) => key + 1);
    try { await onSessionChanged(); } catch { /* The next workspace refresh will retry. */ }
  }
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> ADMINISTRATION</div><h1>Users &amp; clients<span className="heading-dot">.</span></h1><p>Give every client their own space. Keep access under control.</p></div><button className="primary-button" onClick={() => { setNotice(''); setEditor({ user: null }); }}><Plus size={17} /> Add user</button></div>
    <div className="admin-access-note"><ShieldCheck size={21} /><p><strong>You’re managing Kurikira as an administrator.</strong><span>Clients access their own workspace. Administrators can manage users across all workspaces.</span></p></div>
    {notice && <div className="form-success" role="status"><CircleCheck size={16} />{notice}</div>}
    {error && <div className="global-error" role="alert"><CircleAlert size={16} />{error}<button onClick={() => setReload((key) => key + 1)}>Try again</button></div>}
    <section className="panel users-panel" aria-label="User management" aria-busy={loading}>
      <div className="users-toolbar"><div><h2>All users</h2><span>{result ? `${result.total} ${search ? 'matching ' : ''}${result.total === 1 ? 'user' : 'users'}` : 'Loading users…'}</span></div><div className="search-wrap"><Search size={17} /><input aria-label="Search users" placeholder="Search email or client…" maxLength={100} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></div></div>
      {loading ? <PageLoading layout="table" label="Loading users" /> : result?.users.length ? <><div className="users-list-labels" aria-hidden="true"><span>USER</span><span>CLIENT WORKSPACE</span><span>ROLE &amp; ACCESS</span><span /></div><ul className="users-list">{result.users.map((user) => <li className="users-list-row" key={user.id}>
        <div className="managed-user"><div className="managed-user-avatar">{user.email[0].toUpperCase()}</div><div><strong>{user.email}{user.id === currentUser.id && <span className="user-self-tag">You</span>}</strong><small>Joined {new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Kigali', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(user.createdAt))}</small></div></div>
        <div className="managed-workspace"><small>Client workspace</small><strong>{user.client.name}</strong></div>
        <div className="managed-user-access"><span className={`user-role-badge ${user.role === 'ADMIN' ? 'admin' : ''}`}>{user.role === 'ADMIN' ? <ShieldCheck size={13} /> : <UserRound size={13} />}{user.role === 'ADMIN' ? 'Admin' : 'Client'}</span><span className={`user-access-status ${user.isActive ? '' : 'suspended'}`}><span />{user.isActive ? 'Active' : 'Suspended'}</span></div>
        <button className="campaign-status-button user-edit-button" aria-label={`Edit user ${user.email}`} onClick={() => { setNotice(''); setEditor({ user }); }}>Edit</button>
      </li>)}</ul></> : !error && <div className="empty-state"><strong>{search ? 'No matching users' : 'No users yet'}</strong><p>{search ? 'Try another email address or client name.' : 'Add a user to create their client workspace.'}</p></div>}
      {result && <Pagination page={page} pageCount={Math.max(1, Math.ceil(result.total / result.pageSize))} total={result.total} pageSize={result.pageSize} noun="users" onPage={setPage} />}
    </section>
    {editor && <UserDialog target={editor.user} currentUser={currentUser} onClose={() => setEditor(null)} onSaved={saved} />}
  </>;
}
