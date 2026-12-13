import { BarChart3, Pencil } from 'lucide-react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Skeleton } from '../../components/ui/skeleton';
import { workspaceUrl, type WorkspaceRoute } from '../../app/workspace-route';
import { formatDate } from '../../shared/format-date';
import type { InstagramPostThumbnail } from '../instagram/instagram-api';
import { PostImage } from '../instagram/PostPicker';
import { CampaignActions } from './CampaignActions';
import type { Campaign } from './campaigns-api';

const plainClick = (event: React.MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
const thumbnailSize = 'size-16 shrink-0 rounded-lg';

export function CampaignCards({ campaigns, thumbnail, loadingThumbnails, accountLabel, billingRestricted, templateId, onNavigate, onSaved, onNotice }: {
  campaigns: Campaign[];
  thumbnail: (campaign: Campaign) => InstagramPostThumbnail | undefined;
  loadingThumbnails: boolean;
  accountLabel: (accountId: string) => string;
  billingRestricted: boolean;
  templateId?: string;
  onNavigate: (route: WorkspaceRoute) => void;
  onSaved: () => Promise<void>;
  onNotice: (message: string) => void;
}) {
  return (
    <ul className="campaign-card-grid">
      {campaigns.map(campaign => {
        const href = workspaceUrl({ view: 'campaigns', campaignId: campaign.id, templateId });
        const preview = thumbnail(campaign);
        const resolving = loadingThumbnails && !preview?.thumbnailUrl;
        return (
          <li key={campaign.id} className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-foreground/40 focus-within:border-foreground/40">
            <a href={href} aria-label={`Open campaign ${campaign.keyword}`} onClick={event => { if (!plainClick(event)) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id, templateId }); }} className="grid flex-1 content-start gap-2 p-3 text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
              <div className="flex min-w-0 items-center gap-2.5">
                {resolving
                  ? <Skeleton className={thumbnailSize} />
                  : <PostImage post={preview} alt={`Post preview for ${campaign.keyword}`} className={`${thumbnailSize} grid place-items-center overflow-hidden bg-raised text-muted [&>img]:size-full [&>img]:object-cover`} />}
                <div className="min-w-0 space-y-1">
                  <h3 className="m-0 truncate text-base font-extrabold tracking-tight" title={campaign.keyword}>{campaign.keyword}</h3>
                  <p className="m-0 flex min-w-0 items-center gap-1 text-sm font-semibold text-muted"><span className="shrink-0"><InstagramMark size={14} /></span><span className="truncate">{accountLabel(campaign.accountId)}</span></p>
                  <Badge variant={campaign.active ? 'success' : 'neutral'}>{campaign.active ? 'Active' : 'Paused'}</Badge>
                </div>
              </div>
              <div className="grid min-w-0 gap-1">
                {campaign.template && <p className="m-0 truncate text-xs font-semibold text-accent" title={campaign.template.name}>From {campaign.template.name}</p>}
                <p className="m-0 truncate text-sm leading-snug text-muted" title={campaign.replyText}>{campaign.replyText}</p>
                <p className="m-0 text-xs text-muted">Created {formatDate(campaign.createdAt, false)}</p>
              </div>
            </a>
            <div className="grid gap-1.5 border-t border-border bg-raised/50 p-2.5">
              <div className="grid grid-cols-2 gap-2">
                <Button asChild variant="primary" size="sm" className="px-2"><a className="no-underline" href={href} onClick={event => { if (!plainClick(event)) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id, templateId }); }}><Pencil size={15} aria-hidden="true" />Edit</a></Button>
                <Button type="button" variant="secondary" size="sm" className="px-2" onClick={() => onNavigate({ view: 'analytics', campaignId: campaign.id })}><BarChart3 size={15} aria-hidden="true" />Analytics</Button>
              </div>
              <CampaignActions layout="fill" className="[&>button]:px-2" campaign={campaign} resumeRestricted={billingRestricted} onSaved={onSaved} onDeleted={() => { }} onNotice={onNotice} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
