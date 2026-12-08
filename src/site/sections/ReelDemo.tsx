import { useState } from 'react';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';

const KEYWORDS = {
  LINK: 'Hi Amina! Here is the link to the bag you asked about: shop.example/bag',
  PRICE: 'Hi Amina! The bag is 45,000 RWF. You can order here: shop.example/bag',
  GUIDE: 'Hi Amina! Here is the free care guide for your woven bag: shop.example/guide',
} as const;
type Keyword = keyof typeof KEYWORDS;

const OTHER_COMMENTS = [
  { user: 'jean.k', text: 'Love the colour!' },
  { user: 'grace_m', text: 'Where is this studio?' },
] as const;

export function ReelDemo() {
  const [keyword, setKeyword] = useState<Keyword>('LINK');
  return (
    <Card role="figure" aria-label="Preview: a Reel comment triggers a private reply" className="grid overflow-hidden rounded-[2rem] md:grid-cols-2">
      {/* Part 1 — the Reel and its comments */}
      <div className="flex flex-col gap-5 p-5 sm:p-8">
        <div className="flex gap-4">
          <img src="/creator-reel.jpg" alt="" width={112} height={140} className="h-28 w-24 shrink-0 rounded-2xl object-cover sm:h-32 sm:w-28" />
          <div className="flex min-w-0 flex-col justify-between py-0.5">
            <div>
              <Badge variant="outline">Reel</Badge>
              <p className="mt-2 text-lg font-extrabold uppercase leading-tight tracking-tight">Handwoven bag, start to finish</p>
            </div>
            <p className="text-sm text-muted">Campaign keyword: <strong className="font-bold text-foreground">{keyword}</strong></p>
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted">Comments</p>
          <ul className="flex flex-col gap-2">
            {OTHER_COMMENTS.map(c => (
              <li key={c.user} className="rounded-2xl border border-border px-4 py-2.5 text-sm"><span className="font-bold">{c.user}</span> <span className="text-muted">{c.text}</span></li>
            ))}
            <li className="rounded-2xl border border-primary bg-raised px-4 py-2.5 text-sm">
              <span className="font-bold">amina_r</span> <strong className="font-extrabold">{keyword}</strong>
              <span className="mt-1 block text-xs font-semibold text-accent">Whole-word keyword match</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Part 2 — the triggered private reply */}
      <div className="flex flex-col gap-5 bg-inverse p-5 text-inverse-fg sm:p-8 md:border-l md:border-inverse-border">
        <div role="group" aria-label="Choose a keyword">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-inverse-muted">Try a keyword</p>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KEYWORDS) as Keyword[]).map(k => (
              <Button
                key={k}
                type="button"
                size="sm"
                variant={keyword === k ? 'primary' : 'ghost'}
                aria-pressed={keyword === k}
                onClick={() => setKeyword(k)}
                className={keyword === k ? 'hover:bg-inverse-fg hover:text-inverse' : 'border border-inverse-border text-inverse-fg hover:bg-inverse-surface'}
              >
                {k}
              </Button>
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 border-t border-inverse-border pt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-inverse-muted">Private reply to amina_r</p>
            <Badge variant="solid">Requested via Meta</Badge>
          </div>
          <div aria-live="polite" className="rounded-3xl rounded-bl-md bg-inverse-surface px-5 py-4 text-base leading-relaxed">{KEYWORDS[keyword]}</div>
          <p className="mt-auto text-xs leading-relaxed text-inverse-muted">Sent through Meta for Instagram professional accounts. Delivery depends on Meta’s rules.</p>
        </div>
      </div>
    </Card>
  );
}
