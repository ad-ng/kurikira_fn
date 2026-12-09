import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from '../../components/ui/chart';
import type { Comment } from '../activity/activity-api';
import type { Overview } from './overview-api';

const DAYS = 14;
const dayKey = (date: Date) => date.toLocaleDateString('en-CA', { timeZone: 'Africa/Kigali' });
const shortDay = (value: string | number) => new Date(`${value}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

const trendConfig = {
  received: { label: 'Matching comments', color: 'var(--primary)' },
  delivered: { label: 'Replies delivered', color: 'var(--success)' },
} satisfies ChartConfig;

const outcomeConfig = {
  delivered: { label: 'Delivered', color: 'var(--success)' },
  pending: { label: 'Pending', color: 'var(--w-ink-blue)' },
  review: { label: 'Needs review', color: 'var(--w-ink-amber)' },
  rejected: { label: 'Rejected', color: 'var(--danger)' },
} satisfies ChartConfig;

export function buildTrend(comments: Comment[]) {
  const today = new Date();
  const rows = Array.from({ length: DAYS }, (_, index) => {
    const date = new Date(today); date.setDate(today.getDate() - (DAYS - 1 - index));
    return { date: dayKey(date), received: 0, delivered: 0 };
  });
  const byDate = new Map(rows.map(row => [row.date, row]));
  for (const comment of comments) {
    const row = byDate.get(dayKey(new Date(comment.createdAt)));
    if (!row) continue;
    row.received += 1;
    if (comment.status === 'ACCEPTED') row.delivered += 1;
  }
  return rows;
}

export function OverviewCharts({ overview, comments }: { overview: Overview; comments: Comment[] }) {
  const trend = useMemo(() => buildTrend(comments), [comments]);
  const windowTotal = trend.reduce((sum, row) => sum + row.received, 0);
  const outcomes = [
    { key: 'delivered', value: overview.accepted },
    { key: 'pending', value: overview.pending },
    { key: 'review', value: overview.needsReview },
    { key: 'rejected', value: overview.rejected },
  ] as const;
  const total = outcomes.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="mb-5 grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <section className="panel flex flex-col p-5 sm:p-6" aria-label="Comments over the last 14 days">
        <div className="panel-heading"><div><p className="section-kicker">LAST 14 DAYS</p><h2>Comments and replies</h2></div><span className="text-sm font-semibold text-muted">{windowTotal.toLocaleString()} comments</span></div>
        {windowTotal === 0 ? <p className="py-10 text-center text-muted">No comments in the last 14 days yet.</p> : (
          <div className="min-h-64 flex-1"><ChartContainer config={trendConfig} className="aspect-auto h-full min-h-64 w-full">
            <BarChart accessibilityLayer data={trend} margin={{ left: 0, right: 8, top: 8, bottom: 0 }} barGap={3}>
              <CartesianGrid vertical={false} strokeDasharray="4 6" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} tickFormatter={shortDay} />
              <YAxis tickLine={false} axisLine={false} width={32} allowDecimals={false} />
              <ChartTooltip cursor={{ fill: 'var(--raised)', opacity: 0.6 }} content={<ChartTooltipContent labelFormatter={label => shortDay(label)} />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="received" fill="var(--color-received)" radius={[5, 5, 0, 0]} maxBarSize={18} />
              <Bar dataKey="delivered" fill="var(--color-delivered)" radius={[5, 5, 0, 0]} maxBarSize={18} />
            </BarChart>
          </ChartContainer></div>
        )}
      </section>
      <section className="panel p-5 sm:p-6" aria-label="Reply outcomes">
        <div className="panel-heading"><div><p className="section-kicker">ALL TIME</p><h2>Reply outcomes</h2></div></div>
        {total === 0 ? <p className="py-10 text-center text-muted">Outcomes appear after your first reply.</p> : (
          <div className="grid items-center gap-5 sm:grid-cols-[11rem_1fr] lg:grid-cols-1 min-[1700px]:grid-cols-[11rem_1fr]">
            <div className="relative mx-auto size-44">
              <ChartContainer config={outcomeConfig} className="aspect-square size-44">
                <PieChart accessibilityLayer>
                  <Pie data={outcomes.filter(item => item.value > 0)} dataKey="value" nameKey="key" innerRadius={56} outerRadius={80} paddingAngle={2} strokeWidth={0}>
                    {outcomes.filter(item => item.value > 0).map(item => <Cell key={item.key} fill={`var(--color-${item.key})`} />)}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center"><span className="text-2xl font-extrabold tracking-tight">{total.toLocaleString()}</span><span className="text-xs font-semibold text-muted">replies</span></div>
            </div>
            <ul className="grid gap-2.5">
              {outcomes.map(item => (
                <li key={item.key} className="flex items-center justify-between gap-4 text-sm">
                  <span className="flex items-center gap-2 font-semibold"><span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: `var(--color-${item.key})` }} />{outcomeConfig[item.key].label}</span>
                  <span className="tabular-nums text-muted"><strong className="text-foreground">{item.value.toLocaleString()}</strong> · {Math.round((item.value / total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
