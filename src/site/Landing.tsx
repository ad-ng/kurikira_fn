import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { billingApi } from '../features/billing/billing-api';

const CONTACT_EMAIL = 'info@ngogadigitals.com';
const COMPANY_URL = 'https://www.ngogadigitals.com/';
const WHATSAPP_URL = 'https://wa.me/250782788401';

function SiteHeader() {
  return <header className="site-header"><div className="site-header-inner">
    <a className="site-logo" href="/" aria-label="Kurikira home"><img src="/kurikira-logo.png" alt="Kurikira" /></a>
    <nav aria-label="Site navigation"><a href="#how">How it works</a><a href="#features">Features</a><a href="#pricing">Pricing</a><a href="#contact">Support</a></nav>
    <a className="site-header-action" href="/app">Open workspace <ArrowRight size={17} /></a>
  </div></header>;
}

function SiteFooter() {
  return <footer className="site-footer">
    <div className="site-footer-main"><div><img src="/kurikira-logo.png" alt="Kurikira" /><p>From the first comment<br />to the next conversation.</p></div><a className="site-footer-top-link" href="#top">Back to top ↑</a></div>
    <div className="site-footer-bottom"><span>© {new Date().getFullYear()} NGOGA Digitals</span><nav aria-label="Footer navigation"><a href="/#contact">Support</a><a href={COMPANY_URL} target="_blank" rel="noopener noreferrer">NGOGA Digitals ↗</a><a href="/privacy/">Privacy policy</a><a href="/terms/">Terms & conditions</a><a href="/data-deletion/">Data deletion</a></nav></div>
  </footer>;
}

function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('I need help with Kurikira');
  const [message, setMessage] = useState('');

  function openEmailDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const subject = encodeURIComponent(`Kurikira support: ${topic}`);
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`);
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
  }

  return <section className="site-contact" id="contact" aria-labelledby="contact-title">
    <div className="site-contact-layout">
      <div className="site-contact-copy">
        <h2 id="contact-title">We're here<br />to help.</h2>
        <p>Something not working with Kurikira? Tell us what happened and we’ll help you move forward.</p>
        <div className="site-contact-direct"><a className="site-contact-email" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL} ↗</a><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Message us on WhatsApp ↗</a><a href={COMPANY_URL} target="_blank" rel="noopener noreferrer">Visit NGOGA Digitals ↗</a></div>
      </div>
      <form className="site-contact-form" onSubmit={openEmailDraft}>
        <h3>Send us a note</h3>
        <p>We’ll prepare an email with your details. You can review it before sending.</p>
        <label htmlFor="support-name">Name</label><input id="support-name" value={name} onChange={e => setName(e.target.value)} required autoComplete="name" />
        <label htmlFor="support-email">Email</label><input id="support-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
        <label htmlFor="support-topic">What do you need help with?</label><select id="support-topic" value={topic} onChange={e => setTopic(e.target.value)}><option>I need help with Kurikira</option><option>My Instagram connection</option><option>A campaign or private reply</option><option>Privacy or account data</option><option>Something else</option></select>
        <label htmlFor="support-message">Message</label><textarea id="support-message" value={message} onChange={e => setMessage(e.target.value)} rows={5} required minLength={10} placeholder="Tell us what happened and which account or campaign is affected." />
        <button className="site-contact-submit" type="submit">Open email draft <ArrowRight size={18} /></button>
      </form>
    </div>
  </section>;
}

export function Landing() {
  const [offer, setOffer] = useState<Awaited<ReturnType<typeof billingApi.offer>> | null>(null);
  useEffect(() => {
    let live = true;
    billingApi.offer().then(result => { if (live) setOffer(result); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const trial = Boolean(offer?.trialDays);
  useEffect(() => {
    const target = window.location.hash.slice(1);
    if (target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('site-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    document.querySelectorAll('.site main h2, .site main h3, .site main section > p, .setup-step, .site-price, .site-contact-form').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return <div id="top" className="site landing-site conversation-pattern">
    <a className="site-skip" href="#main">Skip to content</a>
    <SiteHeader />
    <main id="main">
      <section className="site-hero conversation-pattern" aria-labelledby="site-title">
        <div className="site-hero-copy">
          <h1 id="site-title"><span>They comment.</span><span>You connect.</span></h1>
          <p>Automatically send a private Instagram reply with your link when someone comments your keyword on a Reel.</p>
          <a className="site-button" href="/app">{trial ? `Start your ${offer?.trialDays}-day free trial` : 'Open workspace'} <ArrowRight size={20} /></a>
          <p className="site-hero-note">{trial && 'No payment details needed for the trial. '}For Instagram professional accounts.</p>
          <a className="site-text-link" href="#how">See how it works <span aria-hidden="true">↓</span></a>
        </div>
        <div className="hero-orbits" aria-hidden="true">
          <span className="orbit orbit-one" />
          <span className="orbit orbit-two" />
          <span className="orbit-center"><MessageCircle size={38} strokeWidth={1.6} /></span>
        </div>
      </section>
      <section className="site-how site-section" id="how" aria-labelledby="how-title">
        <div className="section-heading"><h2 id="how-title">Your Reel.<br />Your reply.</h2><p>Set up the handoff once. Give each matching comment a clear next step.</p></div>
        <div className="setup-layout">
          <figure className="creator-photo"><img src="/creator-studio.jpg" alt="A creator checking her phone in a sunlit studio" width="1200" height="1000" loading="lazy" /><figcaption>Keep creating. Let your campaign handle the link.</figcaption></figure>
          <ol className="setup-steps">
            <li className="setup-step"><h3>Connect Instagram</h3><p>Authorize your professional account through Meta, then choose a Reel from your account.</p></li>
            <li className="setup-step"><h3>Make it yours</h3><p>Pick a keyword, write your private reply, and add the link you want to share.</p></li>
            <li className="setup-step"><h3>Follow each reply</h3><p>Kurikira requests a private reply for matching comments. Check delivery activity in your workspace.</p></li>
          </ol>
        </div>
      </section>
      <section className="site-features site-section" id="features" aria-labelledby="features-title">
        <div className="site-features-copy"><h2 id="features-title">Less copying.<br />More control.</h2><p>Send the resource or product link they asked for, in the words you choose.</p></div>
        <ul><li><Check size={20} /> Choose exactly which Reel and keyword to use.</li><li><Check size={20} /> Edit your message or pause your campaign.</li><li><Check size={20} /> Review delivered, rejected, and uncertain sends.</li></ul>
      </section>
      <section className="site-pricing site-section conversation-pattern" id="pricing" aria-labelledby="price-title">
        <div><h2 id="price-title">{offer?.name || 'Kurikira'} subscription</h2><p>{offer?.description || 'Access Kurikira workspace features.'}</p></div>
        <div className="site-price">
          <strong>{offer?.available ? `${new Intl.NumberFormat('en-RW').format(offer.amount)} ${offer.currency}` : offer ? 'Purchases paused' : 'See billing'}</strong>
          {offer?.available && <p>Every {offer.durationDays} days. Renew manually with Mobile Money.</p>}
          {trial && <p>New eligible customers get {offer?.trialDays} free days, with no payment details required.</p>}
          {!!offer?.features.length && <ul>{offer.features.map((feature, index) => <li key={index}>{feature}</li>)}</ul>}
          <a className="site-button" href="/app">{trial ? 'Get started free' : 'Open workspace'} <ArrowRight size={20} /></a>
        </div>
      </section>
      <section className="site-faq site-section" id="faq"><h2>Before you begin.</h2><div className="site-faq-list"><details open><summary>Which Instagram account do I need?</summary><p>An Instagram professional account that can be connected through Meta. You authorize the connection in Meta’s own flow.</p></details><details><summary>Does every comment get a reply?</summary><p>No. Only comments containing your keyword as a whole word on your selected Reel match. Delivery also depends on Meta’s platform rules and availability.</p></details><details><summary>Can I edit or pause a campaign?</summary><p>Yes. Change the Reel, keyword, message, or link in your workspace, or pause the campaign whenever you need to.</p></details><details><summary>What happens if a reply is not delivered?</summary><p>Review your workspace’s delivery activity for rejected or uncertain sends. Contact support if you need help understanding a result.</p></details></div></section>
      <ContactSection />
    </main>
    <SiteFooter />
  </div>;
}
