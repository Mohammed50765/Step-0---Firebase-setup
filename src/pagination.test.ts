import test from 'node:test';
import assert from 'node:assert/strict';
import { collectAllPages } from './pagination';

test('collectAllPages fetches all 1,250 documents across multiple cursor pages without truncation', async () => {
  const dataset = Array.from({ length: 1250 }, (_, idx) => ({
    id: `doc_${String(idx + 1).padStart(4, '0')}`,
    value: idx + 1,
  }));

  const result = await collectAllPages<{ id: string; value: number }, number>(
    async (cursor, pageSize) => {
      const start = cursor === null ? 0 : cursor;
      const slice = dataset.slice(start, start + pageSize);
      const next = start + slice.length;
      return {
        items: slice,
        nextCursor: slice.length > 0 ? next : null,
        hasMore: slice.length === pageSize && next < dataset.length,
      };
    },
    { pageSize: 400, getId: (d) => d.id }
  );

  assert.equal(result.items.length, 1250);
  assert.equal(result.pagesFetched, 4);
  assert.equal(result.truncated, false);
  assert.equal(result.items[0].id, 'doc_0001');
  assert.equal(result.items[1249].id, 'doc_1250');
});

test('collectAllPages handles empty collections in a single page cleanly', async () => {
  const result = await collectAllPages<{ id: string }, string>(
    async () => ({ items: [], nextCursor: null, hasMore: false }),
    { pageSize: 400, getId: (d) => d.id }
  );
  assert.deepEqual(result.items, []);
  assert.equal(result.pagesFetched, 1);
  assert.equal(result.truncated, false);
});

test('collectAllPages deduplicates overlapping IDs caused by concurrent inserts between pages', async () => {
  const pages = [
    { items: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], nextCursor: 'c', hasMore: true },
    { items: [{ id: 'c' }, { id: 'd' }, { id: 'e' }], nextCursor: 'e', hasMore: false },
  ];
  let call = 0;
  const result = await collectAllPages<{ id: string }, string>(
    async () => pages[call++],
    { pageSize: 3, getId: (d) => d.id }
  );
  assert.deepEqual(result.items.map((x) => x.id), ['a', 'b', 'c', 'd', 'e']);
  assert.equal(result.pagesFetched, 2);
  assert.equal(result.truncated, false);
});

test('collectAllPages flags truncated: true explicitly when maxPages cap is reached with remaining data', async () => {
  const dataset = Array.from({ length: 650 }, (_, idx) => ({ id: `rec_${idx}` }));
  const result = await collectAllPages<{ id: string }, number>(
    async (cursor, pageSize) => {
      const start = cursor === null ? 0 : cursor;
      const slice = dataset.slice(start, start + pageSize);
      return {
        items: slice,
        nextCursor: start + slice.length,
        hasMore: slice.length === pageSize,
      };
    },
    { pageSize: 200, maxPages: 2, getId: (d) => d.id }
  );
  assert.equal(result.items.length, 400);
  assert.equal(result.pagesFetched, 2);
  assert.equal(result.truncated, true);
});
