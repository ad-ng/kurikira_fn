import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { ArrowLeft, ArrowRight, BarChart3, CircleAlert, CircleCheck, LayoutGrid, LayoutList, RefreshCw, Save, Settings2 } from 'lucide-react';
import { workspaceUrl, type WorkspaceRoute } from '../../app/workspace-route';
import { formatDate } from '../../shared/format-date';
import { instagramApi, type Account } from '../instagram/instagram-api';
import { PostImage, PostPicker } from '../instagram/PostPicker';
import type { PreviewMessage } from '../qualification/InstagramDmPreview';
import { campaignsApi, type Campaign } from './campaigns-api';
import { CampaignActions } from './CampaignActions';
import { CampaignTemplates } from './CampaignTemplates';
import { EditCampaignTemplate } from './CampaignTemplateDialogs';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { parseKeywords, validKeywords } from './CampaignKeywordsField';
import { CampaignTriggerField } from './CampaignTriggerField';
import { CampaignMessageWorkspace, CampaignReplyOptions } from './CampaignMessageWorkspace';
import { NewCampaignDialog } from './NewCampaignDialog';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { AccountConnections } from './AccountConnections';
import { usePostThumbnails } from './use-post-thumbnails';
import { CampaignCards } from './CampaignCards';
import { Pagination } from '../../components/ui/pagination';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { usePaged } from '../../lib/use-paged';

type Layout = 'list' | 'cards';
function useLayoutPreference() {
  const [layout, setLayout] = useState<Layout>(() => { try { return localStorage.getItem('kurikira-campaign-layout') === 'cards' ? 'cards' : 'list'; } catch { return 'list'; } });
  useEffect(() => { try { localStorage.setItem('kurikira-campaign-layout', layout); } catch { /* storage unavailable */ } }, [layout]);
  return [layout, setLayout] as const;
}

function campaignDraft(campaign: Campaign) {
  return {
    mediaId: campaign.mediaId,
    matchAnyComment: campaign.matchAnyComment ?? false,
    keywordText: campaign.matchAnyComment ? '' : [campaign.keyword, ...(campaign.additionalKeywords ?? [])].join(', '),
    replyText: campaign.replyText,
    publicReplyText: campaign.publicReplyText || '',
    qualificationFlow: campaign.qualificationFlow || null,
    demoLink: campaign.demoLink,
  };
}

function CampaignEditor({ campaign, username, onSaved, onDeleted, billingRestricted, onViewTemplate }: {
  campaign: Campaign;
  username?: string | null;
  onSaved: () => Promise<void>;
  onDeleted: () => void;
  billingRestricted: boolean;
  onViewTemplate: () => void;
}) {
  const [draft, setDraft] = useState(() => campaignDraft(campaign));
  const [initial, setInitial] = useState(() => campaignDraft(campaign));
  const [saving, setSaving] = useState(false);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [previewMessage, setPreviewMessage] = useState<PreviewMessage>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const words = parseKeywords(draft.keywordText);
  const triggerValid = draft.matchAnyComment || validKeywords(words);
  const modeChanged = draft.matchAnyComment !== initial.matchAnyComment;
  const dirty = JSON.stringify({ ...draft, keywordText: draft.matchAnyComment ? '' : draft.keywordText }) !== JSON.stringify(initial);
  async function save(event: FormEvent) {
    event.preventDefault();
    if (!dirty || !triggerValid) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const [keyword, ...additionalKeywords] = words;
      const updated = await campaignsApi.updateCampaign(campaign.id, {
        ...(draft.mediaId !== initial.mediaId && { mediaId: draft.mediaId }),
        ...(modeChanged && { matchAnyComment: draft.matchAnyComment }),
        ...(!draft.matchAnyComment && (modeChanged || draft.keywordText !== initial.keywordText) && { keyword, additionalKeywords }),
        ...(draft.replyText !== initial.replyText && { replyText: draft.replyText }),
        ...(draft.publicReplyText !== initial.publicReplyText && { publicReplyText: draft.publicReplyText.trim() || null }),
        ...(draft.demoLink !== initial.demoLink && { demoLink: draft.demoLink }),
        ...(JSON.stringify(draft.qualificationFlow) !== JSON.stringify(initial.qualificationFlow) && { qualificationFlow: draft.qualificationFlow }),
      });
      const next = campaignDraft(updated);
      setDraft(next);
      setInitial(next);
      await onSaved();
      setNotice('Campaign changes saved.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to save campaign.');
    } finally {
      setSaving(false);
    }
  }
  return <>
    <form className="campaign-form campaign-editor campaign-message-form" onSubmit={save}>
      <div className="campaign-editor-header">
        <h2>Campaign settings</h2>
        <CampaignActions resumeRestricted={billingRestricted} campaign={campaign} disabled={saving} onSaved={onSaved} onDeleted={onDeleted} onNotice={setNotice} />
      </div>

      <CampaignMessageWorkspace embedded preview={{
        message: draft.replyText, link: draft.demoLink, flow: draft.qualificationFlow, username, focusMessage: previewMessage,
      }} publicReply={draft.publicReplyText}>
        <section className="campaign-editor-section" aria-labelledby="campaign-trigger">
          <div className="campaign-editor-section-title">
            <div className="campaign-editor-section-heading">
              <h3 id="campaign-trigger">Comment trigger</h3>
              <p>Choose the post and the comments that start this campaign.</p>
            </div>
            {campaign.template && <Button type="button" variant="secondary" size="sm" onClick={onViewTemplate} className="min-w-0 max-w-full">
              <span className="truncate">From {campaign.template.name}</span>
            </Button>}
          </div>
          <PostPicker id="media-id" label="Instagram post" accountId={campaign.accountId} value={draft.mediaId}
            currentPost={campaign.mediaPreview?.id === draft.mediaId ? campaign.mediaPreview : undefined}
            onChange={mediaId => setDraft(current => ({ ...current, mediaId }))} />
          <CampaignTriggerField matchAnyComment={draft.matchAnyComment}
            onModeChange={matchAnyComment => setDraft(current => ({ ...current, matchAnyComment }))}
            keywordText={draft.keywordText} onKeywordsChange={keywordText => setDraft(current => ({ ...current, keywordText }))} />
        </section>

        <section className="campaign-editor-section" aria-labelledby="campaign-reply">
          <div className="campaign-editor-section-heading">
            <h3 id="campaign-reply">Private reply</h3>
            <p>Send this Instagram DM when a comment triggers the campaign.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="reply-text">Message</Label>
            <Textarea id="reply-text" rows={4} value={draft.replyText}
              onFocus={() => setPreviewMessage('opening')}
              onChange={event => setDraft({ ...draft, replyText: event.target.value })} required />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="demo-link">Destination link (optional)</Label>
            <Input id="demo-link" type="url" value={draft.demoLink} aria-describedby="demo-link-help"
              onFocus={() => setPreviewMessage('opening')}
              onChange={event => setDraft({ ...draft, demoLink: event.target.value })} />
            <p id="demo-link-help" className="text-sm text-muted">Kurikira sends a tracked link that opens this URL.</p>
          </div>
        </section>

        <section className="campaign-editor-section" aria-labelledby="campaign-follow-ups">
          <h3 id="campaign-follow-ups">Optional replies</h3>
          <CampaignReplyOptions
            questionnaire={{
              accountId: campaign.accountId, value: draft.qualificationFlow, onPreviewFocus: setPreviewMessage,
              onChange: qualificationFlow => setDraft(current => ({ ...current, qualificationFlow })),
            }}
            publicReply={{
              value: draft.publicReplyText,
              onChange: publicReplyText => setDraft(current => ({ ...current, publicReplyText })),
            }}
          />
        </section>
      </CampaignMessageWorkspace>

      {error && <div className="form-error" role="alert"><CircleAlert size={16} />{error}</div>}
      {notice && <div className="form-success" role="status"><CircleCheck size={16} />{notice}</div>}
      <div className="form-actions">
        <span>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
        <div className="campaign-save-actions">
          <Button type="button" variant="secondary" onClick={() => setSavingTemplate(true)}>Save as template</Button>
          <Button className="campaign-message-submit" disabled={!dirty || saving || !triggerValid} type="submit">
            {saving ? <RefreshCw size={17} className="spin" /> : <Save size={17} />} Save changes
          </Button>
        </div>
      </div>
    </form>
    {savingTemplate && <EditCampaignTemplate
      initial={{
        name: campaign.keyword,
        keywords: campaign.matchAnyComment ? [] : [campaign.keyword, ...(campaign.additionalKeywords ?? [])],
        replyText: campaign.replyText, demoLink: campaign.demoLink,
        publicReplyText: campaign.publicReplyText, qualificationFlow: campaign.qualificationFlow,
      }}
      onClose={() => setSavingTemplate(false)}
      onSaved={template => setNotice(`“${template.name}” saved to Templates.`)}
    />}
  </>;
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
  const templateOptions = [...new Map(campaigns.flatMap(({ templateId, template }) =>
    templateId && template ? [[templateId, template.name] as const] : [])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]));
  const visibleCampaigns = useMemo(() => campaigns.filter(item => !route.templateId || item.templateId === route.templateId), [campaigns, route.templateId]);
  const filteredCampaigns = useMemo(() => visibleCampaigns.filter(item => (listStatus === 'all' || (listStatus === 'active') === item.active) && (!listSearch.trim() || `${item.keyword} ${item.additionalKeywords?.join(' ') ?? ''} ${item.mediaId} ${item.replyText}`.toLowerCase().includes(listSearch.trim().toLowerCase()))), [visibleCampaigns, listSearch, listStatus]);
  const pagedCampaigns = usePaged(filteredCampaigns, 6, `${route.templateId ?? ""}|${listSearch}|${listStatus}`);
  const [statusNotice, setStatusNotice] = useState('');
  const [layout, setLayout] = useLayoutPreference();
  const thumbnails = usePostThumbnails(campaigns, accounts);
  const current = campaigns.find((campaign) => campaign.id === route.campaignId);
  const isDetail = Boolean(route.campaignId);
  const showTemplates = !isDetail && Boolean(route.templates);
  const connectedAccounts = accounts.filter(account => !account.connectionStatus || account.connectionStatus === 'connected');
  const backToList = () => onNavigate({ view: 'campaigns', templateId: route.templateId });
  async function campaignCreated() {
    setListSearch('');
    setListStatus('all');
    pagedCampaigns.setPage(1);
    setStatusNotice('Campaign created.');
    onNavigate({ view: 'campaigns' }, true);
    await onSaved();
  }
  const viewLinked = (templateId: string) => {
    setListSearch('');
    setListStatus('all');
    onNavigate({ view: 'campaigns', templateId });
  };
  const accountLabel = (accountId: string) => {
    const account = accounts.find((item) => item.id === accountId);
    return account?.username ? `@${account.username}` : accountId;
  };
  async function connect() { setConnectError(''); try { const { url } = await instagramApi.connectUrl(); window.location.assign(url); } catch (cause) { setConnectError(cause instanceof Error ? cause.message : 'Could not start Instagram connection'); } }
  return <div className="campaign-page">
    {isDetail && <button className="subtle-button campaign-back" onClick={backToList}><ArrowLeft size={16} /> Back to campaigns</button>}
    <div className="page-heading">
      <div className="min-w-0">
        <h1>{route.campaignId ? current?.keyword || 'Campaign not found' : showTemplates ? 'Templates' : 'Campaigns'}</h1>
        <p>{current ? `${accountLabel(current.accountId)} · Created ${formatDate(current.createdAt, false)}` : isDetail
          ? 'This campaign may no longer be available in your workspace.'
          : showTemplates
          ? 'Save keywords and replies to reuse across Instagram posts.'
          : 'Set up automatic replies to Instagram comments.'}</p>
      </div>
      {current && !route.creating && <button className="campaign-status-button" onClick={() => onNavigate({ view: 'analytics', campaignId: current.id })}><BarChart3 size={17} />View analytics</button>}
      {!isDetail && !showTemplates && <div className="campaign-heading-actions">
        {!accounts.length && <button className="subtle-button" onClick={() => void connect()}><InstagramMark size={20} /> Connect Instagram</button>}
        {connectedAccounts.length > 0 && !billingRestricted && <button className="primary-button" onClick={() => onNavigate({ view: 'campaigns', creating: true })}>+ New campaign</button>}
      </div>}
    </div>
    {!isDetail && <Tabs value={showTemplates ? 'templates' : 'campaigns'} onValueChange={tab => onNavigate({ view: 'campaigns', templates: tab === 'templates' })}>
      <TabsList aria-label="Campaign workspace">
        <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
        <TabsTrigger value="templates">Templates</TabsTrigger>
      </TabsList>
    </Tabs>}
    {connectError && <div className="form-error">{connectError}</div>}
    {statusNotice && <div className="form-success" role="status">{statusNotice}</div>}
    {!isDetail && !showTemplates && accounts.length > 0 && <AccountConnections accounts={accounts} onConnect={connect} onChanged={onSaved} onNotice={setStatusNotice} onError={setConnectError} />}
    {needsAccountId && <PendingAccount onSaved={onSaved} />}
    {showTemplates ? <CampaignTemplates
      campaigns={campaigns} accounts={accounts} billingRestricted={billingRestricted} onChanged={onSaved}
      onViewLinked={viewLinked}
      onApplied={(message, templateId) => {
        setStatusNotice(message);
        void onSaved();
        viewLinked(templateId);
      }}
    /> : route.campaignId ? current && <div className="panel editor-panel"><CampaignEditor key={current.id} campaign={current} username={accounts.find(account => account.id === current.accountId)?.username} billingRestricted={billingRestricted} onSaved={onSaved} onViewTemplate={() => onNavigate({ view: 'campaigns', templates: true })} onDeleted={() => { setStatusNotice(`${current.keyword}: campaign deleted.`); onNavigate({ view: 'campaigns' }, true); }} /></div>
      : campaigns.length ? <section className="panel campaign-list" aria-label="Campaign list">
        <div className="campaign-list-heading"><h2>{templateOptions.find(([id]) => id === route.templateId)?.[1] ?? 'All campaigns'}</h2><span aria-live="polite">{pagedCampaigns.total} {pagedCampaigns.total === 1 ? 'campaign' : 'campaigns'}</span></div>
        <div className="campaign-list-toolbar campaign-panel-row">
          <Tabs className="min-w-0 max-w-full" value={listStatus} onValueChange={value => setListStatus(value as typeof listStatus)}>
            <TabsList aria-label="Filter campaigns by status">
              <TabsTrigger className="px-2.5 sm:px-4" value="all">All ({visibleCampaigns.length})</TabsTrigger>
              <TabsTrigger className="px-2.5 sm:px-4" value="active">Active ({visibleCampaigns.filter(item => item.active).length})</TabsTrigger>
              <TabsTrigger className="px-2.5 sm:px-4" value="paused">Paused ({visibleCampaigns.filter(item => !item.active).length})</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="campaign-list-filters">
            {(templateOptions.length > 0 || route.templateId) && <Select value={route.templateId ?? 'all'} onValueChange={value => onNavigate({ view: 'campaigns', templateId: value === 'all' ? undefined : value })}>
              <SelectTrigger aria-label="Filter by template" className="h-10 w-44"><SelectValue placeholder="Template" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any template</SelectItem>
                {templateOptions.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}
              </SelectContent>
            </Select>}
            <Input aria-label="Search campaigns" placeholder="Search campaigns" value={listSearch} onChange={event => setListSearch(event.target.value)} className="h-10" />
            <Tabs value={layout} onValueChange={value => setLayout(value as Layout)}>
              <TabsList aria-label="Campaign layout">
                <TabsTrigger value="list" aria-label="List view" title="List view"><LayoutList size={17} aria-hidden="true" /></TabsTrigger>
                <TabsTrigger value="cards" aria-label="Card view" title="Card view"><LayoutGrid size={17} aria-hidden="true" /></TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>
        {pagedCampaigns.total === 0 && <div className="empty-state"><strong>No campaigns match</strong><p>Try a different keyword, status, or template.</p><button className="subtle-button" onClick={() => { setListSearch(''); setListStatus('all'); onNavigate({ view: 'campaigns' }); }}>Clear filters</button></div>}
        {layout === 'cards' ? <CampaignCards campaigns={pagedCampaigns.rows} thumbnail={thumbnails.resolve} loadingThumbnails={thumbnails.pending} accountLabel={accountLabel} billingRestricted={billingRestricted} templateId={route.templateId} onNavigate={onNavigate} onSaved={onSaved} onNotice={setStatusNotice} /> : <ul>{pagedCampaigns.rows.map((campaign) => <li key={campaign.id} className="campaign-list-row"><a className="campaign-list-item" href={workspaceUrl({ view: 'campaigns', campaignId: campaign.id, templateId: route.templateId })} onClick={(event) => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id, templateId: route.templateId }); }}>
          <PostImage post={thumbnails.resolve(campaign)} className="campaign-list-thumbnail" alt={`Post preview for ${campaign.keyword}`} />
          <div className="campaign-list-copy">
            <div className="campaign-list-title">
              <strong>{campaign.keyword}</strong>
              {campaign.template && <Badge variant="neutral" className="max-w-full" title={campaign.template.name}>
                <span className="truncate">From {campaign.template.name}</span>
              </Badge>}
            </div>
            <span className="campaign-post-meta" title={campaign.mediaPreview?.caption?.trim() || undefined}>
              {accountLabel(campaign.accountId)} · {campaign.mediaPreview?.caption?.trim() || `Post ${campaign.mediaId}`}
            </span>
            <p>{campaign.replyText}</p>
          </div>
          <div className="campaign-list-meta"><span className={`feature-state ${campaign.active ? '' : 'paused'}`}><span />{campaign.active ? 'Active' : 'Paused'}</span><small>{formatDate(campaign.createdAt, false)}</small></div>
          <ArrowRight size={19} className="campaign-list-arrow" />
        </a><div className="campaign-list-action"><CampaignActions campaign={campaign} resumeRestricted={billingRestricted} onSaved={onSaved} onDeleted={() => { }} onNotice={setStatusNotice} /></div></li>)}</ul>}
        {pagedCampaigns.pageCount > 1 && <Pagination page={pagedCampaigns.page} pageCount={pagedCampaigns.pageCount} total={pagedCampaigns.total} pageSize={pagedCampaigns.pageSize} noun="campaigns" onPage={pagedCampaigns.setPage} />}
      </section> : <div className="panel empty-state"><div className="empty-icon"><Settings2 size={25} /></div><strong>{connectedAccounts.length ? 'No campaigns yet' : 'Connect your Instagram account'}</strong><p>{connectedAccounts.length ? 'Create a campaign or use a template to reply to comments.' : 'Connect your professional account, then choose a post for your first campaign.'}</p></div>}
    {!showTemplates && route.creating && (billingRestricted
      ? <section className="panel billing-panel"><p>Subscription access is required to create a campaign.</p><button className="primary-button" onClick={() => onNavigate({ view: 'billing' })}>Open billing</button></section>
      : connectedAccounts.length > 0
        ? <NewCampaignDialog accounts={connectedAccounts} onClose={backToList} onUseTemplate={() => onNavigate({ view: 'campaigns', templates: true })} onCreated={campaignCreated} />
        : <div className="panel empty-state"><strong>Connect your Instagram account</strong><p>Connect an account before creating a campaign.</p><button className="primary-button" onClick={() => void connect()}>Connect Instagram</button></div>)}
  </div>;
}
