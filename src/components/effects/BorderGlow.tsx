import { useId, type CSSProperties } from 'react';
import { useReducedMotion } from 'framer-motion';

const LAYERS = [
  { length: 14, width: 1.5, opacity: 0.3, blur: false },
  { length: 8, width: 4, opacity: 0.45, blur: true },
  { length: 5, width: 2, opacity: 1, blur: false },
] as const;

export function BorderGlow({ radius = 20, className }: { radius?: number; className?: string }) {
  const reduce = useReducedMotion();
  const filter = `glow-${useId().replace(/:/g, '')}`;
  const rect = { x: 0, y: 0, rx: radius, ry: radius, pathLength: 100, fill: 'none' } as const;
  return (
    <svg aria-hidden="true" focusable="false" className={className ?? 'pointer-events-none absolute inset-0 size-full overflow-visible'}>
      <defs>
        <filter id={filter} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      {reduce ? (
        <rect {...rect} strokeWidth={1.5} opacity={0.3} style={{ stroke: 'var(--brand-mark)', width: '100%', height: '100%' }} />
      ) : LAYERS.map(layer => (
        <rect
          key={layer.length}
          {...rect}
          strokeWidth={layer.width}
          strokeLinecap="round"
          opacity={layer.opacity}
          filter={layer.blur ? `url(#${filter})` : undefined}
          strokeDasharray={`${layer.length} ${100 - layer.length}`}
          className="border-glow-run"
          style={{ stroke: 'var(--brand-mark)', width: '100%', height: '100%', '--glow-len': layer.length } as CSSProperties}
        />
      ))}
    </svg>
  );
}
