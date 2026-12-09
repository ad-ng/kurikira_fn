import { BorderGlow } from '../../components/effects/BorderGlow';

const WIDTH = 2048;
const HEIGHT = 1536;

function Dot({ colour }: { colour: string }) {
  return <span aria-hidden="true" className="size-3 rounded-full border border-black/10" style={{ background: colour }} />;
}

export function DashboardShowcase() {
  const image = 'block h-auto w-full select-none';
  return (
    <figure className="relative m-0 mx-auto w-full max-w-5xl" aria-label="The Kurikira workspace dashboard">
      <div className="relative rounded-[1.25rem]">
        <BorderGlow radius={20} />
        <div className="relative overflow-hidden rounded-[1.25rem] border border-border bg-surface shadow-[0_30px_80px_-30px_rgb(0_0_0/0.35)]">
          <div className="grid grid-cols-[4.5rem_1fr_4.5rem] items-center border-b border-border bg-raised px-4 py-3">
            <div className="flex items-center gap-2"><Dot colour="#ff5f57" /><Dot colour="#febc2e" /><Dot colour="#28c840" /></div>
            <div className="mx-auto flex w-full max-w-xs items-center justify-center gap-2 truncate rounded-md border border-border bg-surface px-3 py-1 text-xs font-semibold text-muted"><span aria-hidden="true" className="size-1.5 rounded-full bg-success" />kurikira.com/app</div>
            <span />
          </div>
          <img src="/dashboard-light.jpg" alt="Kurikira overview: replies delivered, active campaigns, pending sends, and the comments and replies chart" width={WIDTH} height={HEIGHT} loading="lazy" decoding="async" draggable={false} className={`${image} dark:hidden`} />
          <img src="/dashboard-dark.jpg" alt="Kurikira overview in the dark theme: replies delivered, active campaigns, pending sends, and the comments and replies chart" width={WIDTH} height={HEIGHT} loading="lazy" decoding="async" draggable={false} className={`${image} hidden dark:block`} />
        </div>
      </div>
    </figure>
  );
}
