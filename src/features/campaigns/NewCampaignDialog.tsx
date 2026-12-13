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

function validDestination(value: string) {
  if (!value.trim()) return true;
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:') && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function NewCampaignDialog({ accounts, onClose, onUseTemplate, onCreated }: { accounts: Account[]; onClose: () => void; onUseTemplate: () => void; onCreated: (campaign: Campaign) => Promise<void> }) {
  const [step, setStep] = useState<Step>('trigger');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [mediaId, setMediaId] = useState('');
  const [keywordText, setKeywordText] = useState('');
  const words = parseKeywords(keywordText);
  const [replyText, setReplyText] = useState('');
  const [demoLink, setDemoLink] = useState('');
  const [publicReplyText, setPublicReplyText] = useState('');
  const [qualificationFlow, setQualificationFlow] = useState<QualificationFlow | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const triggerReady = Boolean(accountId && mediaId && validKeywords(words));
  const destinationValid = validDestination(demoLink);
  const messageReady = Boolean(replyText.trim() && destinationValid);
  const ready = triggerReady && messageReady;
  const canContinue = step === 'trigger' ? triggerReady : step === 'reply' ? messageReady : ready;
  const stepHint = step === 'trigger' && !triggerReady
    ? 'Select a post and enter valid trigger keywords to continue.'
    : step === 'reply' && !replyText.trim() ? 'Enter an Instagram DM to continue.' : '';

  function changeStep(next: Step) {
    setError('');
    setStep(next);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!canContinue || saving) return;
    if (step !== 'options') {
      changeStep(step === 'trigger' ? 'reply' : 'options');
      return;
    }
    setSaving(true); setError('');
    try {
      const campaign = await campaignsApi.createCampaign({ accountId, mediaId, keyword: words[0], additionalKeywords: words.slice(1), replyText, publicReplyText: publicReplyText.trim() || null, qualificationFlow, demoLink: demoLink.trim(), active: !paused });
      await onCreated(campaign);
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not create campaign'); }
    finally { setSaving(false); }
  }

  const steps: { id: Step; label: string; done: boolean; available: boolean }[] = [
    { id: 'trigger', label: 'Trigger', done: triggerReady, available: true },
    { id: 'reply', label: 'Message', done: messageReady, available: triggerReady },
    { id: 'options', label: 'Options', done: false, available: ready },
  ];

  return (
    <Dialog open onOpenChange={open => { if (!open && !saving) onClose(); }}>
      <DialogContent size="lg" onEscapeKeyDown={event => {
        if (document.querySelector('.reel-dialog')) event.preventDefault();
      }}>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>New campaign</DialogTitle>
            <DialogDescription>Choose a post, set the trigger keywords, and write the Instagram DM people will receive.</DialogDescription>
            <DialogCloseButton />
          </DialogHeader>

          <Tabs value={step} onValueChange={value => changeStep(value as Step)} className="flex min-h-0 flex-1 flex-col">
            <div className="border-b border-border px-6 py-3">
              <TabsList aria-label="Campaign setup steps">
                {steps.map((item, i) => (
                  <TabsTrigger key={item.id} value={item.id} disabled={saving || !item.available} className="px-2.5 disabled:opacity-50 sm:px-4">
                    <span className="grid size-5 place-items-center rounded-full border border-current text-[11px] font-extrabold" aria-hidden="true">{item.done && step !== item.id ? '✓' : i + 1}</span>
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
                  <Label htmlFor="new-reply">Instagram DM message</Label>
                  <Textarea id="new-reply" value={replyText} onChange={event => setReplyText(event.target.value)} placeholder="Thanks for your interest! How can we help?" rows={5} maxLength={800} aria-describedby="new-message-help" required />
                  <p id="new-message-help" className="text-sm text-muted">This message is sent to the person’s Instagram inbox when their comment matches a trigger keyword.</p>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="new-link">Destination link (optional)</Label>
                  <Input id="new-link" type="url" value={demoLink} onChange={event => setDemoLink(event.target.value)} placeholder="Paste a link starting with https://" aria-describedby="new-link-help" aria-invalid={!destinationValid} />
                  <p id="new-link-help" className={destinationValid ? 'text-sm text-muted' : 'text-sm text-danger'}>{destinationValid ? 'Kurikira sends a tracked link that opens this URL.' : 'Enter a valid link starting with https:// or http://.'}</p>
                </div>
                <div className="rounded-2xl border border-border bg-raised p-4">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">DM preview</p>
                  <p className="mt-2 max-w-md rounded-3xl rounded-bl-md bg-surface px-4 py-3 leading-relaxed">{replyText.trim() || 'Your message appears here.'}{demoLink.trim() && <span className="block break-all text-accent">{demoLink.trim()}</span>}</p>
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

          <DialogFooter className="items-stretch sm:items-center">
            {(error || stepHint) && <p role={error ? 'alert' : undefined} className={error ? 'me-auto text-sm font-semibold text-danger' : 'me-auto text-sm text-muted'}>
              {error || stepHint}
            </p>}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {step !== 'options' && <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>}
              <Button type="submit" disabled={saving || !canContinue}>
                {saving ? <><Spinner className="size-4" label="Saving" /> Creating</> : step === 'options' ? 'Create campaign' : 'Next'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
