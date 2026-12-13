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
    <ul className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6 xl:grid-cols-3">
      {campaigns.map(campaign => {
        const href = workspaceUrl({ view: 'campaigns', campaignId: campaign.id, templateId });
        const preview = thumbnail(campaign);
        const resolving = loadingThumbnails && !preview?.thumbnailUrl;
        return (
          <li key={campaign.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-colors hover:border-foreground/40 focus-within:border-foreground/40">
            <a href={href} aria-label={`Open campaign ${campaign.keyword}`} onClick={event => { if (!plainClick(event)) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id, templateId }); }} className="flex flex-1 flex-col text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
              <div className="relative">
                {resolving
                  ? <Skeleton className="aspect-video w-full rounded-none" />
                  : <PostImage post={preview} alt={`Post preview for ${campaign.keyword}`} className="grid aspect-video w-full place-items-center overflow-hidden bg-raised text-muted [&>img]:size-full [&>img]:object-cover [&>img]:object-top [&>img]:transition-transform [&>img]:duration-300 group-hover:[&>img]:scale-[1.03] motion-reduce:[&>img]:transition-none" />}
                <Badge variant={campaign.active ? 'success' : 'neutral'} className="absolute left-3 top-3 bg-surface">{campaign.active ? 'Active' : 'Paused'}</Badge>
              </div>
              <div className="grid gap-2 p-5 pb-4">
                <h3 className="m-0 truncate text-lg font-extrabold tracking-tight">{campaign.keyword}</h3>
                <p className="m-0 flex items-center gap-1.5 truncate text-sm font-semibold text-muted"><InstagramMark size={15} />{accountLabel(campaign.accountId)}</p>
                {campaign.template && <p className="m-0 truncate text-xs font-semibold text-accent" title={campaign.template.name}>From {campaign.template.name}</p>}
                <p className="m-0 line-clamp-2 leading-relaxed text-muted">{campaign.replyText}</p>
                <p className="m-0 text-xs text-muted">Created {formatDate(campaign.createdAt, false)}</p>
              </div>
            </a>
            <div className="grid grid-cols-2 gap-2 px-5 pb-5">
              <Button asChild variant="primary" size="sm"><a className="no-underline" href={href} onClick={event => { if (!plainClick(event)) return; event.preventDefault(); onNavigate({ view: 'campaigns', campaignId: campaign.id, templateId }); }}><Pencil size={15} aria-hidden="true" />Edit</a></Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate({ view: 'analytics', campaignId: campaign.id })}><BarChart3 size={15} aria-hidden="true" />Analytics</Button>
            </div>
            <div className="border-t border-border bg-raised/50 px-5 py-3.5">
              <CampaignActions layout="fill" campaign={campaign} resumeRestricted={billingRestricted} onSaved={onSaved} onDeleted={() => { }} onNotice={onNotice} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
