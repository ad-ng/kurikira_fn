import * as React from 'react';
import * as RechartsPrimitive from 'recharts';
import { cn } from '../../lib/utils';

/** shadcn/ui chart primitives (Recharts, rendered as SVG). Series colours come from `config` as CSS variables, so charts follow the theme. */
export type ChartConfig = Record<string, { label?: React.ReactNode; color?: string }>;

const ChartContext = React.createContext<{ config: ChartConfig } | null>(null);
function useChart() {
  const context = React.useContext(ChartContext);
  if (!context) throw new Error('Chart components must be used inside <ChartContainer>');
  return context;
}

export function ChartContainer({ id, className, children, config, ...props }: Omit<React.ComponentProps<'div'>, 'children'> & { config: ChartConfig; children: React.ComponentProps<typeof RechartsPrimitive.ResponsiveContainer>['children'] }) {
  const uniqueId = React.useId();
  const chartId = `chart-${id || uniqueId.replace(/:/g, '')}`;
  const vars = Object.entries(config).filter(([, item]) => item.color).map(([key, item]) => `  --color-${key}: ${item.color};`).join('\n');
  return (
    <ChartContext.Provider value={{ config }}>
      <div
        data-chart={chartId}
        className={cn(
          'flex aspect-video justify-center text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted [&_.recharts-cartesian-grid_line]:stroke-border [&_.recharts-curve.recharts-tooltip-cursor]:stroke-border [&_.recharts-dot[stroke="#fff"]]:stroke-transparent [&_.recharts-layer]:outline-none [&_.recharts-surface]:outline-none',
          className,
        )}
        {...props}
      >
        <style dangerouslySetInnerHTML={{ __html: `[data-chart="${chartId}"] {\n${vars}\n}` }} />
        <RechartsPrimitive.ResponsiveContainer>{children}</RechartsPrimitive.ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = RechartsPrimitive.Tooltip;
export const ChartLegend = RechartsPrimitive.Legend;

type PayloadItem = { dataKey?: string | number; name?: string | number; value?: number | string; color?: string };

export function ChartTooltipContent({ active, payload, label, labelFormatter, className }: { active?: boolean; payload?: PayloadItem[]; label?: string | number; labelFormatter?: (label: string | number) => React.ReactNode; className?: string }) {
  const { config } = useChart();
  if (!active || !payload?.length) return null;
  return (
    <div className={cn('grid min-w-44 gap-2 rounded-xl border border-border bg-surface/95 px-4 py-3 text-sm text-foreground backdrop-blur-md', className)}>
      <p className="font-extrabold tracking-tight">{labelFormatter && label !== undefined ? labelFormatter(label) : label}</p>
      <div className="grid gap-1.5">
        {payload.map(item => {
          const key = String(item.dataKey ?? item.name);
          return (
            <div key={key} className="flex items-center justify-between gap-6">
              <span className="flex items-center gap-2 text-muted"><span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: `var(--color-${key}, ${item.color})` }} />{config[key]?.label ?? item.name}</span>
              <span className="font-extrabold tabular-nums">{item.value?.toLocaleString?.() ?? item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ChartLegendContent({ payload, className }: { payload?: { dataKey?: unknown; value?: unknown; color?: string }[]; className?: string }) {
  const { config } = useChart();
  if (!payload?.length) return null;
  return (
    <div className={cn('flex flex-wrap items-center justify-center gap-5 pt-3', className)}>
      {payload.map(item => {
        const key = String(item.dataKey ?? item.value);
        return <span key={key} className="flex items-center gap-2 text-sm font-semibold"><span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: `var(--color-${key}, ${item.color})` }} />{config[key]?.label ?? String(item.value)}</span>;
      })}
    </div>
  );
}
