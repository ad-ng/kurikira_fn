import { useEffect, useMemo, useState } from 'react';

export function usePaged<T>(items: readonly T[], pageSize: number, resetKey: unknown = '') {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  useEffect(() => setPage(1), [resetKey]);
  const safePage = Math.min(page, pageCount);
  const rows = useMemo(() => items.slice((safePage - 1) * pageSize, safePage * pageSize), [items, safePage, pageSize]);
  return { page: safePage, setPage, pageCount, rows, total: items.length, pageSize };
}
