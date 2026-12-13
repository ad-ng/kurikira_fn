import { useState, type FormEvent } from 'react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { Button } from '../../components/ui/button';
import { Dialog, DialogBody, DialogCloseButton, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Spinner } from '../../components/ui/spinner';
import { Switch } from '../../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import type { Account } from '../instagram/instagram-api';
import { PostPicker } from '../instagram/PostPicker';
import type { QualificationFlow } from '../qualification/qualification-api';
import { QuestionFlowBuilder } from '../qualification/QuestionFlowBuilder';
import { campaignsApi, type Campaign } from './campaigns-api';
import { PublicReplyField } from './PublicReplyField';
import { CampaignKeywordsField, parseKeywords, validKeywords } from './CampaignKeywordsField';

type Step = 'trigger' | 'reply' | 'options';

export function NewCampaignDialog({ accounts, onClose, onUseTemplate, onCreated }: { accounts: Account[]; onClose: () => void; onUseTemplate: () => void; onCreated: (campaign: Campaign) => Promise<void> }) {
  const [step, setStep] = useState<Step>('trigger');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [mediaId, setMediaId] = useState('');
  const [keywordText, setKeywordText] = useState('CHATBOT');
  const words = parseKeywords(keywordText);
  const [replyText, setReplyText] = useState('Thanks for commenting! See the demo:');
  const [demoLink, setDemoLink] = useState('');
  const [publicReplyText, setPublicReplyText] = useState('');
  const [qualificationFlow, setQualificationFlow] = useState<QualificationFlow | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const missing = [!mediaId && 'a post', !validKeywords(words) && 'valid keywords', !replyText.trim() && 'a reply message'].filter(Boolean) as string[];

  async function save(event: FormEvent) {
    event.preventDefault();
    if (missing.length) { setError(`Add ${missing.join(', ')} to continue.`); return; }
    setSaving(true); setError('');
    try {
      const campaign = await campaignsApi.createCampaign({ accountId, mediaId, keyword: words[0], additionalKeywords: words.slice(1), replyText, publicReplyText: publicReplyText.trim() || null, qualificationFlow, demoLink, active: !paused });
      await onCreated(campaign);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create campaign'); }
    finally { setSaving(false); }
  }

  const steps: { id: Step; label: string; done: boolean }[] = [
    { id: 'trigger', label: 'Trigger', done: Boolean(mediaId && validKeywords(words)) },
    { id: 'reply', label: 'Reply', done: Boolean(replyText.trim()) },
    { id: 'options', label: 'Options', done: false },
  ];

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent size="lg" onEscapeKeyDown={event => {
        if (document.querySelector('.reel-dialog')) event.preventDefault();
      }}>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>New campaign</DialogTitle>
            <DialogDescription>Choose the post, the keyword to listen for, and the private reply people receive.</DialogDescription>
            <DialogCloseButton />
          </DialogHeader>

          <Tabs value={step} onValueChange={value => setStep(value as Step)} className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-border px-6 py-3">
              <TabsList aria-label="Campaign setup steps">
                {steps.map((item, i) => (
                  <TabsTrigger key={item.id} value={item.id}>
                    <span className="grid size-5 place-items-center rounded-full border border-current text-[11px] font-extrabold">{item.done ? '✓' : i + 1}</span>
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <DialogBody>
              <TabsContent value="trigger" className="grid gap-5 outline-none">
                <div className="grid gap-2">
                  <Label htmlFor="new-account" className="inline-flex items-center gap-2"><InstagramMark size={16} />Instagram account</Label>
                  <Select value={accountId} onValueChange={value => { setAccountId(value); setMediaId(''); }}>
                    <SelectTrigger id="new-account"><SelectValue /></SelectTrigger>
                    <SelectContent>{accounts.map(account => <SelectItem key={account.id} value={account.id}>@{account.username || account.id}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-4 py-3">
                  <p className="text-sm text-muted">Starting from a saved reply?</p>
                  <Button type="button" variant="secondary" size="sm" onClick={onUseTemplate}>Use a template</Button>
                </div>
                <CampaignKeywordsField value={keywordText} onChange={setKeywordText} explainPriority />
                <PostPicker id="new-post" label="Instagram post" accountId={accountId} value={mediaId} onChange={setMediaId} inline />
              </TabsContent>

              <TabsContent value="reply" className="grid gap-5 outline-none">
                <div className="grid gap-2">
                  <Label htmlFor="new-reply">Private reply text</Label>
                  <Textarea id="new-reply" value={replyText} onChange={event => setReplyText(event.target.value)} rows={5} required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="new-link">Link (optional)</Label>
                  <Input id="new-link" type="url" value={demoLink} onChange={event => setDemoLink(event.target.value)} placeholder="https://example.com" />
                  <p className="text-sm text-muted">If provided, the link is included in the opening reply.</p>
                </div>
                <div className="rounded-2xl border border-border bg-raised p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">Preview</p>
                  <p className="mt-2 max-w-md rounded-3xl rounded-bl-md bg-surface px-4 py-3 leading-relaxed">{replyText || 'Your reply appears here.'}{demoLink && <span className="block break-all text-accent">{demoLink}</span>}</p>
                </div>
              </TabsContent>

              <TabsContent value="options" className="grid gap-5 outline-none">
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-border p-4">
                  <div>
                    <Label htmlFor="new-paused">Start this campaign paused</Label>
                    <p className="mt-1 text-sm text-muted">Nothing is sent until you resume it.</p>
                  </div>
                  <Switch id="new-paused" checked={paused} onCheckedChange={setPaused} />
                </div>
                <div className="campaign-form grid gap-5">
                  <QuestionFlowBuilder accountId={accountId} value={qualificationFlow} onChange={setQualificationFlow} />
                  <PublicReplyField value={publicReplyText} onChange={setPublicReplyText} />
                </div>
              </TabsContent>
            </DialogBody>
          </Tabs>

          <DialogFooter className="items-center sm:justify-between">
            <p role={error ? 'alert' : undefined} className={error ? 'text-sm font-semibold text-danger' : 'text-sm text-muted'}>
              {error || (missing.length ? `Still needed: ${missing.join(', ')}` : mediaId ? `Selected post ID ${mediaId}` : '')}
            </p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
              {step !== 'options' && <Button type="button" variant="secondary" onClick={() => setStep(step === 'trigger' ? 'reply' : 'options')}>Next</Button>}
              <Button type="submit" disabled={saving || missing.length > 0}>{saving ? <><Spinner className="size-4" label="Saving" /> Creating</> : 'Create campaign'}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
