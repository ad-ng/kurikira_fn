import { useRef, useState } from 'react';
import { Pause, Play, Trash2 } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Spinner } from '../../components/ui/spinner';
import { cn } from '../../lib/utils';
import { campaignsApi, type Campaign } from './campaigns-api';

type Action = 'pause' | 'delete';
type Props = {
  campaign: Campaign;
  disabled?: boolean;
  resumeRestricted?: boolean;
  layout?: 'inline' | 'fill';
  className?: string;
  onSaved: () => Promise<void>;
  onDeleted: () => void;
  onNotice: (message: string) => void;
  onStatusChanged?: (active: boolean) => void;
};

export function CampaignActions({ campaign, disabled = false, resumeRestricted = false, layout = 'inline', className, onSaved, onDeleted, onNotice, onStatusChanged }: Props) {
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState<'pause' | 'resume' | 'delete' | null>(null);
  const [error, setError] = useState('');
  const locked = useRef(false);
  const deleting = action === 'delete';
  const fill = layout === 'fill';

  async function execute(next: 'pause' | 'resume' | 'delete') {
    if (locked.current) return;
    locked.current = true;
    setBusy(next); setError(''); onNotice('');
    try {
      if (next === 'delete') await campaignsApi.deleteCampaign(campaign.id);
      else {
        const active = next === 'resume';
        await campaignsApi.updateCampaign(campaign.id, { active });
        onStatusChanged?.(active);
      }
      setAction(null);
      if (next === 'delete') onDeleted();
      await onSaved();
      onNotice(`${campaign.keyword}: campaign ${next === 'delete' ? 'deleted' : next === 'pause' ? 'paused' : 'resumed'}.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to update this campaign. Please try again.');
    } finally {
      locked.current = false;
      setBusy(null);
    }
  }

  const resumeBlocked = !campaign.active && resumeRestricted;
  return <>
    <div className={cn('flex items-center gap-2', fill && 'w-full [&>*]:flex-1', className)}>
      <Button
        type="button" variant="secondary" size="sm"
        disabled={disabled || Boolean(busy) || resumeBlocked}
        title={resumeBlocked ? 'Subscription access is required to resume' : undefined}
        aria-label={`${campaign.active ? 'Pause' : 'Resume'} campaign ${campaign.keyword}`}
        onClick={() => { setError(''); if (campaign.active) setAction('pause'); else void execute('resume'); }}
      >
        {busy === 'resume' ? <Spinner className="size-3.5" label="Resuming" /> : campaign.active ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
        {busy === 'resume' ? 'Resuming' : campaign.active ? 'Pause' : 'Resume'}
      </Button>
      <Button type="button" variant="danger" size="sm" disabled={disabled || Boolean(busy)} aria-label={`Delete campaign ${campaign.keyword}`} onClick={() => { setError(''); setAction('delete'); }}>
        <Trash2 size={15} aria-hidden="true" />Delete
      </Button>
    </div>
    {error && !action && <p role="alert" className="mt-2 text-sm font-semibold text-danger">{error}</p>}
    <Dialog open={Boolean(action)} onOpenChange={open => { if (!open && !locked.current) setAction(null); }}>
      <DialogContent onEscapeKeyDown={event => { if (locked.current) event.preventDefault(); }} onPointerDownOutside={event => { if (locked.current) event.preventDefault(); }}>
        <DialogHeader>
          <p className={cn('text-xs font-semibold uppercase tracking-widest', deleting ? 'text-danger' : 'text-accent')}>{deleting ? 'Delete campaign' : 'Pause automation'}</p>
          <DialogTitle>{deleting ? 'Delete this campaign?' : 'Pause this campaign?'}</DialogTitle>
          <DialogDescription>{deleting ? 'This permanently removes the campaign, its activity, analytics, questionnaire answers, and leads with no other campaign. This cannot be undone.' : 'New matching comments will no longer trigger replies. Your settings are kept and you can resume at any time.'}</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-4">
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-raised/70 p-4">
            <div className="min-w-0"><p className="truncate text-lg font-extrabold tracking-tight">{campaign.keyword}</p><p className="truncate text-sm text-muted">Post {campaign.mediaId}</p></div>
            <Badge variant={campaign.active ? 'success' : 'neutral'}>{campaign.active ? 'Active' : 'Paused'}</Badge>
          </div>
          {deleting && <p className="text-sm leading-relaxed text-muted">Shared leads stay with their remaining campaigns. Your post stays on Instagram.</p>}
          {error && <div role="alert" className="rounded-xl border border-danger bg-danger-surface px-4 py-3 text-sm font-semibold text-danger">{error}</div>}
        </DialogBody>
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={Boolean(busy)} onClick={() => setAction(null)}>Cancel</Button>
          <Button type="button" variant={deleting ? 'danger' : 'primary'} disabled={Boolean(busy)} onClick={() => action && void execute(action)}>
            {busy === 'delete' || busy === 'pause' ? <><Spinner className="size-4" label="Working" />{deleting ? 'Deleting' : 'Pausing'}</> : deleting ? 'Delete campaign' : 'Pause campaign'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>;
}
