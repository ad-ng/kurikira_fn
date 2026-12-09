import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import { motion } from 'framer-motion';
import { Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '../../lib/utils';

const options = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'dark', label: 'Dark', Icon: Moon },
] as const;

/** Segmented icon switch; the thumb springs between options. `labels` adds compact text (used in the mobile sheet). */
export function ThemeToggle({ className, labels = false, id = 'theme' }: { className?: string; labels?: boolean; id?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const active = mounted ? theme ?? 'system' : 'system';
  return (
    <div role="radiogroup" aria-label="Colour theme" className={cn('relative inline-flex rounded-full border border-border bg-raised p-0.5', className)}>
      {options.map(({ value, label, Icon }) => {
        const selected = active === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={cn(
              'relative inline-flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-full text-xs font-semibold transition-colors',
              labels ? 'px-3' : 'px-0',
              selected ? 'text-primary-fg' : 'text-muted hover:text-foreground',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`theme-thumb-${id}`}
                className="absolute inset-0 rounded-full bg-primary"
                transition={{ type: 'spring', stiffness: 500, damping: 36 }}
              />
            )}
            <Icon aria-hidden="true" size={16} strokeWidth={2} className="relative" />
            {labels && <span className="relative">{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
