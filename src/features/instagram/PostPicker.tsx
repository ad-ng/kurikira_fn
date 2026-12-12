import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ExternalLink, Film, Image, Images, RefreshCw, Search, X } from 'lucide-react';
import { instagramApi, type InstagramPost, type InstagramPostKind, type InstagramPostThumbnail } from './instagram-api';

type Props = {
  accountId: string;
  value: string;
  onChange: (mediaId: string) => void;
  label: string;
  id: string;
};

function postDate(timestamp: string | null) {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? null : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

const postKinds = {
  reel: { label: 'Reel', icon: Film },
  photo: { label: 'Photo', icon: Image },
  carousel: { label: 'Carousel', icon: Images },
} satisfies Record<InstagramPostKind, { label: string; icon: typeof Film }>;

function postTitle(post: InstagramPost) {
  const date = postDate(post.timestamp);
  const { label } = postKinds[post.kind];
  return post.caption?.trim() || (date ? `${label} posted ${date}` : `Untitled ${label.toLowerCase()}`);
}

export function PostImage({ post, className = 'reel-image', alt = '' }: { post?: InstagramPostThumbnail; className?: string; alt?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const thumbnailUrl = post?.thumbnailUrl;
  const Placeholder = post?.kind ? postKinds[post.kind].icon : Image;
  const hasImage = Boolean(thumbnailUrl && thumbnailUrl !== failedUrl);
  const waiting = hasImage && loadedUrl !== thumbnailUrl;
  return <div className={`${className} relative`} role={hasImage ? undefined : 'img'} aria-label={hasImage ? undefined : 'Post preview unavailable'} aria-busy={waiting || undefined}>
    {hasImage ? <img key={thumbnailUrl} src={thumbnailUrl!} alt={alt} loading="lazy" onLoad={() => setLoadedUrl(thumbnailUrl!)} onError={() => setFailedUrl(thumbnailUrl!)} style={{ opacity: waiting ? 0 : 1, transition: 'opacity 200ms ease-out' }} /> : <Placeholder size={27} strokeWidth={1.5} />}
    {waiting && <span aria-hidden="true" className="absolute inset-0 animate-pulse bg-raised motion-reduce:animate-none" />}
  </div>;
}

export function PostPicker({ accountId, value, onChange, label, id }: Props) {
  const [posts, setPosts] = useState<InstagramPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [paging, setPaging] = useState<{ nextCursor: string | null; complete: boolean; refreshing?: boolean }>({ nextCursor: null, complete: true });
  const generation = useRef(0);
  const activeRequest = useRef(false);
  const loadedAt = useRef(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadedAt.current = 0;
    setPosts([]);
    setPaging({ nextCursor: null, complete: true });
    setLoading(false);
    setError('');
    return () => { generation.current++; activeRequest.current = false; };
  }, [accountId]);

  const load = useCallback(async (options: { refresh?: boolean; after?: string } = {}) => {
    if (!accountId || activeRequest.current) return;
    const request = generation.current;
    activeRequest.current = true;
    setLoading(true);
    setError('');
    try {
      const page = await instagramApi.postPage(accountId, options);
      if (generation.current !== request) return;
      setPosts(page.items);
      setPaging(page);
      loadedAt.current = page.refreshing ? 0 : Date.now();
    } catch (cause) {
      if (generation.current === request) setError(cause instanceof Error ? cause.message : 'Could not load Instagram posts.');
    } finally {
      if (generation.current === request) {
        activeRequest.current = false;
        setLoading(false);
      }
    }
  }, [accountId]);

  useEffect(() => {
    if (open && Date.now() - loadedAt.current >= 5 * 60000) void load();
  }, [open, load]);

  const selected = posts.find((post) => post.id === value);
  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return posts;
    return posts.filter((post) => `${postKinds[post.kind].label} ${post.caption || ''} ${post.id} ${postDate(post.timestamp) || ''}`.toLocaleLowerCase().includes(term));
  }, [query, posts]);

  return <Dialog.Root open={open} onOpenChange={(next) => { if (next) setQuery(''); setOpen(next); }}>
    <div className="field reel-field">
      <label id={`${id}-label`}>{label}</label>
      <Dialog.Trigger className={`reel-selection ${value ? 'has-reel' : ''}`} aria-labelledby={`${id}-label`} disabled={!accountId}>
        {selected ? <PostImage post={selected} /> : <div className="reel-image"><Image size={25} strokeWidth={1.5} /></div>}
        <span className="reel-selection-copy"><strong>{selected ? postTitle(selected) : value ? 'Current post' : 'Choose an Instagram post'}</strong><small>{selected ? `${postKinds[selected.kind].label} · ${postDate(selected.timestamp) || 'Date unavailable'} · ID ${selected.id}` : value ? `ID ${value} · Browse to change` : loading ? 'Loading your Instagram posts…' : 'Browse by thumbnail, caption, date, or ID'}</small></span>
        <span className="reel-selection-action">{value ? 'Change' : 'Browse'}</span>
      </Dialog.Trigger>
      {error ? <div className="reel-field-note error">{error} <button type="button" onClick={() => void load()}>Retry</button></div> : <small>{loading ? 'Loading posts from Instagram…' : `${posts.length} posts loaded`}</small>}
    </div>

    <Dialog.Portal>
      <Dialog.Overlay className="ws reel-dialog-backdrop">
        <Dialog.Content
          className="reel-dialog"
          onOpenAutoFocus={(event) => { event.preventDefault(); searchRef.current?.focus(); }}
        >
          <header className="reel-dialog-header"><div><p className="section-kicker">INSTAGRAM LIBRARY</p><Dialog.Title>Choose an Instagram post</Dialog.Title><Dialog.Description>Browse Reels, photos, and carousels. Search by caption, type, date, or ID.</Dialog.Description></div><Dialog.Close className="reel-close" aria-label="Close post picker"><X size={21} /></Dialog.Close></header>
          <div className="reel-dialog-toolbar"><div className="reel-search"><Search size={19} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search caption, type, date, or ID" aria-label="Search Instagram posts" /></div><span>{visible.length} of {posts.length} posts</span><button type="button" className="subtle-button" disabled={loading} onClick={() => void load({ refresh: true })}>Refresh posts</button></div>
          <div className="reel-dialog-results">{loading ? <div className="reel-empty"><RefreshCw className="spin" size={25} /><strong>Loading your Instagram posts</strong></div> : error ? <div className="reel-empty"><strong>Posts could not be loaded</strong><p>{error}</p><button type="button" className="subtle-button" onClick={() => void load()}>Try again</button></div> : !posts.length ? <div className="reel-empty"><Image size={28} /><strong>No posts found</strong><p>Publish a Reel, photo, or carousel on this account, then refresh the list.</p></div> : !visible.length ? <div className="reel-empty"><Search size={25} /><strong>No matching posts</strong><p>Try a word from the caption, a post type, a date, or the post ID.</p><button type="button" className="subtle-button" onClick={() => setQuery('')}>Clear search</button></div> : <div className="reel-grid">{visible.map((post) => <div className={`reel-card ${value === post.id ? 'selected' : ''}`} key={post.id}>
            <button type="button" className="reel-card-main" onClick={() => { onChange(post.id); setOpen(false); }} aria-label={`Select ${postTitle(post)}, ID ${post.id}`}><PostImage post={post} /><span className="reel-card-copy"><strong title={post.caption || undefined}>{postTitle(post)}</strong><small>{postKinds[post.kind].label} · {postDate(post.timestamp) || 'Date unavailable'}</small><small className="reel-id">ID {post.id}</small></span><span className="reel-card-check">{value === post.id && <Check size={15} />}</span></button>
            {post.permalink && <a className="reel-instagram-link" href={post.permalink} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}>View on Instagram <ExternalLink size={13} /></a>}
          </div>)}</div>}</div>
          <footer className="reel-dialog-footer"><span>{paging.refreshing ? 'Showing saved results while Instagram refreshes.' : !paging.complete && !paging.nextCursor ? 'This list covers recent posts only.' : value ? `Selected post ID ${value}` : 'Select a post to continue'}</span>{paging.nextCursor && <button type="button" className="subtle-button" disabled={loading} onClick={() => void load({ after: paging.nextCursor! })}>Load older posts</button>}<Dialog.Close className="subtle-button">Done</Dialog.Close></footer>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}
