import { useMemo, useRef, useState } from 'react';
import { CircleAlert, MessageCircle, RefreshCw } from 'lucide-react';
import { PageLoading } from '../../components/feedback/PageLoading';
import { RetryDeliveryButton } from '../../components/feedback/RetryDeliveryButton';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { usePaged } from '../../lib/use-paged';
import { formatDate } from '../../shared/format-date';
import { canRetryDelivery } from '../../shared/delivery-retry';
import { activityApi, type Comment, type CommentStatus } from './activity-api';

type Filter = 'ALL' | 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'NEEDS_REVIEW' | 'IGNORED' | 'CANCELLED';

const statusLabels: Record<CommentStatus, string> = {
  ACCEPTED: 'Delivered', REJECTED: 'Rejected', PENDING: 'Pending', SENDING: 'Sending', UNCERTAIN: 'Needs review', IGNORED: 'Ignored', CANCELLED: 'Cancelled',
};
const statusVariant: Record<CommentStatus, 'success' | 'danger' | 'warning' | 'info' | 'neutral'> = {
  ACCEPTED: 'success', REJECTED: 'danger', UNCERTAIN: 'warning', SENDING: 'warning', PENDING: 'info', IGNORED: 'neutral', CANCELLED: 'neutral',
};
function matches(comment: Comment, filter: Filter) {
  if (filter === 'ALL') return true;
  if (filter === 'REJECTED') return comment.status === 'REJECTED' || comment.publicReplyStatus === 'REJECTED';
  if (filter === 'NEEDS_REVIEW') {
    const needsReview = (status: CommentStatus | null) => status === 'UNCERTAIN' || status === 'SENDING';
    return needsReview(comment.status) || needsReview(comment.publicReplyStatus);
  }
  return comment.status === filter;
}

function StatusBadge({ status, claimedAt }: { status: CommentStatus; claimedAt?: string | null }) {
  const review = status === 'SENDING' && canRetryDelivery(status, claimedAt);
  return <Badge variant={statusVariant[status]}>{review ? 'Needs review' : statusLabels[status]}</Badge>;
}

function EmptyComments() {
  return <div className="empty-state"><div className="empty-icon"><MessageCircle size={27} /></div><strong>No comments yet</strong><p>New comment events will appear here once Meta sends them to your webhook.</p></div>;
}

type ReplyKind = 'private' | 'public';

function CommentsTable({ comments, onRetry, retrying = [] }: {
  comments: Comment[];
  onRetry?: (id: string, kind: ReplyKind, confirmedMissing: boolean) => void;
  retrying?: string[];
}) {
  const renderRetry = (comment: Comment, kind: ReplyKind) => {
    const status = kind === 'private' ? comment.status : comment.publicReplyStatus;
    const claimedAt = kind === 'private' ? comment.claimedAt : comment.publicReplyClaimedAt;
    if (!onRetry || !canRetryDelivery(status, claimedAt)) return null;
    const busy = retrying.includes(`${comment.id}:${kind}`);
    const label = kind === 'private' ? 'Retry private DM' : 'Retry public reply';
    return <RetryDeliveryButton label={label} busy={busy} requiresConfirmation={status !== 'REJECTED'} onRetry={(confirmedMissing) => onRetry(comment.id, kind, confirmedMissing)} />;
  };
  return (
    <Table>
      <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Comment</TableHead><TableHead>Campaign</TableHead><TableHead>Private message</TableHead><TableHead>Comment reply</TableHead><TableHead>Received</TableHead><TableHead className="text-right">Detail</TableHead></TableRow></TableHeader>
      <TableBody>
        {comments.map(comment => (
          <TableRow key={comment.id}>
            <TableCell className="max-w-[18rem]"><p className="truncate font-bold" title={comment.text}>{comment.text}</p><p className="text-xs text-muted">ID {comment.commentId}</p></TableCell>
            <TableCell><Badge variant="outline">{comment.campaign?.keyword || 'None'}</Badge></TableCell>
            <TableCell><div className="flex flex-wrap items-center gap-2"><StatusBadge status={comment.status} claimedAt={comment.claimedAt} />{renderRetry(comment, 'private')}</div></TableCell>
            <TableCell title={comment.publicReplyErrorCode ? `Meta error code: ${comment.publicReplyErrorCode}` : undefined}><div className="flex flex-wrap items-center gap-2">{comment.publicReplyStatus ? <StatusBadge status={comment.publicReplyStatus} claimedAt={comment.publicReplyClaimedAt} /> : <span className="text-muted">None</span>}{renderRetry(comment, 'public')}</div></TableCell>
            <TableCell className="whitespace-nowrap text-muted">{formatDate(comment.createdAt)}</TableCell>
            <TableCell className="text-right text-muted">{comment.metaMessageId ? <span title={`Meta message ID: ${comment.metaMessageId}`}>Sent</span> : comment.metaErrorCode ? <span title={`Meta error code: ${comment.metaErrorCode}`}>Code {comment.metaErrorCode}</span> : 'None'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export function ActivityTable({ comments, compact = false }: { comments: Comment[]; compact?: boolean }) {
  if (!comments.length) return <EmptyComments />;
  return <CommentsTable comments={comments.slice(0, compact ? 6 : undefined)} />;
}

const PAGE_SIZE = 10;
const EMPTY_COMMENTS: Comment[] = [];

export function ActivityView({ comments: snapshot, loading, error, onRefresh }: {
  comments: Comment[] | null;
  loading: boolean;
  error: string;
  onRefresh: () => Promise<void>;
}) {
  const comments = snapshot ?? EMPTY_COMMENTS;
  const [filter, setFilter] = useState<Filter>('ALL');
  const [campaign, setCampaign] = useState('all');
  const [search, setSearch] = useState('');
  const pendingRetries = useRef(new Set<string>());
  const [retrying, setRetrying] = useState<string[]>([]);
  const [retryNotice, setRetryNotice] = useState('');
  const [retryError, setRetryError] = useState('');
  async function retry(id: string, kind: ReplyKind, confirmedMissing: boolean) {
    const key = `${id}:${kind}`;
    if (pendingRetries.current.has(key)) return;
    pendingRetries.current.add(key);
    setRetrying([...pendingRetries.current]);
    setRetryNotice('');
    setRetryError('');
    try {
      await activityApi.retry(id, kind, confirmedMissing);
      setRetryNotice(kind === 'private' ? 'Private DM queued for retry.' : 'Public reply queued for retry.');
      await onRefresh();
    } catch (cause) {
      setRetryError(cause instanceof Error ? cause.message : 'Unable to queue the retry.');
    } finally {
      pendingRetries.current.delete(key);
      setRetrying([...pendingRetries.current]);
    }
  }
  const filters: { id: Filter; label: string }[] = [{ id: 'ALL', label: 'All' }, { id: 'ACCEPTED', label: 'Delivered' }, { id: 'PENDING', label: 'Pending' }, { id: 'NEEDS_REVIEW', label: 'Needs review' }, { id: 'REJECTED', label: 'Rejected' }, { id: 'IGNORED', label: 'Ignored' }, { id: 'CANCELLED', label: 'Cancelled' }];
  const keywords = useMemo(() => [...new Set(comments.map(item => item.campaign?.keyword).filter(Boolean) as string[])].sort(), [comments]);
  const counts = useMemo(() => Object.fromEntries(filters.map(item => [item.id, comments.filter(c => matches(c, item.id)).length])) as Record<Filter, number>, [comments]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = useMemo(() => comments.filter(item => matches(item, filter) && (campaign === 'all' || item.campaign?.keyword === campaign) && (!search.trim() || `${item.text} ${item.commentId} ${item.mediaId}`.toLowerCase().includes(search.trim().toLowerCase()))), [comments, filter, campaign, search]);
  const paged = usePaged(visible, PAGE_SIZE, `${filter}|${campaign}|${search}`);
  const filtered = filter !== 'ALL' || campaign !== 'all' || Boolean(search.trim());

  return <>
    <div className="page-heading">
      <div><div className="eyebrow"><span className="eyebrow-line" /> DELIVERY HISTORY</div><h1>Every interaction<span className="heading-dot">.</span></h1><p>See what happened after each comment, from trigger to private reply.</p></div>
      <Button type="button" variant="secondary" onClick={onRefresh} disabled={loading}><RefreshCw size={16} aria-hidden="true" />Refresh activity</Button>
    </div>
    {error && <div className="global-error" role="alert"><CircleAlert size={16} />{error}{snapshot?.length ? ' Showing the last loaded activity.' : ''}</div>}
    {retryError && <div className="global-error" role="alert"><CircleAlert size={16} />{retryError}</div>}
    {retryNotice && <p className="growth-note" role="status">{retryNotice}</p>}
    <section className="panel activity-panel" aria-label="Comment activity" aria-busy={loading}>
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:p-5">
        <Tabs value={filter} onValueChange={value => setFilter(value as Filter)} className="min-w-0">
          <TabsList aria-label="Filter comment status">{filters.map(item => <TabsTrigger key={item.id} value={item.id}>{item.label} <span className="text-xs opacity-70">{counts[item.id]}</span></TabsTrigger>)}</TabsList>
        </Tabs>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input aria-label="Search comments" placeholder="Search comment text or ID" value={search} onChange={event => setSearch(event.target.value)} className="h-10 sm:max-w-sm" />
          <Select value={campaign} onValueChange={setCampaign}>
            <SelectTrigger aria-label="Filter by campaign" className="h-10 sm:w-56"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">All campaigns</SelectItem>{keywords.map(keyword => <SelectItem key={keyword} value={keyword}>{keyword}</SelectItem>)}</SelectContent>
          </Select>
          {filtered && <button type="button" className="subtle-button self-start sm:self-center" onClick={() => { setFilter('ALL'); setCampaign('all'); setSearch(''); }}>Clear filters</button>}
        </div>
      </div>
      {!comments.length && loading ? <div className="p-5"><PageLoading layout="table" label="Loading activity" /></div>
        : !comments.length ? !error && snapshot && <EmptyComments />
        : paged.total ? <CommentsTable comments={paged.rows} onRetry={retry} retrying={retrying} />
        : <div className="empty-state"><strong>No comments match these filters</strong><p>Try another status, campaign, or search term.</p></div>}
      {snapshot && <><Pagination page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} noun="comments" onPage={paged.setPage} />
      <div className="activity-footer"><span>Latest {comments.length} comments</span><span>Times shown in Kigali (CAT)</span></div></>}
    </section>
    <div className="review-note"><CircleAlert size={19} /><p>For unconfirmed deliveries, check Instagram for the original before retrying. A send that stays on Sending for five minutes becomes eligible for review.</p></div>
  </>;
}
