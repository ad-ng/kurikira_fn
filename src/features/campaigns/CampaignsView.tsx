import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, BarChart3, CircleAlert, CircleCheck, Command, Instagram, Link2, MessageCircle, RefreshCw, Save, Settings2 } from 'lucide-react';
import { workspaceUrl, type WorkspaceRoute } from '../../app/workspace-route';
import { formatDate } from '../../shared/format-date';
import { instagramApi, type Account } from '../instagram/instagram-api';
import { ReelImage, ReelPicker } from '../instagram/ReelPicker';
import { QuestionFlowBuilder, questionText } from '../qualification/QuestionFlowBuilder';
import { campaignsApi, type Campaign } from './campaigns-api';
import { CampaignActions } from './CampaignActions';
import { PublicReplyField } from './PublicReplyField';
import { NewCampaignDialog } from './NewCampaignDialog';
import { Input } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { usePaged } from '../../lib/use-paged';

function CampaignEditor({ campaign, onSaved, onDeleted, billingRestricted }: { campaign: Campaign; onSaved: () => Promise<void>; onDeleted: () => void; billingRestricted: boolean; }) {
  const [draft, setDraft] = useState({ mediaId: campaign.mediaId, keyword: campaign.keyword, replyText: campaign.replyText, publicReplyText: campaign.publicReplyText || '', qualificationFlow: campaign.qualificationFlow || null, demoLink: campaign.demoLink, active: campaign.active });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  useEffect(() => setDraft({ mediaId: campaign.mediaId, keyword: campaign.keyword, replyText: campaign.replyText, publicReplyText: campaign.publicReplyText || '', qualificationFlow: campaign.qualificationFlow || null, demoLink: campaign.demoLink, active: campaign.active }), [campaign.id]);
  const dirty = Object.keys(draft).some((key) => key === 'qualificationFlow' ? JSON.stringify(draft.qualificationFlow) !== JSON.stringify(campaign.qualificationFlow || null) : draft[key as keyof typeof draft] !== (key === 'publicReplyText' ? campaign.publicReplyText || '' : campaign[key as keyof Campaign]));
  async function save(event?: FormEvent) {
    event?.preventDefault(); setSaving(true); setError(''); setNotice('');
    try { const updated = await campaignsApi.updateCampaign(campaign.id, { ...draft, publicReplyText: draft.publicReplyText.trim() || null }); setDraft({ mediaId: updated.mediaId, keyword: updated.keyword, replyText: updated.replyText, publicReplyText: updated.publicReplyText || '', qualificationFlow: updated.qualificationFlow || null, demoLink: updated.demoLink, active: updated.active }); await onSaved(); setNotice('Campaign changes saved.'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to save campaign.'); }
    finally { setSaving(false); }
  }
  return <form className="campaign-form" onSubmit={save}><div className="form-intro"><div><p className="section-kicker">CAMPAIGN SETTINGS</p><h2>Make every reply count.</h2><p>Choose the Reel, the word to listen for, and the first message your audience receives.</p></div><CampaignActions resumeRestricted={billingRestricted} campaign={campaign} disabled={saving} onSaved={onSaved} onDeleted={onDeleted} onNotice={setNotice} onStatusChanged={(active) => setDraft((current) => ({ ...current, active }))} /></div><ReelPicker id="media-id" label="Instagram Reel" accountId={campaign.accountId} value={draft.mediaId} onChange={(mediaId) => setDraft((current) => ({ ...current, mediaId }))} /><div className="form-grid"><div className="field"><label htmlFor="keyword">Trigger keyword</label><div className="input-icon"><Command size={18} /><input id="keyword" value={draft.keyword} onChange={(event) => setDraft({ ...draft, keyword: event.target.value })} placeholder="CHATBOT" required /></div><small>Matched as a whole word, regardless of letter case.</small></div><div className="field full"><label htmlFor="reply-text">Private reply text</label><textarea id="reply-text" rows={4} value={draft.replyText} onChange={(event) => setDraft({ ...draft, replyText: event.target.value })} required /><small>{draft.qualificationFlow ? 'The first question is added to this message. An optional link is included in this opening reply.' : 'An optional link can be included in this opening reply.'}</small></div><div className="field full"><label htmlFor="demo-link">Link (optional)</label><div className="input-icon"><Link2 size={18} /><input id="demo-link" type="url" value={draft.demoLink} onChange={(event) => setDraft({ ...draft, demoLink: event.target.value })} placeholder="https://example.com/demo" /></div><small>Leave blank when your campaign does not need a link.</small></div></div><div className="preview-box"><div className="preview-label"><span>MESSAGE PREVIEW</span><MessageCircle size={17} /></div><div className="preview-bubble">{draft.replyText || 'Your reply text'}{draft.demoLink.trim() && <> <span>{draft.demoLink.trim()}</span></>}{draft.qualificationFlow?.questions[0] && '\n\n' + questionText(draft.qualificationFlow.questions[0])}</div><p>This is the private message sent after a matching comment.</p></div><QuestionFlowBuilder accountId={campaign.accountId} value={draft.qualificationFlow} onChange={(qualificationFlow) => setDraft((current) => ({ ...current, qualificationFlow }))} /><PublicReplyField value={draft.publicReplyText} onChange={(publicReplyText) => setDraft((current) => ({ ...current, publicReplyText }))} />{error && <div className="form-error"><CircleAlert size={16} />{error}</div>}{notice && <div className="form-success"><CircleCheck size={16} />{notice}</div>}<div className="form-actions"><span>{dirty ? 'Unsaved changes' : 'All changes saved'}</span><button className="primary-button" disabled={!dirty || saving} type="submit">{saving ? <RefreshCw size={17} className="spin" /> : <Save size={17} />} Save changes</button></div></form>;
}

function PendingAccount({ onSaved }: { onSaved: () => Promise<void> }) {
  const [accountId, setAccountId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  async function complete(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try { await instagramApi.completeInstagram(accountId.trim()); await onSaved(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not verify this account'); }
    finally { setSaving(false); }
  }
  return <form className="panel editor-panel campaign-form" onSubmit={complete}><p className="section-kicker">ONE MORE STEP</p><h2>Confirm your Instagram account</h2><p>Meta granted access but did not include an account list. Enter the numeric professional account ID shown under your Instagram account in Meta’s API setup. We verify this ID with the token you just granted before connecting it.</p><div className="field"><label htmlFor="connect-account-id">Instagram professional account ID</label><input id="connect-account-id" inputMode="numeric" pattern="[0-9]{8,30}" value={accountId} onChange={(event) => setAccountId(event.target.value)} placeholder="17841454090031131" required /></div>{error && <div className="form-error">{error}</div>}<div className="form-actions"><span>Only an account Meta granted can be connected.</span><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Verifying...' : 'Finish connection'}</button></div></form>;
}

export function CampaignsView({ campaigns, accounts, needsAccountId, onSaved, route, onNavigate, billingRestricted }: {
  campaigns: Campaign[];
  accounts: Account[];
  needsAccountId: boolean;
  onSaved: () => Promise<void>;
  route: WorkspaceRoute;
  onNavigate: (route: WorkspaceRoute, replace?: boolean) => void;
  billingRestricted: boolean;
}) {
  const [connectError, setConnectError] = useState('');
  const [listSearch, setListSearch] = useState('');
  const [listStatus, setListStatus] = useState<'all' | 'active' | 'paused'>('all');
  const filteredCampaigns = useMemo(() => campaigns.filter(item => (listStatus === 'all' || (listStatus === 'active') === item.active) && (!listSearch.trim() || `${item.keyword} ${item.mediaId} ${item.replyText}`.toLowerCase().includes(listSearch.trim().toLowerCase()))), [campaigns, listSearch, listStatus]);
  const pagedCampaigns = usePaged(filteredCampaigns, 6, `${listSearch}|${listStatus}`);
  const [statusNotice, setStatusNotice] = useState('');
  const current = campaigns.find((campaign) => campaign.id === route.campaignId);
  const isDetail = Boolean(route.campaignId);
  const [disconnecting, setDisconnecting] = useState<string | null>(null);
  const connectedAccounts = accounts.filter(account => !account.connectionStatus || account.connectionStatus === 'connected');
  async function disconnect(account: Account) {
    const name = account.username ? `@${account.username}` : account.id;
    if (!window.confirm(`Disconnect ${name}? Pending replies and questionnaires will stop and campaigns will be paused. Replies already sent or in progress may still be delivered. Campaign and lead history will be kept.`)) return;
    setDisconnecting(account.id);
    setConnectError('');
    try {
      await instagramApi.disconnectInstagram(account.id);
      setStatusNotice(`${name} was disconnected. Campaign and lead history is still available.`);
      await onSaved();
    } catch (cause) {
      setConnectError(cause instanceof Error ? cause.message : 'Could not disconnect Instagram.');
    } finally { setDisconnecting(null); }
  }
  const backToList = () => onNavigate({ view: 'campaigns' });
  const accountLabel = (accountId: string) => {
    const account = accounts.find((item) => item.id === accountId);
    return account?.username ? `@${account.username}` : accountId;
  };
  async function connect() { try { const { url } = await instagramApi.connectUrl(); window.location.assign(url); } catch (cause) { setConnectError(cause instanceof Error ? cause.message : 'Could not start Instagram connection'); } }
  return <>
    {isDetail && <button className="subtle-button campaign-back" onClick={backToList}><ArrowLeft size={16} /> Back to campaigns</button>}
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> AUTOMATION SETUP</div>
        <h1>{route.campaignId ? current?.keyword || 'Campaign not found' : 'Your campaigns'}<span className="heading-dot">.</span></h1>
        <p>{current ? `Instagram account ${accountLabel(current.accountId)} · Created ${formatDate(current.createdAt, false)}` : 'Choose a campaign to view and manage its settings.'}</p>
      </div>
      {current && !route.creating && <button className="campaign-status-button" onClick={() => onNavigate({ view: 'analytics', campaignId: current.id })}><BarChart3 size={17} />View analytics</button>}
      {!isDetail && <div className="campaign-heading-actions"><button className="subtle-button" onClick={() => void connect()}><Instagram size={18} /> Connect Instagram</button>{connectedAccounts.length > 0 && !billingRestricted && <button className="primary-button" onClick={() => onNavigate({ view: 'campaigns', creating: true })}>+ New campaign</button>}</div>}
    </div>
    {connectError && <div className="form-error">{connectError}</div>}
    {statusNotice && <div className="form-success" role="status">{statusNotice}</div>}
    {!isDetail && accounts.length > 0 && <section className="panel campaign-list" aria-label="Instagram connections">
      <div className="campaign-list-heading"><h2>Instagram connections</h2></div>
      <ul>{accounts.map(account => <li key={account.id} className="campaign-list-row">
        <div className="campaign-list-item"><div className="campaign-list-copy">
          <strong>{accountLabel(account.id)}</strong>
          <span>{account.connectionStatus === 'disconnected' ? 'Disconnected' : account.connectionStatus === 'reconnect_required' ? 'Reconnect required' : account.blockedCapabilities?.length ? 'Permissions need attention' : 'Connected'}</span>
        </div></div>
        <div className="campaign-list-action">{(account.connectionStatus && account.connectionStatus !== 'connected' || !!account.blockedCapabilities?.length) && <button type="button" className="subtle-button" onClick={() => void connect()}>Reconnect</button>}
          {account.connectionStatus !== 'disconnected' && <button type="button" className="subtle-button" disabled={!!disconnecting} onClick={() => void disconnect(account)}>{disconnecting === account.id ? 'Disconnecting…' : 'Disconnect'}</button>}
        </div>
      </li>)}</ul>
    </section>}
    {needsAccountId && <PendingAccount onSaved={onSaved} />}
    {route.campaignId ? current ? <div className="panel editor-panel"><CampaignEditor key={current.id} campaign={current} billingRestricted={billingRestricted} onSaved={onSaved} onDeleted={() => { setStatusNotice(`${current.keyword}: campaign deleted.`); onNavigate({ view: 'campaigns' }, true); }} /></div> : <div className="panel empty-state"><strong>Campaign not found</strong><p>This campaign may no longer be available in your workspace.</p><button className="subtle-button" onClick={backToList}>View all campaigns <ArrowRight size={16} /></button></div>
      : campaigns.length ? <section className="panel campaign-list" aria-label="Campaign list">
        <div className="campaign-list-heading"><h2>All campaigns</h2><span>{campaigns.length} {campaigns.length === 1 ? 'campaign' : 'campaigns'} | {campaigns.filter((campaign) => campaign.active).length} active</span></div>
        <div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={listStatus} onValueChange={value => setListStatus(value as typeof listStatus)}>
            <TabsList aria-label="Filter campaigns by status">
              <TabsTrigger value="all">All ({campaigns.length})</TabsTrigger>
              <TabsTrigger value="active">Active ({campaigns.filter(item => item.active).length})</TabsTrigger>
              <TabsTrigger value="paused">Paused ({campaigns.filter(item => !item.active).length})</TabsTrigger>
            </TabsList>
          </Tabs>
          <Input aria-label="Search campaigns" placeholder="Search keyword, Reel, or reply" value={listSearch} onChange={event => setListSearch(event.target.value)} className="h-10 sm:max-w-xs" />
        </div>
        {pagedCampaigns.total === 0 && <div className="empty-state"><strong>No campaigns match</strong><p>Try a different keyword or status.</p><button className="subtle-button" onClick={() => { setListSearch(''); setListStatus('all'); }}>Clear filters</button></div>}
        <ul>{pagedCampaigns.rows.map((campaign) => <li key={campaign.id} className="campaign-list-row"><a className="campaign-list-item" href={workspaceUrl({ view: 'campaigns', campaignId: campaign.id })} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id }); }}>
          <ReelImage reel={campaign.mediaPreview ?? undefined} className="campaign-list-thumbnail" alt={`Reel preview for ${campaign.keyword}`} />
          <div className="campaign-list-copy"><strong>{campaign.keyword}</strong><span>{accountLabel(campaign.accountId)} · Reel {campaign.mediaId}</span><p>{campaign.replyText}</p></div>
          <div className="campaign-list-meta"><span className={`feature-state ${campaign.active ? '' : 'paused'}`}><span />{campaign.active ? 'Active' : 'Paused'}</span><small>Created {formatDate(campaign.createdAt, false)}</small></div>
          <ArrowRight size={19} className="campaign-list-arrow" />
        </a><div className="campaign-list-action"><CampaignActions campaign={campaign} resumeRestricted={billingRestricted} onSaved={onSaved} onDeleted={() => { }} onNotice={setStatusNotice} /></div></li>)}</ul>
        <Pagination page={pagedCampaigns.page} pageCount={pagedCampaigns.pageCount} total={pagedCampaigns.total} pageSize={pagedCampaigns.pageSize} noun="campaigns" onPage={pagedCampaigns.setPage} />
      </section> : <div className="panel empty-state"><div className="empty-icon"><Settings2 size={25} /></div><strong>{accounts.length ? 'No campaigns yet' : 'Connect your Instagram account'}</strong><p>{accounts.length ? 'Create your first campaign to turn Reel comments into private replies.' : 'Connect your professional account, then choose a Reel for your first campaign.'}</p>{accounts.length ? !billingRestricted && <button className="primary-button" onClick={() => onNavigate({ view: 'campaigns', creating: true })}>+ New campaign</button> : !needsAccountId && <button className="primary-button" onClick={() => void connect()}>Connect Instagram</button>}</div>}
    {route.creating && (billingRestricted
      ? <section className="panel billing-panel"><p>Subscription access is required to create a campaign.</p><button className="primary-button" onClick={() => onNavigate({ view: 'billing' })}>Open billing</button></section>
      : connectedAccounts.length > 0
        ? <NewCampaignDialog accounts={connectedAccounts} onClose={backToList} onCreated={async (campaign) => { await onSaved(); onNavigate({ view: 'campaigns', campaignId: campaign.id }, true); }} />
        : <div className="panel empty-state"><strong>Connect your Instagram account</strong><p>Connect an account before creating a campaign.</p><button className="primary-button" onClick={() => void connect()}>Connect Instagram</button></div>)}
  </>;
}
