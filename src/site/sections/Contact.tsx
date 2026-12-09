import { useState, type FormEvent } from 'react';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Section, SectionHeading } from './Section';
import { Reveal } from '../../components/motion/Reveal';
import { COMPANY_URL, CONTACT_EMAIL, WHATSAPP_URL } from '../constants';

const TOPICS = ['I need help with Kurikira', 'My Instagram connection', 'A campaign or private reply', 'Privacy or account data', 'Something else'];

export function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [message, setMessage] = useState('');

  function openEmailDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = encodeURIComponent(`Kurikira support: ${topic}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  const channels = [
    { href: `mailto:${CONTACT_EMAIL}`, title: 'Email', detail: CONTACT_EMAIL, external: false },
    { href: WHATSAPP_URL, title: 'WhatsApp', detail: 'Message us directly', external: true },
    { href: COMPANY_URL, title: 'NGOGA Digitals', detail: 'The team behind Kurikira', external: true },
  ];
  const checklist = ['The Instagram account involved', 'The campaign keyword and Reel', 'What you expected, and what happened instead'];

  return (
    <Section id="contact" labelledBy="contact-title" className="border-t border-border bg-surface">
      <div className="grid gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col">
          <SectionHeading id="contact-title" eyebrow="Support" title={<>We’re here<br />to help.</>} lead="Something not working with Kurikira? Tell us what happened and we’ll help you move forward." />
          <Reveal delay={0.1} className="mt-10 grid gap-3">
            {channels.map(({ href, title, detail, external }) => (
              <a
                key={title}
                href={href}
                {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-background px-5 py-4 transition-[border-color,transform] duration-150 hover:border-foreground active:scale-[0.99] motion-reduce:transition-none"
              >
                <span><span className="block text-xs font-semibold uppercase tracking-widest text-muted">{title}</span><span className="block font-bold tracking-tight">{detail}</span></span>
                <span aria-hidden="true" className="text-xl font-bold text-accent">↗</span>
              </a>
            ))}
          </Reveal>
          <Reveal delay={0.15} className="mt-3 flex-1 rounded-2xl bg-raised p-5 sm:p-6">
            <p className="text-sm font-semibold uppercase tracking-widest text-muted">Helpful to include</p>
            <ol className="mt-3 grid gap-2">
              {checklist.map((item, i) => (
                <li key={item} className="flex gap-3 leading-relaxed"><span className="font-extrabold text-accent">{i + 1}</span><span>{item}</span></li>
              ))}
            </ol>
          </Reveal>
        </div>
        <Reveal delay={0.1} className="lg:h-full">
          <Card className="bg-background p-6 sm:p-8 lg:h-full">
            <form onSubmit={openEmailDraft} className="flex h-full flex-col gap-5">
              <div>
                <h3 className="text-2xl font-bold tracking-tight">Send us a note</h3>
                <p className="mt-2 leading-relaxed text-muted">We’ll prepare an email with your details. You can review it before sending.</p>
              </div>
              <div className="grid gap-2"><Label htmlFor="support-name">Name</Label><Input id="support-name" value={name} onChange={e => setName(e.target.value)} required autoComplete="name" /></div>
              <div className="grid gap-2"><Label htmlFor="support-email">Email</Label><Input id="support-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></div>
              <div className="grid gap-2">
                <Label htmlFor="support-topic">What do you need help with?</Label>
                <Select value={topic} onValueChange={setTopic}>
                  <SelectTrigger id="support-topic"><SelectValue /></SelectTrigger>
                  <SelectContent>{TOPICS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-2"><Label htmlFor="support-message">Message</Label><Textarea id="support-message" value={message} onChange={e => setMessage(e.target.value)} rows={5} required minLength={10} placeholder="Tell us what happened and which account or campaign is affected." /></div>
              <Button type="submit" size="lg" className="mt-auto w-full sm:w-auto sm:self-start">Open email draft</Button>
            </form>
          </Card>
        </Reveal>
      </div>
    </Section>
  );
}
