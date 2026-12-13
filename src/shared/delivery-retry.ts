import type { CommentStatus } from '../features/activity/activity-api';

export function canRetryDelivery(status: CommentStatus | null, claimedAt?: string | null) {
  return status === 'REJECTED' || status === 'UNCERTAIN' || (
    status === 'SENDING' && Boolean(claimedAt && Date.now() - Date.parse(claimedAt) >= 5 * 60_000)
  );
}

