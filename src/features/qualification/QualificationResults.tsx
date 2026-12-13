import { useState } from 'react';
import { CircleAlert, ListOrdered, RefreshCw } from 'lucide-react';
import { RetryDeliveryButton } from '../../components/feedback/RetryDeliveryButton';
import { canRetryDelivery } from '../../shared/delivery-retry';
import { qualificationApi, type QualificationSession } from './qualification-api';

function sessionStatus(session: QualificationSession) {
  if (session.state === 'COMPLETED') return 'Completed';
  if (session.state === 'STOPPED') return 'Stopped';
  if (session.state === 'NEEDS_REVIEW') return 'Needs review';
  if (!session.initialAccepted) return 'Opening DM pending';
  if (session.nextQuestion === -1 && session.awaitingReply) return 'Waiting for Get started';
  return session.awaitingReply ? 'Waiting for answer' : 'Preparing reply';
}

export function QualificationResults({ sessions, leadId, onChanged }: {
  sessions: QualificationSession[];
  leadId: string;
  onChanged: () => Promise<void>;
}) {
  const [confirm, setConfirm] = useState(false);
  const [action, setAction] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const busy = action !== null;

  async function change(replyId?: string, confirmedMissing = false) {
    if (busy) return;
    setAction(replyId ?? 'stop');
    setError('');
    setNotice('');
    try {
      if (replyId) {
        await qualificationApi.retryReply(leadId, replyId, confirmedMissing);
        setNotice('Questionnaire reply queued for retry.');
      } else {
        await qualificationApi.stopQualification(leadId);
        setConfirm(false);
      }
      await onChanged();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update the questionnaire.');
    } finally {
      setAction(null);
    }
  }

  if (!sessions.length) return null;
  return (
    <section className="lead-qualification-results">
      <p className="section-kicker">QUALIFICATION ANSWERS</p>
      <h3><ListOrdered size={17} /> Campaign questionnaires</h3>
      {sessions.map((session, index) => {
        const reply = session.replies[0];
        const canRetry = reply && canRetryDelivery(reply.status, reply.nextAttemptAt);
        const statusTone = session.state === 'COMPLETED' ? 'success' : session.state === 'NEEDS_REVIEW' ? 'warning' : 'neutral';
        const next = session.state === 'WAITING' && session.initialAccepted && session.awaitingReply
          ? session.questions[session.nextQuestion]
          : undefined;
        return (
          <div className="qualification-session" key={session.id}>
            <div className="qualification-session-header">
              <strong>{session.campaignKeyword}</strong>
              <span className={`status-badge ${statusTone}`}>{sessionStatus(session)}</span>
            </div>
            <p>{session.answers.length} of {session.questions.length} answers saved{next && ` · Next: ${next.label}`}</p>
            {canRetry ? (
              <div>
                <p>{reply.status === 'REJECTED' ? 'Instagram rejected this reply.' : 'Check Instagram for this reply before retrying.'}{reply.errorCode && ` Error: ${reply.errorCode}.`}</p>
                {reply.id && <RetryDeliveryButton label="Retry reply" busy={busy} requiresConfirmation={reply.status !== 'REJECTED'} onRetry={(confirmedMissing) => void change(reply.id, confirmedMissing)} />}
              </div>
            ) : session.state === 'NEEDS_REVIEW' && (
              <p>Check the Instagram conversation before starting again.{reply?.errorCode && ` Error: ${reply.errorCode}.`}</p>
            )}
            {reply?.status === 'PENDING' && <p>Reply queued.</p>}
            {reply?.status === 'SENDING' && !canRetry && <p>A reply is being sent.</p>}
            <dl className="qualification-answers">
              {session.answers.map((answer) => <div key={answer.questionId}><dt>{answer.label}</dt><dd>{answer.answer}</dd></div>)}
            </dl>
            {index === 0 && ['WAITING', 'NEEDS_REVIEW'].includes(session.state) && (
              !confirm ? <button className="subtle-button" type="button" disabled={busy} onClick={() => setConfirm(true)}>Stop questionnaire</button>
                : <div className="qualification-stop-confirm">
                  <strong>Stop asking questions?</strong>
                  <p>Saved answers will be kept. A message already being sent may still arrive.</p>
                  <div>
                    <button type="button" className="campaign-status-button" disabled={busy} onClick={() => setConfirm(false)}>Keep running</button>
                    <button type="button" className="campaign-status-button" disabled={busy} onClick={() => void change()}>{action === 'stop' && <RefreshCw size={14} className="spin" />}Stop questionnaire</button>
                  </div>
                </div>
            )}
          </div>
        );
      })}
      {error && <div className="form-error" role="alert"><CircleAlert size={15} />{error}</div>}
      {notice && <p className="growth-note" role="status">{notice}</p>}
    </section>
  );
}
