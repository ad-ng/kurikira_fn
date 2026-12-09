import { cn } from '../../lib/utils';

export function InstagramMark({ size = 20, variant = 'glyph', className }: { size?: number; variant?: 'tile' | 'glyph'; className?: string }) {
  const image = <img src="/instagram-glyph.svg" alt="Instagram" width={size} height={size} decoding="async" draggable={false} className={cn('shrink-0 select-none', className)} />;
  if (variant === 'glyph') return image;
  const inner = Math.round(size * 0.62);
  return (
    <span className={cn('inline-grid shrink-0 place-items-center rounded-[28%] border border-border bg-surface', className)} style={{ width: size, height: size }}>
      <img src="/instagram-glyph.svg" alt="Instagram" width={inner} height={inner} decoding="async" draggable={false} className="select-none" />
    </span>
  );
}
