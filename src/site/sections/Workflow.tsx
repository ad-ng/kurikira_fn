import { motion } from 'framer-motion';
import { Badge } from '../../components/ui/badge';
import { Section, SectionHeading } from './Section';
import { Stagger, RevealItem } from '../../components/motion/Reveal';

const mono = 'rounded-xl border border-inverse-border bg-inverse px-3 py-2 text-sm';

const steps = [
  {
    n: '01',
    title: 'Connect Instagram',
    body: 'Authorize your professional account through Meta, then choose a Reel from your account.',
    visual: (
      <div className="space-y-2">
        <div className={`${mono} flex items-center justify-between`}><span>Instagram professional account</span><Badge variant="success">Connected</Badge></div>
        <div className={`${mono} text-inverse-muted`}>Choose a Reel → handwoven-bag.mp4</div>
      </div>
    ),
  },
  {
    n: '02',
    title: 'Configure keyword & reply',
    body: 'Pick a keyword, write your private reply, and add the link you want to share.',
    visual: (
      <div className="space-y-2">
        <div className={mono}><span className="text-inverse-muted">Keyword </span><strong>LINK</strong></div>
        <div className={`${mono} leading-relaxed`}><span className="text-inverse-muted">Reply </span>Here is the link you asked about: shop.example/bag</div>
      </div>
    ),
  },
  {
    n: '03',
    title: 'Track delivery',
    body: 'Kurikira requests a private reply for matching comments. Check delivery activity in your workspace.',
    visual: (
      <div className="space-y-2">
        {[['amina_r', 'Accepted', 'success'], ['paul.n', 'Needs review', 'inverse'], ['lea_b', 'Rejected', 'inverse']].map(([u, s, v]) => (
          <div key={u} className={`${mono} flex items-center justify-between`}><span>{u}</span><Badge variant={v as 'success' | 'inverse'}>{s}</Badge></div>
        ))}
      </div>
    ),
  },
];

/** Dark band in both themes: the workflow is the page's visual anchor. */
export function Workflow() {
  return (
    <Section id="how" labelledBy="how-title" className="bg-inverse text-inverse-fg">
      <SectionHeading id="how-title" eyebrow="How it works" title={<>Your Reel.<br />Your reply.</>} lead="Set up the handoff once. Give each matching comment a clear next step." className="[&_p:last-child]:text-inverse-muted [&_p:first-child]:text-primary" />
      <Stagger as="ol" gap={0.14} className="mt-12 grid gap-4 lg:grid-cols-3">
        {steps.map(step => (
          <RevealItem as="li" key={step.n}>
            <motion.div
              whileHover={{ y: -6 }} whileTap={{ scale: 0.99 }}
              transition={{ type: 'spring', stiffness: 400, damping: 28 }}
              className="flex h-full flex-col rounded-[1.75rem] border border-inverse-border bg-inverse-surface p-7 transition-colors hover:border-primary sm:p-8"
            >
              <span className="text-6xl font-extrabold tracking-tighter text-primary sm:text-7xl">{step.n}</span>
              <h3 className="mt-6 text-2xl font-bold tracking-tight">{step.title}</h3>
              <p className="mt-3 leading-relaxed text-inverse-muted">{step.body}</p>
              <div className="mt-8 border-t border-inverse-border pt-6" aria-hidden="true">{step.visual}</div>
            </motion.div>
          </RevealItem>
        ))}
      </Stagger>
    </Section>
  );
}
