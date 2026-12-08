import { useMemo, useState } from 'react';
import { CircleAlert, MessageCircle } from 'lucide-react';
import { Badge } from '../../components/ui/badge';
import { Input } from '../../components/ui/input';
import { Pagination } from '../../components/ui/pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { usePaged } from '../../lib/use-paged';
import { formatDate } from '../../shared/format-date';
import type { Comment, CommentStatus } from './activity-api';

type Filter = 'ALL' | 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'NEEDS_REVIEW' | 'IGNORED' | 'CANCELLED';

const statusLabels: Record<CommentStatus, string> = {
  ACCEPTED: 'Delivered', REJECTED: 'Rejected', PENDING: 'Pending', SENDING: 'Sending', UNCERTAIN: 'Needs review', IGNORED: 'Ignored', CANCELLED: 'Cancelled',
};
const statusVariant: Record<CommentStatus, 'success' | 'danger' | 'warning' | 'info' | 'neutral'> = {
  ACCEPTED: 'success', REJECTED: 'danger', UNCERTAIN: 'warning', SENDING: 'warning', PENDING: 'info', IGNORED: 'neutral', CANCELLED: 'neutral',
};
const matches = (comment: Comment, filter: Filter) => filter === 'ALL' || (filter === 'NEEDS_REVIEW' ? ['UNCERTAIN', 'SENDING'].includes(comment.status) : comment.status === filter);

function StatusBadge({ status }: { status: CommentStatus }) {
  return <Badge variant={statusVariant[status]}>{statusLabels[status]}</Badge>;
}

function EmptyComments() {
  return <div className="empty-state"><div className="empty-icon"><MessageCircle size={27} /></div><strong>No comments yet</strong><p>New comment events will appear here once Meta sends them to your webhook.</p></div>;
}

function CommentsTable({ comments }: { comments: Comment[] }) {
  return (
    <Table>
      <TableHeader><TableRow className="hover:bg-transparent"><TableHead>Comment</TableHead><TableHead>Campaign</TableHead><TableHead>Private message</TableHead><TableHead>Comment reply</TableHead><TableHead>Received</TableHead><TableHead className="text-right">Detail</TableHead></TableRow></TableHeader>
      <TableBody>
        {comments.map(comment => (
          <TableRow key={comment.id}>
            <TableCell className="max-w-[18rem]"><p className="truncate font-bold" title={comment.text}>{comment.text}</p><p className="text-xs text-muted">ID {comment.commentId}</p></TableCell>
            <TableCell><Badge variant="outline">{comment.campaign?.keyword || 'None'}</Badge></TableCell>
            <TableCell><StatusBadge status={comment.status} /></TableCell>
            <TableCell title={comment.publicReplyErrorCode ? `Meta error code: ${comment.publicReplyErrorCode}` : undefined}>{comment.publicReplyStatus ? <StatusBadge status={comment.publicReplyStatus} /> : <span className="text-muted">None</span>}</TableCell>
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

export function ActivityView({ comments }: { comments: Comment[] }) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [campaign, setCampaign] = useState('all');
  const [search, setSearch] = useState('');
  const filters: { id: Filter; label: string }[] = [{ id: 'ALL', label: 'All' }, { id: 'ACCEPTED', label: 'Delivered' }, { id: 'PENDING', label: 'Pending' }, { id: 'NEEDS_REVIEW', label: 'Needs review' }, { id: 'REJECTED', label: 'Rejected' }, { id: 'IGNORED', label: 'Ignored' }, { id: 'CANCELLED', label: 'Cancelled' }];
  const keywords = useMemo(() => [...new Set(comments.map(item => item.campaign?.keyword).filter(Boolean) as string[])].sort(), [comments]);
  const counts = useMemo(() => Object.fromEntries(filters.map(item => [item.id, comments.filter(c => matches(c, item.id)).length])) as Record<Filter, number>, [comments]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = useMemo(() => comments.filter(item => matches(item, filter) && (campaign === 'all' || item.campaign?.keyword === campaign) && (!search.trim() || `${item.text} ${item.commentId} ${item.mediaId}`.toLowerCase().includes(search.trim().toLowerCase()))), [comments, filter, campaign, search]);
  const paged = usePaged(visible, PAGE_SIZE, `${filter}|${campaign}|${search}`);
  const filtered = filter !== 'ALL' || campaign !== 'all' || Boolean(search.trim());

  return <>
    <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> DELIVERY HISTORY</div><h1>Every interaction<span className="heading-dot">.</span></h1><p>See what happened after each comment, from trigger to private reply.</p></div><div className="heading-badge">{comments.length} recent events</div></div>
    <section className="panel activity-panel" aria-label="Comment activity">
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
      {comments.length === 0 ? <EmptyComments /> : paged.total === 0 ? <div className="empty-state"><strong>No comments match these filters</strong><p>Try another status, campaign, or search term.</p></div> : <CommentsTable comments={paged.rows} />}
      <Pagination page={paged.page} pageCount={paged.pageCount} total={paged.total} pageSize={paged.pageSize} noun="comments" onPage={paged.setPage} />
      <div className="activity-footer"><span>Latest {comments.length} comments</span><span>Times shown in Kigali (CAT)</span></div>
    </section>
    <div className="review-note"><CircleAlert size={19} /><p><strong>Uncertain or stuck sends need manual review.</strong> The system does not retry them automatically, so no one receives a duplicate private reply.</p></div>
  </>;
}
