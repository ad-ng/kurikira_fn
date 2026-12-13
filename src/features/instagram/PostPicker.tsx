import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Check, ExternalLink, Film, Image, Images, RefreshCw, Search, X } from 'lucide-react';
import { instagramApi, type InstagramPost, type InstagramPostKind, type InstagramPostThumbnail } from './instagram-api';

type Props = {
  accountId: string;
  label: string;
  id: string;
  inline?: boolean;
  currentPost?: InstagramPostThumbnail & { caption?: string | null };
} & (
  | { multiple?: false; value: string; onChange: (mediaId: string) => void }
  | { multiple: true; value: InstagramPost[]; onChange: (posts: InstagramPost[]) => void; conflicts: Record<string, string>; limit: number }
);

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

export function PostPicker(props: Props) {
  const { accountId, label, id } = props;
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
    if ((open || props.inline) && Date.now() - loadedAt.current >= 5 * 60000) void load();
  }, [open, props.inline, load]);

  const selected = props.multiple ? props.value[0] : posts.find((post) => post.id === props.value);
  const selectedIds = new Set(props.multiple ? props.value.map((post) => post.id) : [props.value]);
  const selectionCount = props.multiple ? props.value.length : Number(Boolean(props.value));
  function select(post: InstagramPost) {
    if (props.multiple) {
      props.onChange(selectedIds.has(post.id) ? props.value.filter(({ id }) => id !== post.id) : [...props.value, post]);
    } else {
      props.onChange(props.inline && selectedIds.has(post.id) ? '' : post.id);
      setOpen(false);
    }
  }
  const visible = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return posts;
    return posts.filter((post) => `${postKinds[post.kind].label} ${post.caption || ''} ${post.id} ${postDate(post.timestamp) || ''}`.toLocaleLowerCase().includes(term));
  }, [query, posts]);

  const selectionTitle = props.multiple
    ? selectionCount ? `${selectionCount} ${selectionCount === 1 ? 'post' : 'posts'} selected` : 'Choose Instagram posts'
    : selected ? postTitle(selected) : props.value ? props.currentPost?.caption?.trim() || 'Current post' : 'Choose an Instagram post';
  const selectionNote = props.multiple
    ? `Up to ${props.limit} posts`
    : selected ? `${postKinds[selected.kind].label} · ${postDate(selected.timestamp) || 'Date unavailable'} · ID ${selected.id}`
      : props.value ? `Post ID ${props.value}` : 'Browse by thumbnail, caption, date, or ID';

  const toolbar = <div className="reel-dialog-toolbar"><div className="reel-search"><Search size={19} /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search caption or post ID" aria-label="Search Instagram posts" /></div><span>{visible.length} of {posts.length} posts</span><button type="button" className="subtle-button" disabled={loading} onClick={() => void load({ refresh: true })}>Refresh posts</button></div>;
  const results = <div className="reel-dialog-results">{loading ? <div className="reel-empty"><RefreshCw className="spin" size={25} /><strong>Loading your Instagram posts</strong></div> : error ? <div className="reel-empty"><strong>Posts could not be loaded</strong><p>{error}</p><button type="button" className="subtle-button" onClick={() => void load()}>Try again</button></div> : !posts.length ? <div className="reel-empty"><Image size={28} /><strong>No posts found</strong><p>Publish a Reel, photo, or carousel on this account, then refresh the list.</p></div> : !visible.length ? <div className="reel-empty"><Search size={25} /><strong>No matching posts</strong><p>Try a word from the caption, a post type, a date, or the post ID.</p><button type="button" className="subtle-button" onClick={() => setQuery('')}>Clear search</button></div> : <div className="reel-grid">{visible.map((post) => {
            const checked = selectedIds.has(post.id);
            const conflict = props.multiple ? props.conflicts[post.id] : undefined;
            const disabled = props.multiple && !checked && (Boolean(conflict) || selectionCount >= props.limit);
            return <div className={`reel-card ${checked ? 'selected' : ''}`} key={post.id}>
              <button
                type="button"
                className="reel-card-main"
                onClick={() => select(post)}
                aria-label={`${postTitle(post)}, ID ${post.id}`}
                aria-pressed={props.multiple || props.inline ? checked : undefined}
                aria-description={conflict}
                disabled={disabled}
              >
                <PostImage post={post} />
                <span className="reel-card-copy">
                  <strong title={post.caption || undefined}>{postTitle(post)}</strong>
                  <small>{postKinds[post.kind].label} · {postDate(post.timestamp) || 'Date unavailable'}</small>
                  <small className="reel-id">ID {post.id}</small>
                  {conflict && <small className="text-danger">{conflict}</small>}
                </span>
                <span className="reel-card-check">{checked && <Check size={15} />}</span>
              </button>
              {post.permalink && <a className="reel-instagram-link" href={post.permalink} target="_blank" rel="noopener noreferrer" onClick={(event) => event.stopPropagation()}>View on Instagram <ExternalLink size={13} /></a>}
            </div>;
          })}</div>}</div>;

  if (props.inline) {
    if (!accountId) return null;
    return <section className="inline-post-library rounded-xl border border-border" aria-label={label}>
      {toolbar}
      {results}
      <footer className="reel-dialog-footer">
        <span aria-live="polite">{props.multiple
          ? `${selectionCount} of ${props.limit} selected`
          : selectionCount ? (selected ? `Selected ${postKinds[selected.kind].label.toLowerCase()}` : 'Post selected') : 'Select one post'}</span>
        <div className="flex flex-wrap items-center gap-3">
          {!props.multiple && selectionCount > 0 && <button type="button" className="subtle-button" onClick={() => {
            props.onChange('');
            searchRef.current?.focus({ preventScroll: true });
          }}>Clear selection</button>}
          {paging.nextCursor && <button type="button" className="subtle-button" disabled={loading} onClick={() => void load({ after: paging.nextCursor! })}>Load older posts</button>}
        </div>
      </footer>
    </section>;
  }

  return <Dialog.Root open={open} onOpenChange={(next) => { if (next) setQuery(''); setOpen(next); }}>
    <div className="field reel-field">
      <label id={`${id}-label`}>{label}</label>
      <Dialog.Trigger className={`reel-selection ${selectionCount ? 'has-reel' : ''}`} aria-labelledby={`${id}-label`} disabled={!accountId}>
        {selected || props.currentPost
          ? <PostImage post={selected ?? props.currentPost} />
          : <div className="reel-image"><Image size={25} strokeWidth={1.5} /></div>}
        <span className="reel-selection-copy"><strong>{selectionTitle}</strong><small>{selectionNote}</small></span>
        <span className="reel-selection-action">{selectionCount ? 'Change' : 'Browse'}</span>
      </Dialog.Trigger>
      {error ? <div className="reel-field-note error">{error} <button type="button" onClick={() => void load()}>Retry</button></div> : null}
    </div>

    <Dialog.Portal>
      <Dialog.Overlay className="ws reel-dialog-backdrop">
        <Dialog.Content
          className="reel-dialog"
          onOpenAutoFocus={(event) => { event.preventDefault(); searchRef.current?.focus(); }}
        >
          <header className="reel-dialog-header"><div><p className="section-kicker">INSTAGRAM LIBRARY</p><Dialog.Title>{props.multiple ? 'Choose Instagram posts' : 'Choose an Instagram post'}</Dialog.Title><Dialog.Description>Browse Reels, photos, and carousels. Search by caption, type, date, or ID.</Dialog.Description></div><Dialog.Close className="reel-close" aria-label="Close post picker"><X size={21} /></Dialog.Close></header>
          {toolbar}
          {results}
          <footer className="reel-dialog-footer"><span>{paging.refreshing ? 'Showing saved results while Instagram refreshes.' : !paging.complete && !paging.nextCursor ? 'This list covers recent posts only.' : props.multiple ? `${selectionCount} of ${props.limit} selected` : props.value ? `Selected post ID ${props.value}` : 'Select a post to continue'}</span>{paging.nextCursor && <button type="button" className="subtle-button" disabled={loading} onClick={() => void load({ after: paging.nextCursor! })}>Load older posts</button>}<Dialog.Close className={props.multiple ? "primary-button" : "subtle-button"}>{props.multiple && selectionCount ? `Use ${selectionCount} ${selectionCount === 1 ? 'post' : 'posts'}` : "Done"}</Dialog.Close></footer>
        </Dialog.Content>
      </Dialog.Overlay>
    </Dialog.Portal>
  </Dialog.Root>;
}
