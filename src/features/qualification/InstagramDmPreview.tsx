import { MessageCircle } from 'lucide-react';
import type { QualificationQuestion } from './qualification-api';

function QuickReplies({ titles }: { titles: string[] }) {
  return (
    <ul className="dm-preview-quick-replies" aria-label="Quick replies">
      {titles.map((title, index) => <li key={index}>{title}</li>)}
    </ul>
  );
}

export function InstagramDmPreview({ message, link, questionnaire }: {
  message: string;
  link: string;
  questionnaire: boolean;
}) {
  return (
    <div className="preview-box instagram-dm-preview">
      <div className="preview-label"><span>DM preview</span><MessageCircle size={17} aria-hidden="true" /></div>
      <div className="preview-bubble">
        {message.trim() || 'Your message appears here.'}
        {link.trim() && <> <span>{link.trim()}</span></>}
      </div>
      {questionnaire && <QuickReplies titles={['Get started']} />}
    </div>
  );
}

export function InstagramChoicePreview({ question }: { question: QualificationQuestion }) {
  const options = question.options.map(option => option.trim()).filter(Boolean);
  if (options.length < 2) return null;
  const numbered = options.some(option => option.length > 20 || /^(stop|cancel|\d+)$/i.test(option));

  return (
    <div className="instagram-choice-preview">
      <div className="preview-label">Question preview</div>
      <div className="preview-bubble">
        {question.prompt.trim() || 'Your question appears here.'}
        {numbered && '\n' + options.map((option, index) => `${index + 1}. ${option}`).join('\n') + '\nReply with a number or option.'}
      </div>
      <QuickReplies titles={numbered ? options.map((_, index) => String(index + 1)) : options} />
    </div>
  );
}
