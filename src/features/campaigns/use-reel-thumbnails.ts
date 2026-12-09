import { useEffect, useMemo, useState } from 'react';
import { instagramApi, type Account, type Reel } from '../instagram/instagram-api';
import type { Campaign } from './campaigns-api';

const TTL = 5 * 60_000;
const MAX_PAGES = 6;
type Entry = { loadedAt: number; reels: Map<string, Reel>; tried: Set<string>; promise: Promise<void> | null };
const cache = new Map<string, Entry>();

async function fill(accountId: string, entry: Entry, wanted: Set<string>) {
  let after: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await instagramApi.reelPage(accountId, after ? { after } : {});
    for (const reel of result.items) entry.reels.set(reel.id, reel);
    if (!result.nextCursor || [...wanted].every(id => entry.reels.has(id))) break;
    after = result.nextCursor;
  }
  for (const id of wanted) entry.tried.add(id);
}

export function useReelThumbnails(campaigns: Campaign[], accounts: Account[]) {
  const [version, setVersion] = useState(0);
  const [pending, setPending] = useState(false);
  const missingKey = campaigns.filter(c => !c.mediaPreview?.thumbnailUrl).map(c => `${c.accountId}:${c.mediaId}`).sort().join('|');
  const usable = accounts.map(a => `${a.id}:${a.connectionStatus ?? 'connected'}`).join('|');

  useEffect(() => {
    const wantedByAccount = new Map<string, Set<string>>();
    for (const item of missingKey ? missingKey.split('|') : []) {
      const [accountId, mediaId] = item.split(':');
      const account = accounts.find(a => a.id === accountId);
      if (!account || (account.connectionStatus && account.connectionStatus !== 'connected')) continue;
      (wantedByAccount.get(accountId) ?? wantedByAccount.set(accountId, new Set()).get(accountId)!).add(mediaId);
    }
    let cancelled = false;
    const jobs: Promise<void>[] = [];
    for (const [accountId, wanted] of wantedByAccount) {
      let entry = cache.get(accountId);
      if (entry && Date.now() - entry.loadedAt > TTL) { cache.delete(accountId); entry = undefined; }
      if (entry && [...wanted].every(id => entry!.reels.has(id) || entry!.tried.has(id))) continue;
      if (!entry) { entry = { loadedAt: Date.now(), reels: new Map(), tried: new Set(), promise: null }; cache.set(accountId, entry); }
      const current = entry;
      current.promise = (current.promise ?? Promise.resolve()).then(() => fill(accountId, current, wanted)).catch(() => { cache.delete(accountId); });
      jobs.push(current.promise);
    }
    if (!jobs.length) { setVersion(v => v + 1); return; }
    setPending(true);
    void Promise.all(jobs).finally(() => { if (!cancelled) { setPending(false); setVersion(v => v + 1); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingKey, usable]);

  const resolve = useMemo(() => (campaign: Campaign): Pick<Reel, 'thumbnailUrl'> | undefined => {
    if (campaign.mediaPreview?.thumbnailUrl) return campaign.mediaPreview;
    return cache.get(campaign.accountId)?.reels.get(campaign.mediaId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);
  return { resolve, pending };
}
