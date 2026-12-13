import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, MessageCircle, RotateCcw } from 'lucide-react';
import { InstagramMark } from '../../components/brand/InstagramMark';
import { API_BASE } from '../../shared/http';
import { defaultStartButtonLabel, qualificationApi, type PreviewButtonFormat, type QualificationFlow, type QualificationQuestion } from './qualification-api';

export type PreviewMessage = 'opening' | 'completion' | `question-${string}`;

type PreviewProps = {
  message: string;
  link: string;
  flow: QualificationFlow | null;
  username?: string | null;
  focusMessage?: PreviewMessage;
};

function canAttachButtons(format: PreviewButtonFormat | null, text: string, titles: string[]) {
  return Boolean(format?.attachedButtonsAvailable && titles.length <= format.maxButtons &&
    new TextEncoder().encode(text).length <= format.maxTextBytes);
}

function ReplyOptions({ titles, onSelect, opening, readOnly, attached }: {
  titles: string[];
  onSelect?: (title: string) => void;
  opening?: boolean;
  readOnly?: boolean;
  attached?: boolean;
}) {
  if (!titles.length) return null;
  return (
    <div className={attached ? 'dm-preview-buttons' : 'dm-preview-quick-replies'} role="group" aria-label="Reply options">
      {titles.map((title, index) => readOnly ? <span key={index}>{title}</span> : (
        <button type="button" className={opening ? 'dm-preview-start-button' : undefined} key={index}
          onClick={() => onSelect?.(title)} disabled={!onSelect}>
          {title}
        </button>
      ))}
    </div>
  );
}

function MessageBubble({ children, buttons, attached }: { children: ReactNode; buttons?: ReactNode; attached?: boolean }) {
  return (
    <div className="dm-preview-incoming">
      <div className="dm-preview-avatar" aria-hidden="true"><InstagramMark size={14} /></div>
      <div className="dm-preview-message">
        <div className="dm-preview-bubble">
          <div>{children}</div>
          {attached && buttons}
        </div>
        {!attached && buttons}
      </div>
    </div>
  );
}

function previewQuestionContent(question: QualificationQuestion) {
  const options = question.type === 'CHOICE' ? question.options.map(option => option.trim()).filter(Boolean) : [];
  const numbered = options.some(option => option.length > 20 || /^(stop|cancel|\d+)$/i.test(option));
  const prompt = question.prompt.trim() || 'Your question appears here.';
  const text = numbered
    ? [prompt, ...options.map((option, index) => (index + 1) + '. ' + option), 'Reply with a number or option.'].join('\n')
    : prompt;
  return { text, titles: numbered ? options.map((_, index) => String(index + 1)) : options };
}

export function InstagramDmPreview(props: PreviewProps) {
  const [format, setFormat] = useState<PreviewButtonFormat | null>(null);
  const needsFormat = Boolean(props.flow);
  useEffect(() => {
    if (!needsFormat) return;
    let current = true;
    qualificationApi.previewButtonFormat().then(result => {
      if (current) setFormat(result);
    }).catch(() => {
      if (current) setFormat(null);
    });
    return () => { current = false; };
  }, [needsFormat]);
  return <ConversationPreview key={JSON.stringify([props.username, props.flow])} {...props} format={format} />;
}

function ConversationPreview({ message, link, flow, username, focusMessage, format }: PreviewProps & { format: PreviewButtonFormat | null }) {
  const [interactive, setInteractive] = useState(false);
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [reply, setReply] = useState('');
  const [stopped, setStopped] = useState('');
  const [error, setError] = useState('');
  const thread = useRef<HTMLDivElement>(null);
  const text = message.trim() || 'Your opening message appears here.';
  const destination = link.trim();
  const outgoing = destination ? [text, API_BASE + '/r/' + 'x'.repeat(24)].join(' ') : text;
  const startLabel = flow?.startButtonLabel?.trim() || defaultStartButtonLabel;
  const questions = flow?.questions ?? [];
  const question = interactive && started ? questions[answers.length] : undefined;
  const currentChoices = question && previewQuestionContent(question);
  const visibleQuestions = interactive ? questions.slice(0, started ? answers.length + 1 : 0) : questions;
  const openingAttached = canAttachButtons(format, outgoing, [startLabel]);
  const quickStart = interactive && Boolean(flow) && !started && !openingAttached;
  const quickChoices = interactive && !stopped && currentChoices &&
    !canAttachButtons(format, currentChoices.text, currentChoices.titles) ? currentChoices.titles : [];

  useEffect(() => {
    const viewport = thread.current;
    if (!viewport) return;
    if (interactive) {
      viewport.scrollTop = started ? viewport.scrollHeight : 0;
      return;
    }
    const target = focusMessage && viewport.querySelector(`[data-preview-message="${CSS.escape(focusMessage)}"]`);
    viewport.scrollTop = target
      ? viewport.scrollTop + target.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 14
      : 0;
  }, [interactive, started, answers.length, stopped, focusMessage, format]);

  function resetConversation() {
    setStarted(false);
    setAnswers([]);
    setReply('');
    setStopped('');
    setError('');
  }

  function startConversation() {
    resetConversation();
    setInteractive(true);
    setStarted(true);
  }

  function advance(answer: string) {
    setAnswers(current => [...current, answer]);
    setReply('');
    setError('');
  }

  function submitReply() {
    const answer = reply.trim();
    if (!answer || !question) return;
    if (/^(stop|cancel)$/i.test(answer)) {
      setStopped(answer);
      return;
    }
    if (question.type === 'NUMBER') {
      const number = answer.replace(/,/g, '');
      if (!/^\d+(\.\d+)?$/.test(number) || !Number.isFinite(Number(number)) || Number(number) > 1e15) {
        setError('Enter a positive number, for example 2,000.');
        return;
      }
    }
    if (question.type === 'CHOICE') {
      const options = question.options.map(option => option.trim()).filter(Boolean);
      const selected = /^\d+$/.test(answer)
        ? options[Number(answer) - 1]
        : options.find(option => option.toLocaleLowerCase() === answer.toLocaleLowerCase());
      if (!selected) {
        setError('Choose one of the available answers.');
        return;
      }
    }
    advance(answer);
  }

  return (
    <section className="instagram-dm-preview" aria-label="Instagram campaign preview">
      <header className="dm-preview-header">
        <div className="dm-preview-header-icon" aria-hidden="true"><MessageCircle size={18} /></div>
        <div className="dm-preview-heading">
          <strong>Campaign preview</strong>
          <span>{username ? '@' + username + ' · ' : ''}Instagram DM</span>
        </div>
        {interactive && started && <button className="dm-preview-reset" type="button" aria-label="Restart preview" title="Restart preview" onClick={resetConversation}><RotateCcw size={16} /></button>}
      </header>
      {flow && <div className="dm-preview-modes" role="group" aria-label="Preview mode">
        <button type="button" aria-pressed={!interactive} onClick={() => setInteractive(false)}>All messages</button>
        <button type="button" aria-pressed={interactive} onClick={() => setInteractive(true)}>Try conversation</button>
      </div>}
      {flow && !format?.attachedButtonsAvailable && (
        <p className="dm-preview-format-note">Quick replies appear above the message field in Instagram.</p>
      )}
      <div className="dm-preview-thread" ref={thread} role={interactive ? 'log' : 'region'} aria-label="Preview conversation" tabIndex={0}>
        <div data-preview-message="opening">
          <MessageBubble attached={openingAttached} buttons={flow && (!interactive || openingAttached)
            ? <ReplyOptions titles={[startLabel]} opening attached={openingAttached}
              onSelect={interactive && started ? undefined : startConversation} />
            : undefined}>
            {text}{destination && <> <span className="dm-preview-link">{destination}</span></>}
          </MessageBubble>
        </div>
        {interactive && started && <div className="dm-preview-outgoing">{startLabel}</div>}
        {visibleQuestions.map((item, index) => {
          const { text, titles } = previewQuestionContent(item);
          const attached = canAttachButtons(format, text, titles);
          return (
            <div className="dm-preview-turn" key={item.id} data-preview-message={`question-${item.id}`}>
              <MessageBubble attached={attached} buttons={!interactive || attached
                ? <ReplyOptions titles={titles} attached={attached} readOnly={!interactive}
                  onSelect={!stopped && index === answers.length ? advance : undefined} />
                : undefined}>{text}</MessageBubble>
              {interactive && index < answers.length && <div className="dm-preview-outgoing">{answers[index]}</div>}
            </div>
          );
        })}
        {flow && (!interactive || (started && !question)) && <div data-preview-message="completion">
          <MessageBubble>{flow.completionMessage.trim() || 'Your completion message appears here.'}</MessageBubble>
        </div>}
        {interactive && stopped && <>
          <div className="dm-preview-outgoing">{stopped}</div>
          <MessageBubble>Your questionnaire has been stopped. You can continue with our team directly.</MessageBubble>
        </>}
      </div>
      {(quickStart || (question && !stopped)) && (
        <div className="dm-preview-footer">
          {quickStart && <ReplyOptions titles={[startLabel]} opening onSelect={startConversation} />}
          <ReplyOptions titles={quickChoices} onSelect={advance} />
          {question && <div className="dm-preview-composer">
            <input aria-label="Preview reply" value={reply} maxLength={1000} inputMode={question.type === 'NUMBER' ? 'decimal' : 'text'}
              placeholder={question.type === 'NUMBER' ? 'Type a number…' : 'Type a reply…'}
              aria-invalid={Boolean(error)}
              onChange={event => { setReply(event.target.value); setError(''); }}
              onKeyDown={event => {
                if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
                event.preventDefault();
                submitReply();
              }} />
            <button type="button" aria-label="Send preview reply" disabled={!reply.trim()} onClick={submitReply}><ArrowUp size={17} /></button>
          </div>}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </section>
  );
}
