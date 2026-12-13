import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { CircleAlert, X } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Dialog, DialogBody, DialogCloseButton, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { PostImage, PostPicker } from '../instagram/PostPicker';
import type { Account, InstagramPost } from '../instagram/instagram-api';
import type { PreviewMessage } from '../qualification/InstagramDmPreview';
import { qualificationApi } from '../qualification/qualification-api';
import { campaignTemplatesApi, type CampaignTemplate, type LinkedCampaignReview, type ReviewedSettings, type TemplateFields } from './campaign-templates-api';
import type { Campaign } from './campaigns-api';
import { CampaignMessageWorkspace, CampaignReplyOptions, type CampaignMessagePreview } from './CampaignMessageWorkspace';
import { CampaignKeywordsField, parseKeywords, validKeywords } from './CampaignKeywordsField';

const postLimit = 20;
const updateLimit = 200;
const accountName = (account: Account) => account.username ? `@${account.username}` : account.id;

function TemplateForm({ title, description, action, onClose, onBack, onSubmit, children, disabled, destructive, large, workspace }: {
  title: string;
  description: string;
  action: string;
  onClose: () => void;
  onBack?: () => void;
  onSubmit: () => Promise<void | false>;
  children: ReactNode;
  disabled?: boolean;
  destructive?: boolean;
  large?: boolean;
  workspace?: { preview: CampaignMessagePreview; publicReply: string };
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const errorRef = useRef<HTMLParagraphElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const previousTitle = useRef(title);
  useEffect(() => {
    if (previousTitle.current === title) return;
    previousTitle.current = title;
    formRef.current?.querySelector('[data-template-body]')?.scrollTo({ top: 0 });
    titleRef.current?.focus();
  }, [title]);
  useEffect(() => { if (error) errorRef.current?.scrollIntoView({ block: 'nearest' }); }, [error]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (disabled || busy) return;
    setBusy(true);
    setError('');
    try {
      if (await onSubmit() !== false) onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not complete this action.');
    } finally {
      setBusy(false);
    }
  }

  const fields = <>
    <fieldset disabled={busy} className={workspace ? 'm-0 grid min-w-0 gap-5 border-0 p-0' : 'm-0 min-w-0 space-y-5 border-0 p-0'}>
      {children}
    </fieldset>
    {error && <p ref={errorRef} role="alert" className="rounded-xl border border-danger/30 bg-danger-surface px-4 py-3 text-sm leading-relaxed text-danger">{error}</p>}
  </>;

  return (
    <Dialog open onOpenChange={open => { if (!open && !busy) onClose(); }}>
      <DialogContent size={workspace ? 'full' : large ? 'lg' : 'md'} onEscapeKeyDown={event => {
        if (busy || document.querySelector('.reel-dialog')) event.preventDefault();
      }} onPointerDownOutside={event => { if (busy) event.preventDefault(); }}>
        <form ref={formRef} className={workspace ? 'campaign-message-form flex min-h-0 flex-1 flex-col' : 'flex min-h-0 flex-1 flex-col'} onSubmit={submit}>
          <DialogHeader>
            <DialogTitle ref={titleRef} tabIndex={-1} className="outline-none">{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
            {!busy && <DialogCloseButton />}
          </DialogHeader>
          <DialogBody data-template-body className={workspace ? 'campaign-message-dialog-body' : 'space-y-5'}>
            {workspace ? <CampaignMessageWorkspace {...workspace}>{fields}</CampaignMessageWorkspace> : fields}
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => {
              setError('');
              if (onBack) onBack();
              else onClose();
            }} disabled={busy}>{onBack ? 'Back' : 'Cancel'}</Button>
            <Button type="submit" className={workspace ? 'campaign-message-submit' : undefined} variant={destructive ? 'danger' : 'primary'} disabled={disabled || busy}>
              {busy ? 'Working…' : action}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditCampaignTemplate({ template, initial, onClose, onSaved }: {
  template?: CampaignTemplate;
  initial?: TemplateFields;
  onClose: () => void;
  onSaved: (template: CampaignTemplate) => void;
}) {
  const id = useId();
  const source = template ?? initial;
  const [name, setName] = useState(source?.name ?? '');
  const [keywordText, setKeywordText] = useState(source?.keywords.join(', ') ?? '');
  const [replyText, setReplyText] = useState(source?.replyText ?? '');
  const [demoLink, setDemoLink] = useState(source?.demoLink ?? '');
  const [publicReplyText, setPublicReplyText] = useState(source?.publicReplyText ?? '');
  const [qualificationFlow, setQualificationFlow] = useState(source?.qualificationFlow ?? null);
  const [previewMessage, setPreviewMessage] = useState<PreviewMessage>();
  const keywords = parseKeywords(keywordText);

  return (
    <TemplateForm
      title={template ? 'Edit template' : 'New campaign template'}
      description={template ? 'Saved changes apply the next time you use this template.' : 'Save the keywords and replies you want to use across posts.'}
      action="Save template"
      onClose={onClose}
      workspace={{ preview: { message: replyText, link: demoLink, flow: qualificationFlow, focusMessage: previewMessage }, publicReply: publicReplyText }}
      disabled={!name.trim() || !replyText.trim() || !validKeywords(keywords)}
      onSubmit={async () => onSaved(await campaignTemplatesApi.save({
        name, keywords, replyText, demoLink, publicReplyText: publicReplyText.trim() || null, qualificationFlow,
      }, template))}
    >
      <div className="grid gap-2">
        <Label htmlFor={`${id}-name`}>Template name</Label>
        <Input id={`${id}-name`} value={name} onChange={event => setName(event.target.value)} placeholder="Send pricing" maxLength={80} required />
      </div>
      <CampaignKeywordsField value={keywordText} onChange={setKeywordText} />
      <div className="grid gap-2">
        <Label htmlFor={`${id}-reply`}>Private reply</Label>
        <Textarea id={`${id}-reply`} className="min-h-24" value={replyText} onFocus={() => setPreviewMessage('opening')}
          onChange={event => setReplyText(event.target.value)} placeholder="Thanks for asking! Here’s our pricing." maxLength={800} required />
      </div>
      <div className="grid gap-2">
        <Label htmlFor={`${id}-link`}>Destination link (optional)</Label>
        <Input id={`${id}-link`} type="url" value={demoLink} onFocus={() => setPreviewMessage('opening')}
          onChange={event => setDemoLink(event.target.value)} aria-describedby={`${id}-link-help`} />
        <p id={`${id}-link-help`} className="text-sm text-muted">Campaigns created from this template use this URL as their link destination.</p>
      </div>
      <CampaignReplyOptions
        questionnaire={{ value: qualificationFlow, onChange: setQualificationFlow, onPreviewFocus: setPreviewMessage }}
        publicReply={{ value: publicReplyText, onChange: setPublicReplyText }}
      />
    </TemplateForm>
  );
}

export function ApplyCampaignTemplate({ template, accounts, campaigns, onClose, onApplied }: {
  template: CampaignTemplate;
  accounts: Account[];
  campaigns: Campaign[];
  onClose: () => void;
  onApplied: (count: number, active: boolean) => void;
}) {
  const id = useId();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [selected, setSelected] = useState<InstagramPost[]>([]);
  const [active, setActive] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const conflicts: Record<string, string> = {};
  for (const campaign of campaigns) {
    if (campaign.accountId !== accountId) continue;
    const words = [campaign.keyword, ...(campaign.additionalKeywords ?? [])];
    const overlap = template.keywords.filter(word => words.some(existing => existing.toLowerCase() === word.toLowerCase()));
    if (campaign.templateId === template.id) conflicts[campaign.mediaId] = 'This template is already in use';
    else if (overlap.length && !conflicts[campaign.mediaId]) conflicts[campaign.mediaId] = `Already uses ${overlap.join(', ')}`;
  }
  const needsMessaging = active && Boolean(template.qualificationFlow);
  const [messaging, setMessaging] = useState<{ accountId: string; enabled: boolean }>();
  const [checking, setChecking] = useState(false);
  const [messagingError, setMessagingError] = useState('');
  const canActivate = !needsMessaging || Boolean(messaging?.accountId === accountId && messaging.enabled);
  const account = accounts.find(item => item.id === accountId);

  useEffect(() => {
    if (!needsMessaging || !accountId) return;
    let current = true;
    setChecking(true);
    setMessagingError('');
    qualificationApi.messagingStatus(accountId)
      .then(status => { if (current) setMessaging({ accountId, enabled: status.enabled }); })
      .catch(cause => { if (current) setMessagingError(cause instanceof Error ? cause.message : 'Could not check message replies.'); })
      .finally(() => { if (current) setChecking(false); });
    return () => { current = false; };
  }, [accountId, needsMessaging]);

  async function enableReplies() {
    setChecking(true);
    setMessagingError('');
    try {
      const status = await qualificationApi.enableMessaging(accountId);
      setMessaging({ accountId, enabled: status.enabled });
    } catch (cause) {
      setMessagingError(cause instanceof Error ? cause.message : 'Could not enable message replies.');
    } finally { setChecking(false); }
  }

  return (
    <TemplateForm
      title={reviewing ? 'Review and create' : `Use ${template.name}`}
      description={reviewing ? 'Confirm the selected posts and choose when their campaigns should start.'
        : 'Choose posts from one account. Each post gets its own campaign and analytics.'}
      action={reviewing ? `Create ${selected.length} ${selected.length === 1 ? 'campaign' : 'campaigns'}` : 'Review posts'}
      onClose={onClose}
      onBack={reviewing ? () => setReviewing(false) : undefined}
      disabled={!account || !selected.length || (reviewing && !canActivate) || selected.some(post => conflicts[post.id])}
      onSubmit={async () => {
        if (!reviewing) {
          setReviewing(true);
          return false;
        }
        const result = await campaignTemplatesApi.apply(template, accountId, selected.map(post => post.id), active);
        onApplied(result.count, active);
      }}
    >
      <div className="flex flex-wrap gap-1.5" aria-label="Template keywords">
        {template.keywords.map(word => <Badge key={word} variant="neutral">{word}</Badge>)}
      </div>
      {!reviewing && <>
      {accounts.length ? <div className="grid gap-2">
        <Label htmlFor={`${id}-account`}>Instagram account</Label>
        <Select value={accountId} onValueChange={value => { setAccountId(value); setSelected([]); setActive(false); }}>
          <SelectTrigger id={`${id}-account`}><SelectValue placeholder="Choose an account" /></SelectTrigger>
          <SelectContent>{accounts.map(account => <SelectItem key={account.id} value={account.id}>{accountName(account)}</SelectItem>)}</SelectContent>
        </Select>
      </div> : <p className="text-sm text-muted">Connect an Instagram account in Campaigns to use this template.</p>}
      <PostPicker id={`${id}-posts`} label="Instagram posts" accountId={accountId} multiple inline value={selected} onChange={setSelected} conflicts={conflicts} limit={postLimit} />
      </>}
      {reviewing && <>
      {account && <p className="text-sm font-semibold">Instagram account {accountName(account)}</p>}
      {!!selected.length && <ul className="m-0 max-h-52 list-none divide-y divide-border overflow-y-auto rounded-xl border border-border p-0" aria-label="Selected posts">
        {selected.map(post => <li className="flex items-center gap-3 p-2.5" key={post.id}>
          <PostImage post={post} className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-raised [&>img]:size-full [&>img]:object-cover" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{post.caption?.trim() || `Post ${post.id}`}</p>
            {conflicts[post.id] && <p className="text-sm text-danger">{conflicts[post.id]}</p>}
          </div>
          <Button type="button" variant="ghost" className="w-10 px-0" aria-label={`Remove post ${post.id}`} onClick={() => {
            setSelected(current => current.filter(item => item.id !== post.id));
            if (selected.length === 1) setReviewing(false);
          }}><X size={16} /></Button>
        </li>)}
      </ul>}
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3.5 text-sm">
        <input type="checkbox" className="mt-1 size-4 accent-primary" checked={active} onChange={event => setActive(event.target.checked)} />
        <span><strong className="block">Activate campaigns immediately</strong><span className="text-muted">Leave unchecked to review each campaign first.</span></span>
      </label>
      {needsMessaging && !canActivate && <div className="space-y-2 rounded-xl bg-raised p-3.5 text-sm">
        <p className="text-muted">Enable message replies on this account to activate a campaign with a questionnaire.</p>
        <Button type="button" variant="secondary" size="sm" disabled={checking || !accountId} onClick={() => void enableReplies()}>
          {checking ? 'Checking message replies…' : 'Enable message replies'}
        </Button>
        {messagingError && <p role="alert" className="text-danger">{messagingError}</p>}
      </div>}
      </>}
    </TemplateForm>
  );
}

const reviewFields = {
  keywords: 'Trigger keywords',
  replyText: 'Private reply',
  publicReplyText: 'Public reply',
  demoLink: 'Link',
  qualificationFlow: 'Questionnaire',
} satisfies Record<keyof ReviewedSettings, string>;

function ReviewValue({ value }: { value: ReviewedSettings[keyof ReviewedSettings] }) {
  if (!value) return <span className="text-muted">None</span>;
  if (Array.isArray(value)) return <>{value.join(', ')}</>;
  if (typeof value === 'string') return <>{value}</>;
  return <div className="space-y-2">
    <ol className="m-0 space-y-2 pl-5">{value.questions.map(question => <li key={question.id}>
      <strong>{question.label}:</strong> {question.prompt}
      {!!question.options.length && <div className="text-muted">{question.options.join(', ')}</div>}
    </li>)}</ol>
    <p><strong>Completion:</strong> {value.completionMessage}</p>
  </div>;
}

function LinkedChanges({ review, accounts }: { review: LinkedCampaignReview; accounts: Account[] }) {
  const changed = review.entries.filter(campaign => campaign.changed);
  const unchanged = review.entries.length - changed.length;
  if (!changed.length) return <p className="rounded-xl bg-raised p-4 text-sm text-muted">These campaigns already match the template.</p>;
  return <div className="space-y-3">
    <p className="text-sm font-semibold" role="status">
      {changed.length} {changed.length === 1 ? 'campaign will change' : 'campaigns will change'}{unchanged ? ` · ${unchanged} already match` : ''}
    </p>
    {changed.map((campaign, index) => {
      const account = accounts.find(item => item.id === campaign.accountId);
      const fields = (Object.keys(reviewFields) as (keyof ReviewedSettings)[])
        .filter(field => JSON.stringify(campaign.before[field]) !== JSON.stringify(review.after[field]));
      return <details key={campaign.id} open={index === 0} className="rounded-xl border border-border">
        <summary className="cursor-pointer break-words px-4 py-3 text-sm font-semibold">
          {campaign.mediaPreview?.caption?.trim() || `Post ${campaign.mediaId}`}
          <span className="mt-1 block text-xs font-normal text-muted">
            {account ? accountName(account) : campaign.accountId} · {campaign.active ? 'Active' : 'Paused'} · {fields.length} {fields.length === 1 ? 'change' : 'changes'}
          </span>
        </summary>
        <dl className="divide-y divide-border border-t border-border">
          {fields.map(field => <div key={field} className="space-y-2 p-3.5">
            <dt className="text-sm font-semibold">{reviewFields[field]}</dt>
            <dd className="grid gap-2 sm:grid-cols-2">
              <div className="min-w-0 rounded-lg border border-border p-3 text-sm [overflow-wrap:anywhere]">
                <strong className="mb-1 block text-xs text-muted">Current</strong>
                <div className="whitespace-pre-wrap"><ReviewValue value={campaign.before[field]} /></div>
              </div>
              <div className="min-w-0 rounded-lg bg-raised p-3 text-sm [overflow-wrap:anywhere]">
                <strong className="mb-1 block text-xs text-muted">From template</strong>
                <div className="whitespace-pre-wrap"><ReviewValue value={review.after[field]} /></div>
              </div>
            </dd>
          </div>)}
        </dl>
      </details>;
    })}
  </div>;
}

export function ManageTemplateLink({ template, linked, accounts, remove, onClose, onDone }: {
  template: CampaignTemplate;
  linked: Campaign[];
  accounts: Account[];
  remove: boolean;
  onClose: () => void;
  onDone: (count: number) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const linkCount = linked.length;
  const [review, setReview] = useState<LinkedCampaignReview>();
  const changedCount = review?.entries.filter(campaign => campaign.changed).length ?? 0;
  return (
    <TemplateForm
      title={remove ? 'Delete template?' : review ? 'Review campaign changes' : 'Update linked campaigns'}
      description={remove ? `“${template.name}” will be removed. Its campaigns will keep their current replies and status.`
        : review ? 'Check the settings that will change. Each post keeps its current activation status.'
          : `Choose the campaigns to update from “${template.name}”.`}
      action={remove ? 'Delete template' : review ? `Update ${changedCount} ${changedCount === 1 ? 'campaign' : 'campaigns'}` : 'Review changes'}
      onClose={onClose}
      onBack={review ? () => setReview(undefined) : undefined}
      destructive={remove}
      large={Boolean(review)}
      disabled={!remove && (!selected.length || Boolean(review && !changedCount))}
      onSubmit={async () => {
        if (remove) {
          await campaignTemplatesApi.remove(template.id);
          onDone(0);
        } else if (!review) {
          setReview(await campaignTemplatesApi.reviewLinked(template, selected));
          return false;
        } else {
          const result = await campaignTemplatesApi.updateLinked(template, selected, review.reviewToken);
          onDone(result.count);
        }
      }}
    >
      {review && <LinkedChanges review={review} accounts={accounts} />}
      {!remove && !review && <>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-sm">{selected.length} of {linkCount} selected</strong>
          {linkCount <= updateLimit && <Button type="button" variant="ghost" size="sm" onClick={() => setSelected(selected.length === linkCount ? [] : linked.map(campaign => campaign.id))}>
            {selected.length === linkCount ? 'Clear selection' : 'Select all'}
          </Button>}
        </div>
        <ul className="m-0 max-h-64 list-none divide-y divide-border overflow-y-auto rounded-xl border border-border p-0">
          {linked.map(campaign => {
            const account = accounts.find(item => item.id === campaign.accountId);
            const checked = selected.includes(campaign.id);
            return <li key={campaign.id}><label className="flex cursor-pointer items-center gap-3 p-3.5 text-sm">
              <input type="checkbox" checked={checked} disabled={!checked && selected.length >= updateLimit} className="size-4 accent-primary" onChange={event => setSelected(current => event.target.checked ? [...current, campaign.id] : current.filter(id => id !== campaign.id))} />
              <span className="min-w-0 flex-1">
                <strong className="block truncate">{campaign.mediaPreview?.caption?.trim() || campaign.keyword}</strong>
                <span className="block text-xs text-muted">
                  {account ? accountName(account) : campaign.accountId}
                  <span className="block break-all">Post {campaign.mediaId}</span>
                </span>
              </span>
              <Badge variant={campaign.active ? 'success' : 'neutral'}>{campaign.active ? 'Active' : 'Paused'}</Badge>
            </label></li>;
          })}
        </ul>
        <p className="flex items-start gap-2 text-sm text-muted"><CircleAlert size={16} className="mt-0.5 shrink-0" /> This replaces the selected campaigns’ keywords, replies, link, and questionnaire for new conversations.</p>
      </>}
    </TemplateForm>
  );
}
