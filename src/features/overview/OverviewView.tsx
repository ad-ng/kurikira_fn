import { ArrowRight, CircleAlert, CircleDashed, Play, Send } from 'lucide-react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import type { View } from '../../app/workspace-route';
import type { Comment } from '../activity/activity-api';
import { ActivityTable } from '../activity/ActivityView';
import type { Campaign } from '../campaigns/campaigns-api';
import type { Overview } from './overview-api';
import { OverviewCharts } from './OverviewCharts';
import { JourneyCard } from './JourneyCard';

function MetricCard({ label, value, icon: Icon, tone, foot }: { label: string; value: number; icon: typeof Send; tone: string; foot: string }) {
  return <div className="metric-card"><div className="metric-head"><span>{label}</span><div className={`metric-icon ${tone}`}><Icon size={19} strokeWidth={1.8} /></div></div><div className="metric-value">{value.toLocaleString()}</div><div className="metric-foot">{foot}</div></div>;
}

export function OverviewView({ overview, campaigns, comments, onView }: { overview: Overview; campaigns: Campaign[]; comments: Comment[]; onView: (view: View) => void }) {
  const primary = campaigns[0];
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR INSTAGRAM WORKSPACE</div><h1>Good to see you<span className="heading-dot">.</span></h1><p>Here’s what’s happening with your Instagram conversations.</p></div><div className="heading-date">{new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Kigali', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}</div></div>
    <section className="metrics-grid" aria-label="Performance summary"><MetricCard label="Replies delivered" value={overview.accepted} icon={Send} tone="coral" foot="Private replies accepted by Meta" /><MetricCard label="Active campaigns" value={overview.activeCampaigns} icon={Play} tone="green" foot="Listening for comment keywords" /><MetricCard label="Pending sends" value={overview.pending} icon={CircleDashed} tone="blue" foot="Waiting for processing" /><MetricCard label="Needs attention" value={overview.needsReview + overview.rejected} icon={CircleAlert} tone="amber" foot="Review uncertain and rejected sends" /></section>
    <OverviewCharts overview={overview} comments={comments} />
    <div className="overview-grid"><section className="panel campaign-feature"><div className="panel-heading"><div><p className="section-kicker">CURRENT CAMPAIGN</p><h2>Comment to DM</h2></div><button className="subtle-button" onClick={() => onView('campaigns')}>Manage <ArrowRight size={16} /></button></div>{primary ? <><div className="feature-hero"><div className="feature-instagram"><InstagramMark size={39} /></div><div><span>INSTAGRAM REEL</span><strong>Keyword automation</strong></div><span className={`feature-state ${primary.active ? '' : 'paused'}`}><span />{primary.active ? 'Active' : 'Paused'}</span></div><div className="feature-detail"><div><span>TRIGGER WORD</span><strong>{primary.keyword}</strong></div><div><span>MEDIA ID</span><strong className="mono">{primary.mediaId}</strong></div></div><div className="feature-reply"><span>PRIVATE REPLY</span><p>{primary.replyText} {primary.demoLink && <a href={primary.demoLink} target="_blank" rel="noreferrer">{primary.demoLink}</a>}</p></div></> : <div className="empty-state compact"><strong>No campaign configured</strong><p>Connect Instagram and choose a Reel in Campaigns.</p></div>}</section><JourneyCard overview={overview} recentComments={comments.length} /></div>
    <section className="panel recent-panel"><div className="panel-heading"><div><p className="section-kicker">LATEST ACTIVITY</p><h2>Recent comments</h2></div><button className="subtle-button" onClick={() => onView('activity')}>View all <ArrowRight size={16} /></button></div><ActivityTable comments={comments} compact /></section>
  </>;
}
