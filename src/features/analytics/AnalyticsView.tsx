import { useEffect, useState } from 'react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '../../components/ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Label } from '../../components/ui/label';
import { ArrowRight, BarChart3, CircleAlert, MessageCircle, MousePointerClick, Send, UsersRound } from 'lucide-react';
import { analyticsApi, type AnalyticsReport } from './analytics-api';
import type { Campaign } from '../campaigns/campaigns-api';

const chartConfig = {
  matched: { label: 'Matching comments', color: 'var(--primary)' },
  accepted: { label: 'DMs accepted', color: 'var(--success)' },
} satisfies ChartConfig;

const shortDate = (value: string | number) => new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function ActivityChart({ timeline }: { timeline: AnalyticsReport['timeline'] }) {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full sm:h-80">
      <AreaChart accessibilityLayer data={timeline} margin={{ left: 0, right: 12, top: 12, bottom: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray="4 6" />
        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10} minTickGap={36} tickFormatter={shortDate} />
        <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
        <ChartTooltip cursor={{ strokeDasharray: '4 4' }} content={<ChartTooltipContent labelFormatter={(label) => shortDate(label)} />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Area dataKey="matched" type="monotone" stroke="var(--color-matched)" strokeWidth={2.5} fill="var(--color-matched)" fillOpacity={0.14} activeDot={{ r: 5 }} dot={false} />
        <Area dataKey="accepted" type="monotone" stroke="var(--color-accepted)" strokeWidth={2.5} fill="var(--color-accepted)" fillOpacity={0.14} activeDot={{ r: 5 }} dot={false} />
      </AreaChart>
    </ChartContainer>
  );
}

export function AnalyticsView({ campaigns, campaignId, refreshKey, onCampaignChange, onOpenCampaign, onLeads }: { campaigns: Campaign[]; campaignId?: string; refreshKey: number; onCampaignChange: (id: string) => void; onOpenCampaign: (id: string) => void; onLeads: (id?: string) => void }) {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<AnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError(''); setReport(null);
    analyticsApi.analytics(days, campaignId).then((data) => { if (!cancelled) setReport(data); }).catch((cause) => { if (!cancelled) setError(cause instanceof Error ? cause.message : 'Unable to load campaign analytics.'); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [days, campaignId, refreshKey, retry]);
  const summary = report?.summary;
  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> CAMPAIGN PERFORMANCE</div><h1>Know what works<span className="heading-dot">.</span></h1><p>Follow the journey from post comments to conversations and customers.</p></div><button className="campaign-status-button" onClick={() => onLeads(campaignId)}><UsersRound size={17} /> Manage leads <ArrowRight size={15} /></button></div>
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="grid gap-2 sm:w-72"><Label htmlFor="analytics-campaign">Campaign</Label><Select value={campaignId || 'all'} onValueChange={(value) => onCampaignChange(value === 'all' ? '' : value)}><SelectTrigger id="analytics-campaign"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All campaigns</SelectItem>{campaigns.map((campaign) => <SelectItem key={campaign.id} value={campaign.id}>{campaign.keyword} | {campaign.mediaId}</SelectItem>)}</SelectContent></Select></div>
      <div className="grid gap-2 sm:w-56"><Label htmlFor="analytics-period">Period</Label><Select value={String(days)} onValueChange={(value) => setDays(Number(value))}><SelectTrigger id="analytics-period"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem><SelectItem value="90">Last 90 days</SelectItem><SelectItem value="0">All time</SelectItem></SelectContent></Select></div>
      <span className="text-sm text-muted sm:pb-3.5">Dates shown in Kigali (CAT)</span>
    </div>
    {error && <div className="global-error" role="alert"><CircleAlert size={17} />{error}<button onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
    {loading ? <PageLoading layout="chart" label="Loading performance" /> : report && summary && <>
      <section className="metrics-grid growth-metrics" aria-label="Campaign metrics">{[
        { label: 'Matching comments', value: summary.matched, icon: MessageCircle, note: 'Comments that triggered a campaign' },
        { label: 'DMs accepted', value: summary.accepted, icon: Send, note: `${summary.acceptanceRate}% of matching comments` },
        { label: 'Tracked link clicks', value: summary.clicks, icon: MousePointerClick, note: `${summary.clickedMessages} distinct message links clicked` },
        { label: 'Unique leads', value: summary.leads, icon: UsersRound, note: 'Distinct contacts per Instagram account' }
      ].map(({ label, value, icon: Icon, note }) => <div className="metric-card" key={label}><div className="metric-head"><span>{label}</span><div className="metric-icon coral"><Icon size={18} /></div></div><div className="metric-value">{value.toLocaleString()}</div><div className="metric-foot">{note}</div></div>)}</section>
      <div className="analytics-main-grid"><section className="panel analytics-activity"><div className="panel-heading"><div><p className="section-kicker">DAILY ACTIVITY</p><h2>Comments into conversations</h2></div><BarChart3 size={21} className="muted-icon" /></div><ActivityChart key={`${days}-${campaignId || ''}`} timeline={report.timeline} />{days === 0 && <p className="growth-note">Chart shows the last 90 days. Totals cover all time.</p>}<details className="chart-data"><summary>View daily numbers</summary><div className="table-wrap"><table><thead><tr><th>DATE</th><th>COMMENTS</th><th>DMS ACCEPTED</th></tr></thead><tbody>{report.timeline.map((item) => <tr key={item.date}><td>{item.date}</td><td>{item.matched}</td><td>{item.accepted}</td></tr>)}</tbody></table></div></details></section>
        <section className="panel analytics-outcomes"><p className="section-kicker">BEYOND THE FIRST MESSAGE</p><h2>Campaign outcomes</h2><dl><div><dt>Public replies accepted</dt><dd>{summary.publicReplies}</dd></div><div><dt>Messages with a link click</dt><dd>{summary.clickRate}%</dd></div><div><dt>Marked as customer</dt><dd>{summary.customers}</dd></div><div><dt>Private replies rejected</dt><dd>{summary.rejected}</dd></div><div><dt>Needs review</dt><dd>{summary.needsReview}</dd></div><div><dt>Private replies pending</dt><dd>{summary.pending}</dd></div></dl><p>“Accepted” means Meta accepted the send; it does not confirm the message was read. Customer stages are updated by you.</p></section></div>
      <section className="panel analytics-campaigns"><div className="panel-heading"><div><p className="section-kicker">COMPARE YOUR CAMPAIGNS</p><h2>Performance by post</h2></div></div>{report.campaigns.length ? <div className="table-wrap"><table><thead><tr><th>CAMPAIGN</th><th>COMMENTS</th><th>DMS ACCEPTED</th><th>PUBLIC REPLIES</th><th>CLICKS</th><th>LEADS</th><th>CUSTOMERS</th></tr></thead><tbody>{report.campaigns.filter(campaign => campaign.id !== null).map((campaign) => <tr key={campaign.id!}><td>{campaign.id ? <button className="subtle-button" onClick={() => onOpenCampaign(campaign.id!)}>{campaign.keyword}<ArrowRight size={13} /></button> : campaign.keyword}<small className="analytics-reel">{campaign.account.username ? `@${campaign.account.username} · ` : ''}{campaign.mediaId ? `Post ${campaign.mediaId}` : ''}</small></td><td>{campaign.matched}</td><td>{campaign.accepted}</td><td>{campaign.publicReplies}</td><td>{campaign.clicks}</td><td>{campaign.id ? <button className="analytics-leads-link" onClick={() => onLeads(campaign.id!)} aria-label={`View leads for ${campaign.keyword}`}>{campaign.leads}</button> : campaign.leads}</td><td>{campaign.customers}</td></tr>)}</tbody></table></div> : <div className="empty-state"><strong>No campaigns yet</strong><p>Campaign results will appear here after you create your first automation.</p></div>}</section>
      <p className="growth-note">Results use comments received in the selected period; tracked clicks must also occur in that period. Clicks can include repeated visits or automated previews. Tracking starts with newly sent messages; older direct links have no click history.</p>
    </>}
  </>;
}
