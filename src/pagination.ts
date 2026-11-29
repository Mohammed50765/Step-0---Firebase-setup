// MAYDAN 6v6 — Cursor-Based Pagination Utility (Zero External Dependencies)
// Prevents silent document truncation at 200/500-doc caps across export, backup,
// migration, verification, and administrative cleanup operations.

export interface CursorPageResult<TItem, TCursor> {
  items: TItem[];
  nextCursor: TCursor | null;
  hasMore: boolean;
}

export interface CollectAllPagesOptions<TItem> {
  pageSize?: number;
  maxPages?: number;
  getId?: (item: TItem) => string;
}

export interface CollectAllPagesResult<TItem> {
  items: TItem[];
  pagesFetched: number;
  truncated: boolean;
}

export const DEFAULT_PAGINATION_PAGE_SIZE = 400;
export const DEFAULT_PAGINATION_MAX_PAGES = 100;

/**
 * Fetches all pages sequentially using cursor-based pagination (`startAfter`),
 * deduplicating by document ID across pages in case of concurrent writes,
 * handling empty pages cleanly, and flagging `truncated: true` if `maxPages`
 * is reached while more documents remain.
 */
export async function collectAllPages<TItem, TCursor>(
  fetchPage: (cursor: TCursor | null, pageSize: number) => Promise<CursorPageResult<TItem, TCursor>>,
  options: CollectAllPagesOptions<TItem> = {}
): Promise<CollectAllPagesResult<TItem>> {
  const pageSize = Math.max(1, Math.min(500, Math.floor(options.pageSize ?? DEFAULT_PAGINATION_PAGE_SIZE)));
  const maxPages = Math.max(1, Math.floor(options.maxPages ?? DEFAULT_PAGINATION_MAX_PAGES));
  const getId = options.getId;

  const items: TItem[] = [];
  const seenIds = getId ? new Set<string>() : null;

  let cursor: TCursor | null = null;
  let pagesFetched = 0;
  let truncated = false;

  while (pagesFetched < maxPages) {
    const page = await fetchPage(cursor, pageSize);
    pagesFetched++;

    const rows = Array.isArray(page.items) ? page.items : [];
    for (const row of rows) {
      if (seenIds && getId) {
        const id = String(getId(row) || '');
        if (id && seenIds.has(id)) continue;
        if (id) seenIds.add(id);
      }
      items.push(row);
    }

    const reachedEnd = !page.hasMore || rows.length === 0 || page.nextCursor === null || page.nextCursor === undefined;
    if (reachedEnd) {
      break;
    }

    if (pagesFetched >= maxPages) {
      truncated = true;
      break;
    }

    cursor = page.nextCursor;
  }

  return { items, pagesFetched, truncated };
}
