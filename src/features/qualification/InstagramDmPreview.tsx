import { MessageCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { API_BASE } from '../../shared/http';
import type { QualificationQuestion } from './qualification-api';

function MessageBubble({ children, text, titles = [] }: { children: ReactNode; text: string; titles?: string[] }) {
  const attached = titles.length <= 3 && new TextEncoder().encode(text).length <= 640;
  const buttons = titles.length > 0 && (
    <ul className={attached ? 'dm-preview-buttons' : 'dm-preview-quick-replies'} aria-label={attached ? 'Message buttons' : 'Quick replies'}>
      {titles.map((title, index) => <li key={index}>{title}</li>)}
    </ul>
  );

  return (
    <>
      <div className="preview-bubble">
        <div>{children}</div>
        {attached && buttons}
      </div>
      {!attached && buttons}
    </>
  );
}

export function InstagramDmPreview({ message, link, questionnaire }: {
  message: string;
  link: string;
  questionnaire: boolean;
}) {
  const text = message.trim() || 'Your message appears here.';
  const destination = link.trim();
  const outgoing = destination ? `${text} ${API_BASE}/r/${'x'.repeat(24)}` : text;
  return (
    <div className="preview-box instagram-dm-preview">
      <div className="preview-label"><span>DM preview</span><MessageCircle size={17} aria-hidden="true" /></div>
      <MessageBubble text={outgoing} titles={questionnaire ? ['Get started'] : []}>
        {text}{destination && <> <span>{destination}</span></>}
      </MessageBubble>
    </div>
  );
}

export function InstagramChoicePreview({ question }: { question: QualificationQuestion }) {
  const options = question.options.map(option => option.trim()).filter(Boolean);
  if (options.length < 2) return null;
  const numbered = options.some(option => option.length > 20 || /^(stop|cancel|\d+)$/i.test(option));
  const prompt = question.prompt.trim() || 'Your question appears here.';
  const text = numbered
    ? [prompt, ...options.map((option, index) => `${index + 1}. ${option}`), 'Reply with a number or option.'].join('\n')
    : prompt;

  return (
    <div className="instagram-choice-preview">
      <div className="preview-label">Question preview</div>
      <MessageBubble text={text} titles={numbered ? options.map((_, index) => String(index + 1)) : options}>
        {text}
      </MessageBubble>
    </div>
  );
}
