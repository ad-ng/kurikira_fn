import { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowUp, Check, CircleAlert, ListOrdered, Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input, Textarea } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Switch } from '../../components/ui/switch';
import type { PreviewMessage } from './InstagramDmPreview';
import { defaultStartButtonLabel, qualificationApi, type QualificationFlow, type QualificationQuestion } from './qualification-api';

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

export function QuestionFlowBuilder({ accountId, value, onChange, onPreviewFocus }: {
  accountId?: string;
  value: QualificationFlow | null;
  onChange: (value: QualificationFlow | null) => void;
  onPreviewFocus?: (message: PreviewMessage) => void;
}) {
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
          <p>People tap the button in the opening DM to start answering questions.</p>
        </div>
        <Switch aria-label="Enable campaign questionnaire" checked={Boolean(value)} onCheckedChange={checked => {
          onPreviewFocus?.('opening');
          onChange(checked ? { questions: [newQuestion()], completionMessage: 'Thanks for answering our questions!' } : null);
        }} />
      </div>
      {value && <div className="public-reply-body">
        {accountId && <InstagramMessagingSetup key={accountId} accountId={accountId} />}
        <div className="grid gap-2 qualification-start-button">
          <Label htmlFor={`${id}-start-button`}>Start button label</Label>
          <Input id={`${id}-start-button`} maxLength={20} value={value.startButtonLabel ?? ''}
            placeholder={defaultStartButtonLabel} aria-describedby={`${id}-start-button-help`}
            onFocus={() => onPreviewFocus?.('opening')}
            onChange={event => onChange({ ...value, startButtonLabel: event.target.value })} />
          <small className="text-sm text-muted" id={`${id}-start-button-help`}>Use up to 20 characters. Leave blank to use “Get started”.</small>
        </div>
        <p className="growth-note">After each answer, the next question is sent. People can reply STOP or CANCEL at any time.</p>

        <ol className="qualification-questions">
          {value.questions.map((question, index) => <li key={question.id} onFocus={() => onPreviewFocus?.(`question-${question.id}`)}>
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
              <div className="grid min-w-0 gap-2">
                <Label htmlFor={`question-label-${question.id}`}>Save answer as</Label>
                <Input id={`question-label-${question.id}`} value={question.label} maxLength={60} required onChange={event => update(index, { label: event.target.value })} placeholder="Topic of interest" />
              </div>
              <div className="grid min-w-0 gap-2">
                <Label htmlFor={`question-type-${question.id}`}>Answer type</Label>
                <Select value={question.type} onValueChange={type => update(index, {
                  type: type as QualificationQuestion['type'],
                  options: type === 'CHOICE' ? ['', ''] : [],
                })}>
                  <SelectTrigger id={`question-type-${question.id}`}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TEXT">Text</SelectItem>
                    <SelectItem value="NUMBER">Number</SelectItem>
                    <SelectItem value="CHOICE">Multiple choice</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-full grid gap-2">
                <Label htmlFor={`question-prompt-${question.id}`}>Question to send</Label>
                <Textarea id={`question-prompt-${question.id}`} className="min-h-20" rows={2} required maxLength={300} value={question.prompt} onChange={event => update(index, { prompt: event.target.value })} placeholder="What would you like to know more about?" />
              </div>
              {question.type === 'CHOICE' && <fieldset className="qualification-choices" aria-describedby={`question-options-help-${question.id}`}>
                <legend>Answer options</legend>
                <small id={`question-options-help-${question.id}`}>Enter 2 to 8 options, up to 40 characters each. Labels over 20 characters use numbered buttons.</small>
                {question.options.map((option, optionIndex) => {
                  const fieldId = `question-option-${question.id}-${optionIndex}`;
                  return <div className="qualification-choice-row" key={optionIndex}>
                    <div className="grid min-w-0 gap-1.5">
                      <Label htmlFor={fieldId}>Option {optionIndex + 1}</Label>
                      <Input id={fieldId} value={option} maxLength={40} required pattern={String.raw`.*\S.*`}
                        onChange={event => update(index, {
                          options: question.options.map((item, i) => i === optionIndex ? event.target.value : item),
                        })} />
                    </div>
                    {question.options.length > 2 && <Button type="button" variant="danger" size="sm" className="size-12 px-0"
                      aria-label={`Remove option ${optionIndex + 1}`} onClick={() => update(index, {
                      options: question.options.filter((_, i) => i !== optionIndex),
                    })}><Trash2 size={16} aria-hidden="true" /></Button>}
                  </div>;
                })}
                <Button className="justify-self-start" type="button" variant="secondary" size="sm" disabled={question.options.length >= 8}
                  onClick={() => update(index, { options: [...question.options, ''] })}>
                  <Plus size={15} />Add option
                </Button>
              </fieldset>}
            </div>
          </li>)}
        </ol>

        <div className="flex justify-end">
          <button className="subtle-button" type="button" disabled={value.questions.length >= 10} onClick={() => onChange({ ...value, questions: [...value.questions, newQuestion()] })}>
            <Plus size={15} />Add question <span>({value.questions.length}/10)</span>
          </button>
        </div>

        <div className="grid gap-2 qualification-completion">
          <Label htmlFor={`${id}-completion`}>Completion message</Label>
          <Textarea id={`${id}-completion`} className="min-h-24" rows={3} required maxLength={400} value={value.completionMessage}
            onFocus={() => onPreviewFocus?.('completion')} onChange={event => onChange({ ...value, completionMessage: event.target.value })} />
          <small className="text-sm text-muted">Answers stay visible in Leads while the campaign exists. Deleting the campaign removes its answers.</small>
        </div>
        <p className="growth-note">Question edits apply to new conversations. Existing conversations keep their original questions. Automated replies stop outside Instagram’s messaging window; a conversation needing review is not retried automatically.</p>
      </div>}
    </section>
  );
}
