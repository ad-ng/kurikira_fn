import { motion, type Variants } from 'framer-motion';
import { Badge } from '../../components/ui/badge';
import { BrandMark, Wordmark } from '../../shared/Brand';
import { AuthFlowStage } from './AuthFlowStage';

const ease = [0.2, 0.8, 0.2, 1] as const;
const container: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const rise: Variants = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } } };
/** Short viewports: drop secondary copy and tighten spacing so the panel always fits 100dvh. */
const short = '[@media(max-height:800px)]';

/**
 * Left panel (≥1024px only): solid inverse surface, editorial headline, live comment → reply stage.
 * An oversized, low-contrast brand mark anchors the corner. No gradients, no canvas.
 */
export function AuthShowcase() {
  return (
    <aside aria-label="How Kurikira works" className={`relative hidden min-h-0 overflow-hidden bg-inverse text-inverse-fg lg:flex xl:p-0`}>
      <BrandMark className="pointer-events-none absolute -bottom-24 -right-24 h-[26rem] text-transparent opacity-[0.07]" />
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        className={`relative z-10 flex w-full flex-col justify-between gap-6 p-10 xl:p-12 ${short}:!py-8`}
      >
        <motion.a variants={rise} href="/" aria-label="Kurikira home" className="self-start">
          <Wordmark className="text-2xl" markClassName="h-8" />
        </motion.a>

        <div>
          <h1 className="text-5xl font-extrabold leading-[0.95] tracking-tighter xl:text-6xl">
            {['Every comment', 'is a '].map((line, i) => (
              <span key={line} className="block overflow-hidden pb-[0.06em]">
                <motion.span variants={{ hidden: { y: '105%' }, show: { y: 0, transition: { duration: 0.7, ease } } }} className="block">
                  {line}{i === 1 && <span className="text-primary">conversation.</span>}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p variants={rise} className={`mt-5 max-w-md text-lg leading-relaxed text-inverse-muted ${short}:hidden`}>
            One thoughtful reply, delivered right when it matters.
          </motion.p>
        </div>

        <motion.div variants={rise}><AuthFlowStage /></motion.div>

        <motion.div variants={rise} className="flex items-center justify-between gap-4 text-sm text-inverse-muted">
          <Badge variant="inverse">For Instagram professional accounts</Badge>
          <span>© {new Date().getFullYear()} NGOGA Digitals</span>
        </motion.div>
      </motion.div>
    </aside>
  );
}
