import { useMemo, useState } from 'react';
import { Activity, Check, CircleAlert, MessageCircle, Search } from 'lucide-react';
import { formatDate } from '../../shared/format-date';
import type { Comment, CommentStatus } from './activity-api';

type Filter = 'ALL' | 'ACCEPTED' | 'PENDING' | 'REJECTED' | 'NEEDS_REVIEW' | 'IGNORED' | 'CANCELLED';

const statusLabels: Record<CommentStatus, string> = {
  ACCEPTED: 'Delivered', REJECTED: 'Rejected', PENDING: 'Pending', SENDING: 'Sending', UNCERTAIN: 'Needs review', IGNORED: 'Ignored',
  CANCELLED: 'Cancelled'
};

function statusClass(status: CommentStatus) {
  if (status === 'ACCEPTED') return 'success';
  if (status === 'REJECTED') return 'error';
  if (status === 'UNCERTAIN' || status === 'SENDING') return 'warning';
  if (status === 'PENDING') return 'info';
  return 'neutral';
}

function StatusBadge({ status }: { status: CommentStatus }) {
  return <span className={`status-badge ${statusClass(status)}`}><span className="status-dot" />{statusLabels[status]}</span>;
}

export function ActivityTable({ comments, compact = false }: { comments: Comment[]; compact?: boolean }) {
  if (!comments.length) return <div className="empty-state"><div className="empty-icon"><MessageCircle size={27} /></div><strong>No comments yet</strong><p>New comment events will appear here once Meta sends them to your webhook.</p></div>;
  return <div className="table-wrap"><table><thead><tr><th>COMMENT</th><th>CAMPAIGN</th><th>PRIVATE MESSAGE</th><th>COMMENT REPLY</th><th>RECEIVED</th><th className="row-end">DETAIL</th></tr></thead><tbody>{comments.slice(0, compact ? 6 : undefined).map((comment) => <tr key={comment.id}><td><div className="comment-cell"><div className="comment-avatar"><MessageCircle size={17} /></div><div><strong title={comment.text}>{comment.text}</strong><small>ID {comment.commentId}</small></div></div></td><td><span className="campaign-chip">{comment.campaign?.keyword || '—'}</span></td><td><StatusBadge status={comment.status} /></td><td title={comment.publicReplyErrorCode ? `Meta error code: ${comment.publicReplyErrorCode}` : undefined}>{comment.publicReplyStatus ? <StatusBadge status={comment.publicReplyStatus} /> : <span className="comment-reply-none">—</span>}</td><td className="date-cell">{formatDate(comment.createdAt)}</td><td className="row-end detail-cell">{comment.metaMessageId ? <span title={`Meta message ID: ${comment.metaMessageId}`}><Check size={15} /> Sent</span> : comment.metaErrorCode ? <span title={`Meta error code: ${comment.metaErrorCode}`}>Code {comment.metaErrorCode}</span> : <span>—</span>}</td></tr>)}</tbody></table></div>;
}

export function ActivityView({ comments }: { comments: Comment[] }) {
  const [filter, setFilter] = useState<Filter>('ALL');
  const [search, setSearch] = useState('');
  const filters: { id: Filter; label: string }[] = [{ id: 'ALL', label: 'All' }, { id: 'ACCEPTED', label: 'Delivered' }, { id: 'PENDING', label: 'Pending' }, { id: 'NEEDS_REVIEW', label: 'Needs review' }, { id: 'REJECTED', label: 'Rejected' }, { id: 'IGNORED', label: 'Ignored' }, { id: 'CANCELLED', label: 'Cancelled' }];
  const visible = useMemo(() => comments.filter((comment) => (filter === 'ALL' || (filter === 'NEEDS_REVIEW' ? ['UNCERTAIN', 'SENDING'].includes(comment.status) : comment.status === filter)) && (!search || `${comment.text} ${comment.commentId} ${comment.mediaId}`.toLowerCase().includes(search.toLowerCase()))), [comments, filter, search]);
  return <><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> DELIVERY HISTORY</div><h1>Every interaction<span className="heading-dot">.</span></h1><p>See what happened after each comment, from trigger to private reply.</p></div><div className="heading-badge"><Activity size={18} /> {comments.length} recent events</div></div><section className="panel activity-panel"><div className="activity-toolbar"><div className="filter-tabs" role="group" aria-label="Filter comment status">{filters.map((item) => <button key={item.id} className={filter === item.id ? 'selected' : ''} onClick={() => setFilter(item.id)}>{item.label}</button>)}</div><div className="search-wrap"><Search size={17} /><input aria-label="Search comments" placeholder="Search comments..." value={search} onChange={(event) => setSearch(event.target.value)} /></div></div><ActivityTable comments={visible} /><div className="activity-footer"><span>Showing {visible.length} of the latest {comments.length} comments</span><span>Times shown in Kigali (CAT)</span></div></section><div className="review-note"><CircleAlert size={19} /><p><strong>Uncertain or stuck sends need manual review.</strong> The system does not retry them automatically, so no one receives a duplicate private reply.</p></div></>;
}
