import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, Check, CircleAlert, ListOrdered, Plus, Trash2 } from 'lucide-react';
import { qualificationApi, type QualificationFlow, type QualificationQuestion } from './qualification-api';
import { InstagramChoicePreview } from './InstagramDmPreview';

const newQuestion = (): QualificationQuestion => ({
  id: crypto.randomUUID(),
  label: '',
  prompt: '',
  type: 'TEXT',
  options: [],
});

type MessagingState = {
  status: 'checking' | 'check-failed' | 'disconnected' | 'connecting' | 'connected';
  error?: string;
};

function InstagramMessagingSetup({ accountId }: { accountId: string }) {
  const [{ status, error }, setState] = useState<MessagingState>({ status: 'checking' });

  useEffect(() => {
    if (status !== 'checking') return;
    let cancelled = false;
    qualificationApi.messagingStatus(accountId).then(({ enabled }) => {
      if (!cancelled) setState({ status: enabled ? 'connected' : 'disconnected' });
    }).catch((cause) => {
      if (!cancelled) setState({
        status: 'check-failed',
        error: cause instanceof Error ? cause.message : 'Could not check Instagram messaging.',
      });
    });
    return () => { cancelled = true; };
  }, [accountId, status]);

  async function enable() {
    if (status !== 'disconnected') return;
    setState({ status: 'connecting' });
    try {
      const { enabled } = await qualificationApi.enableMessaging(accountId);
      setState(enabled ? { status: 'connected' } : { status: 'disconnected', error: 'Instagram did not confirm the connection. Try again.' });
    } catch (cause) {
      setState({ status: 'disconnected', error: cause instanceof Error ? cause.message : 'Could not enable Instagram replies.' });
    }
  }

  const statusLabel = {
    checking: 'Checking message reply connection…',
    'check-failed': 'Message reply status unavailable',
    disconnected: 'Instagram message replies aren’t connected',
    connecting: 'Connecting message replies…',
    connected: 'Instagram message replies connected',
  }[status];

  return <>
    <div className="qualification-setup">
      <div>
        <strong role="status">{status === 'connected' && <Check size={15} className="shrink-0" aria-hidden="true" />}{statusLabel}</strong>
        {status === 'connected' && <p>Kurikira can receive answers to your questionnaire.</p>}
        {status === 'disconnected' && <p>Connect message replies to activate the questionnaire, or save the campaign as paused.</p>}
      </div>
      {status === 'disconnected' && <button className="campaign-status-button" type="button" onClick={() => void enable()}>Enable message replies</button>}
      {status === 'check-failed' && <button className="campaign-status-button" type="button" onClick={() => setState({ status: 'checking' })}>Check again</button>}
    </div>
    {error && <div className="form-error" role="alert"><CircleAlert size={16} />{error}</div>}
  </>;
}

export function QuestionFlowBuilder({ accountId, value, onChange }: { accountId?: string; value: QualificationFlow | null; onChange: (value: QualificationFlow | null) => void }) {
  const id = useId();

  function update(index: number, change: Partial<QualificationQuestion>) {
    if (value) onChange({
      ...value,
      questions: value.questions.map((question, i) => i === index ? { ...question, ...change } : question),
    });
  }

  function move(index: number, step: number) {
    if (!value) return;
    const questions = [...value.questions];
    [questions[index], questions[index + step]] = [questions[index + step], questions[index]];
    onChange({ ...value, questions });
  }

  return (
    <section className={`public-reply-section qualification-builder ${value ? 'enabled' : ''}`} aria-labelledby={`${id}-title`}>
      <div className="public-reply-heading">
        <div className="public-reply-icon"><ListOrdered size={21} /></div>
        <div>
          <h3 id={`${id}-title`}>Instagram DM questionnaire</h3>
          <p>The opening DM includes a Get started button. After someone taps it, Instagram sends the questions one at a time.</p>
        </div>
        <label className="public-reply-switch">
          <input type="checkbox" aria-label="Enable campaign questionnaire" checked={Boolean(value)} onChange={event => {
            onChange(event.target.checked ? { questions: [newQuestion()], completionMessage: 'Thanks for answering our questions!' } : null);
          }} />
          <span aria-hidden="true" />
        </label>
      </div>
      {value && <div className="public-reply-body">
        {accountId && <InstagramMessagingSetup key={accountId} accountId={accountId} />}
        <p className="growth-note">After each answer, the next question is sent. People can reply STOP or CANCEL at any time.</p>

        <ol className="qualification-questions">
          {value.questions.map((question, index) => <li key={question.id}>
            <div className="qualification-question-header">
              <span>Question {index + 1}</span>
              <div>
                <button type="button" className="qualification-icon-button" disabled={index === 0} aria-label={`Move question ${index + 1} up`} onClick={() => move(index, -1)}><ArrowUp size={15} /></button>
                <button type="button" className="qualification-icon-button" disabled={index === value.questions.length - 1} aria-label={`Move question ${index + 1} down`} onClick={() => move(index, 1)}><ArrowDown size={15} /></button>
                <button type="button" className="qualification-icon-button danger" disabled={value.questions.length === 1} aria-label={`Remove question ${index + 1}`} onClick={() => onChange({
                  ...value,
                  questions: value.questions.filter((_, i) => i !== index),
                })}><Trash2 size={15} /></button>
              </div>
            </div>
            <div className="form-grid">
              <div className="field">
                <label htmlFor={`question-label-${question.id}`}>Save answer as</label>
                <input id={`question-label-${question.id}`} value={question.label} maxLength={60} required onChange={event => update(index, { label: event.target.value })} placeholder="Topic of interest" />
              </div>
              <div className="field">
                <label htmlFor={`question-type-${question.id}`}>Answer type</label>
                <select id={`question-type-${question.id}`} value={question.type} onChange={event => update(index, {
                  type: event.target.value as QualificationQuestion['type'],
                  options: event.target.value === 'CHOICE' ? ['Yes', 'No'] : [],
                })}>
                  <option value="TEXT">Text</option>
                  <option value="NUMBER">Number</option>
                  <option value="CHOICE">Multiple choice</option>
                </select>
              </div>
              <div className="field full">
                <label htmlFor={`question-prompt-${question.id}`}>Question to send</label>
                <textarea id={`question-prompt-${question.id}`} rows={2} required maxLength={300} value={question.prompt} onChange={event => update(index, { prompt: event.target.value })} placeholder="What would you like to know more about?" />
              </div>
              {question.type === 'CHOICE' && <div className="field full">
                <label htmlFor={`question-options-${question.id}`}>Options, one per line</label>
                <textarea id={`question-options-${question.id}`} rows={3} value={question.options.join('\n')} required onChange={event => update(index, { options: event.target.value.split('\n') })} />
                <small>Use 2 to 8 options, up to 40 characters each. Up to 3 options can appear directly under the message. Short labels fit on the buttons, and labels over 20 characters use numbered buttons.</small>
                <InstagramChoicePreview question={question} />
              </div>}
            </div>
          </li>)}
        </ol>

        <div className="flex justify-end">
          <button className="subtle-button" type="button" disabled={value.questions.length >= 10} onClick={() => onChange({ ...value, questions: [...value.questions, newQuestion()] })}>
            <Plus size={15} />Add question <span>({value.questions.length}/10)</span>
          </button>
        </div>

        <div className="field qualification-completion">
          <label htmlFor={`${id}-completion`}>Completion message</label>
          <textarea id={`${id}-completion`} rows={3} required maxLength={400} value={value.completionMessage} onChange={event => onChange({ ...value, completionMessage: event.target.value })} />
          <small>Sent exactly as written, without an automatically added campaign link. Answers stay visible in Leads while the campaign exists. Deleting the campaign removes its answers.</small>
        </div>
        <p className="growth-note">Question edits apply to new conversations. Existing conversations keep their original questions. Automated replies stop outside Instagram’s messaging window; a conversation needing review is not retried automatically.</p>
      </div>}
    </section>
  );
}
