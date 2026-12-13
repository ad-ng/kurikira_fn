import { useCallback, useEffect, useState } from 'react';
import { FileStack, MoreHorizontal, Plus } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu';
import { Spinner } from '../../components/ui/spinner';
import type { Account } from '../instagram/instagram-api';
import { ApplyCampaignTemplate, EditCampaignTemplate, ManageTemplateLink } from './CampaignTemplateDialogs';
import { campaignTemplatesApi, type CampaignTemplate } from './campaign-templates-api';
import type { Campaign } from './campaigns-api';

type DialogState = { action: 'new' } | { action: 'edit' | 'apply' | 'update' | 'delete'; template: CampaignTemplate };

export function CampaignTemplates({ campaigns, accounts, billingRestricted, onChanged, onApplied, onViewLinked }: {
  campaigns: Campaign[];
  accounts: Account[];
  billingRestricted: boolean;
  onChanged: () => Promise<void>;
  onApplied: (message: string, templateId: string) => void;
  onViewLinked: (templateId: string) => void;
}) {
  const [templates, setTemplates] = useState<CampaignTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError('');
    try {
      const data = await campaignTemplatesApi.list();
      if (!signal?.aborted) setTemplates(data);
    } catch (cause) {
      if (!signal?.aborted) setError(cause instanceof Error ? cause.message : 'Could not load templates.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const close = () => setDialog(null);
  const save = (template: CampaignTemplate) => {
    setTemplates(current => [...current.filter(item => item.id !== template.id), template].sort((a, b) => a.name.localeCompare(b.name)));
    setNotice(`“${template.name}” saved.`);
  };
  const connected = accounts.filter(account => !account.connectionStatus || account.connectionStatus === 'connected');
  const linked = (template: CampaignTemplate) => campaigns.filter(campaign => campaign.templateId === template.id);
  const activeTemplate = dialog && dialog.action !== 'new' ? dialog.template : undefined;

  return (
    <section className="panel campaign-list" aria-labelledby="campaign-templates-title">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-5 py-5 sm:px-6">
        <div>
          <h2 className="m-0 text-lg font-extrabold tracking-tight" id="campaign-templates-title">Campaign templates</h2>
          <p className="m-0 mt-1 text-sm text-muted">Save a reply and its keywords, then use them on one or more Instagram posts.</p>
        </div>
        <Button type="button" onClick={() => setDialog({ action: 'new' })}><Plus size={17} /> New template</Button>
      </div>
      {notice && <p className="m-0 border-b border-border px-5 py-3 text-sm text-muted sm:px-6" role="status">{notice}</p>}
      {loading ? <div className="flex items-center gap-2 px-6 py-8 text-sm text-muted"><Spinner className="size-4" /> Loading templates…</div>
        : error ? <div className="flex flex-wrap items-center gap-3 px-6 py-8"><p role="alert" className="m-0 text-sm text-danger">{error}</p><Button type="button" size="sm" variant="secondary" onClick={() => void load()}>Retry</Button></div>
          : templates.length ? <ul className="m-0 list-none divide-y divide-border p-0">
            {templates.map(template => {
              const count = linked(template).length;
              return <li key={template.id} className="grid min-w-0 gap-4 px-5 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:px-6">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h3 className="m-0 break-words text-base font-extrabold">{template.name}</h3>
                    {count ? <button type="button" className="rounded-md text-sm font-semibold text-accent underline-offset-4 hover:underline focus-visible:underline" onClick={() => onViewLinked(template.id)}>
                      {count} {count === 1 ? 'linked campaign' : 'linked campaigns'}
                    </button> : <span className="text-sm text-muted">No linked campaigns</span>}
                  </div>
                  <p className="m-0 truncate text-sm text-muted">{template.replyText}</p>
                  <div className="flex flex-wrap gap-1.5">{template.keywords.map(word => <Badge key={word} variant="neutral">{word}</Badge>)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" variant="secondary" size="sm" disabled={billingRestricted} onClick={() => setDialog({ action: 'apply', template })}>Use template</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button type="button" variant="ghost" size="sm" className="w-9 px-0" aria-label={`Options for ${template.name}`}><MoreHorizontal size={19} /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onSelect={() => setDialog({ action: 'edit', template })}>Edit template</DropdownMenuItem>
                      <DropdownMenuItem disabled={!count || billingRestricted} onSelect={() => setDialog({ action: 'update', template })}>Update linked campaigns</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem destructive onSelect={() => setDialog({ action: 'delete', template })}>Delete template</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </li>;
            })}
          </ul> : <div className="empty-state">
            <div className="empty-icon"><FileStack size={24} /></div>
            <strong>No templates yet</strong>
            <p>Create one for a reply you use often, such as sharing prices or booking details.</p>
          </div>}
      {(dialog?.action === 'new' || dialog?.action === 'edit') && <EditCampaignTemplate template={activeTemplate} onClose={close} onSaved={save} />}
      {dialog?.action === 'apply' && activeTemplate && <ApplyCampaignTemplate
        template={activeTemplate} accounts={connected} campaigns={campaigns} onClose={close}
        onApplied={(count, active) => {
          const noun = count === 1 ? 'campaign' : 'campaigns';
          onApplied(`${count} ${active ? 'active' : 'paused'} ${noun} created.`, activeTemplate.id);
        }}
      />}
      {(dialog?.action === 'update' || dialog?.action === 'delete') && activeTemplate && <ManageTemplateLink
        template={activeTemplate} linked={linked(activeTemplate)} accounts={accounts} remove={dialog.action === 'delete'} onClose={close}
        onDone={count => {
          if (dialog.action === 'delete') setTemplates(current => current.filter(template => template.id !== activeTemplate.id));
          setNotice(dialog.action === 'delete' ? 'Template deleted.' : `${count} linked ${count === 1 ? 'campaign' : 'campaigns'} updated.`);
          void onChanged();
        }}
      />}
    </section>
  );
}
