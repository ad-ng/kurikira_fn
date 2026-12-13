import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../../components/ui/accordion';
import { Section, SectionHeading } from './Section';
import { Reveal } from '../../components/motion/Reveal';

const faqs = [
  ['Which Instagram account do I need?', 'An Instagram professional account that can be connected through Meta. You authorize the connection in Meta’s own flow.'],
  ['Does every comment get a reply?', 'Choose Any comment to respond to comments on the selected post, or use specific keywords to reply to whole-word matches. Delivery depends on Meta’s platform rules and availability.'],
  ['Can I edit or pause a campaign?', 'Yes. Change the post, trigger, message, or link in your workspace, or pause the campaign whenever you need to.'],
  ['What happens if a reply is not delivered?', 'Review your workspace’s delivery activity for rejected or uncertain sends. Contact support if you need help understanding a result.'],
] as const;

export function Faq() {
  return (
    <Section id="faq" labelledBy="faq-title">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <SectionHeading id="faq-title" eyebrow="FAQ" title="Before you begin." />
        <Reveal delay={0.1}>
          <Accordion type="single" collapsible defaultValue="q0">
            {faqs.map(([q, a], i) => (
              <AccordionItem key={q} value={`q${i}`}>
                <AccordionTrigger>{q}</AccordionTrigger>
                <AccordionContent>{a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </Section>
  );
}
