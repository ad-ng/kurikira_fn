import { useState } from 'react';

export function RetryDeliveryButton({ label, busy, requiresConfirmation, onRetry }: {
  label: string;
  busy: boolean;
  requiresConfirmation: boolean;
  onRetry: (confirmedMissing: boolean) => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (requiresConfirmation && confirming) {
    return (
      <div className="qualification-stop-confirm" role="group" aria-label="Confirm delivery retry">
        <p>Check Instagram for the original. Retrying could send a duplicate if it already arrived.</p>
        <div>
          <button type="button" className="subtle-button" onClick={() => setConfirming(false)}>Cancel</button>
          <button type="button" className="subtle-button" onClick={() => { setConfirming(false); onRetry(true); }}>I checked Instagram. Retry</button>
        </div>
      </div>
    );
  }

  return <button type="button" className="subtle-button" disabled={busy} onClick={() => {
    if (requiresConfirmation) setConfirming(true);
    else onRetry(false);
  }}>{busy ? 'Queuing…' : label}</button>;
}
