import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { create, getById, list, remove, update } from '@/lib/data';

// Each test runs against an isolated store via WORK_ORDERS_FILE, so tests are
// independent and never touch the real dev data.
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'wo-test-'));
  process.env.WORK_ORDERS_FILE = join(dir, 'work-orders.json');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
  delete process.env.WORK_ORDERS_FILE;
});

describe('data module', () => {
  it('lists an empty store as []', async () => {
    expect(await list()).toEqual([]);
  });

  it('create then list returns the item with server-assigned fields', async () => {
    const created = await create({ title: 'Fix pump', description: 'leak', priority: 'High' });

    expect(created.id).toBeTruthy();
    expect(created.status).toBe('Open'); // default applied server-side
    expect(created.createdAt).toBe(created.updatedAt);

    const all = await list();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id: created.id, title: 'Fix pump', priority: 'High' });
  });

  it('filters by status and by title query, composed', async () => {
    const alpha = await create({ title: 'Alpha pump', description: '', priority: 'High' });
    await create({ title: 'Beta valve', description: '', priority: 'Low' });
    await update(alpha.id, { title: 'Alpha pump', description: '', priority: 'High', status: 'Done' });

    expect(await list({ status: 'Done' })).toHaveLength(1);
    expect(await list({ q: 'PUMP' })).toHaveLength(1); // case-insensitive substring
    expect(await list({ status: 'Open', q: 'valve' })).toHaveLength(1);
    expect(await list({ status: 'Done', q: 'valve' })).toHaveLength(0);
  });

  it('sorts by the requested key and direction', async () => {
    await create({ title: 'Banana', description: '', priority: 'Low' });
    await create({ title: 'Apple', description: '', priority: 'High' });
    await create({ title: 'Cherry', description: '', priority: 'Medium' });

    expect((await list({ sort: 'title', dir: 'asc' })).map((o) => o.title)).toEqual([
      'Apple',
      'Banana',
      'Cherry',
    ]);
    expect((await list({ sort: 'title', dir: 'desc' })).map((o) => o.title)).toEqual([
      'Cherry',
      'Banana',
      'Apple',
    ]);

    const byPriority = await list({ sort: 'priority', dir: 'desc' });
    expect(byPriority[0]?.priority).toBe('High');
    expect(byPriority.at(-1)?.priority).toBe('Low');
  });

  it('update restamps updatedAt, keeps id/createdAt, and returns null when missing', async () => {
    const created = await create({ title: 'Original', description: '', priority: 'Low' });
    const updated = await update(created.id, {
      title: 'Changed',
      description: 'x',
      priority: 'High',
      status: 'Done',
    });

    expect(updated).not.toBeNull();
    expect(updated?.id).toBe(created.id);
    expect(updated?.createdAt).toBe(created.createdAt);
    expect(updated?.title).toBe('Changed');
    expect(new Date(updated!.updatedAt).getTime()).toBeGreaterThanOrEqual(
      new Date(created.updatedAt).getTime(),
    );

    expect(
      await update('missing', { title: 'abc', description: '', priority: 'Low', status: 'Open' }),
    ).toBeNull();
  });

  it('remove deletes an existing order and reports missing ones', async () => {
    const created = await create({ title: 'To delete', description: '', priority: 'Low' });

    expect(await remove(created.id)).toBe(true);
    expect(await getById(created.id)).toBeNull();
    expect(await remove('missing')).toBe(false);
  });
});
