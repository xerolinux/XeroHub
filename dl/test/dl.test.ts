import { createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker from '../src/index';
import { ipScope } from '../src/crypto';

const live = env;
const BASE = 'https://dl.xerolinux.xyz';
const hex = (n: number) => 'a'.repeat(n);
const ENTRY = { name: 'xerolinux-2026.09-x86_64.iso', size: 5661872128, md5: hex(32), sha1: hex(40), sha256: hex(64) };
const BODY = 'ISO-'.repeat(25);
const reg = (edition: string, over: Record<string, unknown> = {}) => ({ action: 'register', edition, key: `${edition === 'test-edition' ? 'test/test-edition' : edition}/${ENTRY.name}`, date: 1788378373, ...ENTRY, ...over });

let ctxs: ExecutionContext[] = [];
const settle = async () => { await Promise.all(ctxs.map((c) => waitOnExecutionContext(c))); ctxs = []; };
const call = (path: string, init: RequestInit & { ip?: string } = {}, e = live) => {
  const headers = new Headers(init.headers);
  if (init.ip !== undefined) headers.set('cf-connecting-ip', init.ip);
  const ctx = createExecutionContext();
  ctxs.push(ctx);
  return worker.fetch(new Request(BASE + path, { ...init, headers }), e, ctx);
};
const adminPost = (path: string, body: unknown, token = 'test-admin-token') =>
  call(path, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const dl = (ip: string, edition = 'std', name = ENTRY.name, e = live, range = '') =>
  call(`/dl/${edition}?dl=${encodeURIComponent(name)}`, { ip, headers: range ? { range } : {} }, e);
const links = async () => (await env.DB.prepare('SELECT n FROM links').all<{ n: number }>()).results.map((r) => r.n);
const counts = async () => (await env.DB.prepare('SELECT edition, file, n FROM counts ORDER BY edition, file').all()).results;

beforeEach(async () => {
  await settle();
  await env.DB.batch(['counts', 'links', 'active', 'catalog', 'replaced', 'catalog_backups', 'staff_attempts'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    throw new Error(`unexpected fetch ${String(input)}`);
  });
});
afterEach(() => vi.restoreAllMocks());

describe('ipScope', () => {
  it('keeps IPv4 and reduces IPv6 to its /64', () => {
    expect(ipScope('203.0.113.7')).toBe('203.0.113.7');
    expect(ipScope('2001:db8:1:2:3:4:5:6')).toBe('2001:db8:1:2::/64');
    expect(ipScope('2001:DB8:1:2::9')).toBe('2001:db8:1:2::/64');
    expect(ipScope('2001:db8::1')).toBe('2001:db8:0:0::/64');
    expect(ipScope('::ffff:198.51.100.4')).toBe('198.51.100.4');
    expect(ipScope('')).toBe('');
  });
});

describe('admin', () => {
  it('rejects a missing or wrong token', async () => {
    expect((await adminPost('/admin/register', reg('std'), 'nope')).status).toBe(401);
    expect((await call('/admin/register', { method: 'POST', body: '{}' })).status).toBe(401);
  });

  it('validates like register-iso.py', async () => {
    const err = async (body: unknown) => (await (await adminPost('/admin/register', body)).json<{ error: string }>()).error;
    expect(await err('nope')).toBe('invalid JSON');
    expect(await err({ action: 'drop', edition: 'std' })).toBe('unknown action');
    expect(await err({ ...reg('std'), extra: 1 })).toBe('unknown field: extra');
    expect(await err({ action: 'register', edition: 'std' })).toBe('missing field: date');
    expect(await err(reg('arm'))).toBe('unknown edition');
    expect(await err(reg('std', { name: '../x.iso', key: 'std/../x.iso' }))).toBe('invalid name');
    expect(await err(reg('std', { key: 'nvidia/' + ENTRY.name }))).toBe('key must be std/<name>');
    expect(await err(reg('std', { size: 0 }))).toBe('invalid size');
    expect(await err(reg('std', { date: 1000 }))).toBe('invalid date');
    expect(await err(reg('std', { sha256: 'XYZ' }))).toBe('invalid sha256');
    expect(await err('x'.repeat(5000))).toBe('input too large');
  });

  it('registers, replaces, is idempotent and refuses a changed entry under the same key', async () => {
    expect(await (await adminPost('/admin/register', reg('std'))).json()).toEqual({ ok: true, old_key: null });
    expect(await (await adminPost('/admin/register', reg('std'))).json()).toEqual({ ok: true, old_key: null });
    expect((await (await adminPost('/admin/register', reg('std', { size: 1 }))).json<{ error: string }>()).error).toBe('key already listed with different data');

    const next = reg('std', { name: 'xerolinux-2026.12-x86_64.iso', key: 'std/xerolinux-2026.12-x86_64.iso' });
    expect(await (await adminPost('/admin/register', next)).json()).toEqual({ ok: true, old_key: `std/${ENTRY.name}` });
    expect(await (await adminPost('/admin/register', next)).json()).toEqual({ ok: true, old_key: `std/${ENTRY.name}` });
    const q = await (await adminPost('/admin/register', { action: 'query', edition: 'std' })).json<{ entry: { name: string } }>();
    expect(q.entry.name).toBe('xerolinux-2026.12-x86_64.iso');
    expect((await env.DB.prepare('SELECT COUNT(*) AS n FROM catalog_backups').first<{ n: number }>())!.n).toBe(2);
  });

  it('imports counts even when the catalog was already registered', async () => {
    await adminPost('/admin/register', reg('std'));
    const r = await adminPost('/admin/import', { catalog: { std: [{ ...ENTRY, key: `std/${ENTRY.name}`, modified: 1788378373 }] }, counts: { std: { [ENTRY.name]: 3 } } });
    expect(await r.json()).toEqual({ ok: true, rows: 2 });
  });

  it('imports the VPS data once', async () => {
    const body = {
      catalog: { std: [{ ...ENTRY, key: `std/${ENTRY.name}`, modified: 1788378373 }], nvidia: [] },
      counts: { std: { [ENTRY.name]: 171, 'xerolinux-2026.06-x86_64.iso': 873, 'notes.txt': 4 }, nvidia: { 'xerolinux-nvidia-2026.06-x86_64.iso': 500 } },
    };
    expect(await (await adminPost('/admin/import', body)).json()).toEqual({ ok: true, rows: 5 });
    expect((await adminPost('/admin/import', body)).status).toBe(409);
    expect((await counts()).length).toBe(4);
  });
});

describe('stats', () => {
  const SITE = 'https://xerolinux.xyz';
  const seed = () => adminPost('/admin/import', {
    catalog: { std: [{ ...ENTRY, key: `std/${ENTRY.name}`, modified: 1788378373 }] },
    counts: { std: { [ENTRY.name]: 171, 'xerolinux-2026.06-x86_64.iso': 873, 'notes.txt': 4 }, nvidia: { 'xerolinux-nvidia-2026.06-x86_64.iso': 500 } },
  });
  const file = { file: ENTRY.name, version: '2026.09', size: ENTRY.size, date: 1788378373, md5: ENTRY.md5, sha1: ENTRY.sha1, sha256: ENTRY.sha256 };

  it('reports the current release per edition without download counts, with CORS for the site only', async () => {
    await seed();
    const r = await call('/stats', { headers: { origin: SITE } });
    expect(r.headers.get('access-control-allow-origin')).toBe(SITE);
    expect(await r.json()).toEqual({ editions: { std: file } });
    const other = await call('/stats', { headers: { origin: 'https://evil.example' } });
    expect(other.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('gives download counts only to a valid staff link, uncached', async () => {
    await seed();
    const t = (await (await call('/staff/link', { method: 'POST', ip: '9.9.9.9', headers: { origin: SITE, 'content-type': 'application/json' }, body: JSON.stringify({ key: 'test-staff-key' }) })).json<{ token: string }>()).token;
    const r = await call(`/s/${t}/stats`, { headers: { origin: SITE } });
    expect(r.headers.get('access-control-allow-origin')).toBe(SITE);
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(await r.json()).toEqual({ editions: { std: { ...file, release: 171, total: 1044 } }, allTime: 1544, releaseTotal: 171 });
    expect((await call(`/s/${'0'.repeat(64)}/stats`)).status).toBe(404);
    expect((await call(`/s/${t}/stats`, {}, { ...live, STAFF_KEY: 'rotated' })).status).toBe(404);
  });
});

describe('download', () => {
  beforeEach(async () => {
    await adminPost('/admin/register', reg('std'));
    await env.ISO.put(`std/${ENTRY.name}`, BODY);
  });

  it('streams the ISO from R2', async () => {
    const r = await dl('1.1.1.1');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-disposition')).toBe(`attachment; filename="${ENTRY.name}"`);
    expect(r.headers.get('content-length')).toBe(String(BODY.length));
    expect(r.headers.get('accept-ranges')).toBe('bytes');
    expect(await r.text()).toBe(BODY);
  });

  it('counts a download and uses up the limit only once every byte is sent', async () => {
    const r = await dl('1.1.1.1');
    expect(await counts()).toEqual([]);
    await r.text();
    await settle();
    expect(await counts()).toEqual([{ edition: 'std', file: ENTRY.name, n: 1 }]);
    expect(await links()).toEqual([1]);
  });

  it('does not count a download that is cancelled part way', async () => {
    const r = await dl('1.1.1.1');
    const reader = r.body!.getReader();
    await reader.read();
    await reader.cancel();
    await settle();
    expect(await counts()).toEqual([]);
    expect(await links()).toEqual([]);
  });

  it('serves byte ranges and counts only the request that delivers the last byte', async () => {
    const head = await dl('1.1.1.1', 'std', ENTRY.name, live, 'bytes=0-9');
    expect(head.status).toBe(206);
    expect(head.headers.get('content-range')).toBe(`bytes 0-9/${BODY.length}`);
    expect(await head.text()).toBe(BODY.slice(0, 10));
    await settle();
    expect(await counts()).toEqual([]);

    const tail = await dl('1.1.1.1', 'std', ENTRY.name, live, 'bytes=10-');
    expect(tail.status).toBe(206);
    expect(await tail.text()).toBe(BODY.slice(10));
    await settle();
    expect(await counts()).toEqual([{ edition: 'std', file: ENTRY.name, n: 1 }]);

    const bad = await dl('1.1.1.1', 'std', ENTRY.name, live, `bytes=${BODY.length}-`);
    expect(bad.status).toBe(416);
    expect(bad.headers.get('content-range')).toBe(`bytes */${BODY.length}`);
  });

  it('answers HEAD without counting', async () => {
    const r = await call(`/dl/std?dl=${ENTRY.name}`, { method: 'HEAD', ip: '1.1.1.1' });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-length')).toBe(String(BODY.length));
    await settle();
    expect(await counts()).toEqual([]);
  });

  it('checks the whitelist before anything else and 503s when the file is missing from R2', async () => {
    expect((await dl('1.1.1.1', 'std', 'other.iso')).status).toBe(404);
    expect((await dl('1.1.1.1', 'arm')).status).toBe(404);
    await env.ISO.delete(`std/${ENTRY.name}`);
    const r = await dl('1.1.1.1');
    expect(r.status).toBe(503);
    expect(await r.text()).toBe('Downloads are temporarily unavailable. Please try again later.');
    expect(await counts()).toEqual([]);
  });

  it('gives each visitor 5 finished downloads per ISO every 3 hours, shared by a whole IPv6 /64', async () => {
    await adminPost('/admin/register', reg('nvidia'));
    await env.ISO.put(`nvidia/${ENTRY.name}`, BODY);
    for (let i = 0; i < 5; i++) {
      const r = await dl(`2001:db8:1:2::${i + 1}`);
      expect(r.status).toBe(200);
      await r.text();
      await settle();
    }
    const r = await dl('2001:db8:1:2:ffff::9');
    expect(r.status).toBe(403);
    expect(await r.text()).toBe('Download limit reached: 5 per ISO every 3 hours. Try again later.');
    const nv = await dl('2001:db8:1:2::1', 'nvidia');
    expect(nv.status).toBe(200);
    await nv.text();
    await settle();
    const other = await dl('2001:db8:1:3::1');
    expect(other.status).toBe(200);
    await other.text();
    await settle();
    expect(await counts()).toMatchObject([{ edition: 'nvidia', n: 1 }, { edition: 'std', n: 6 }]);
    const stored = (await env.DB.prepare('SELECT user FROM links').all<{ user: string }>()).results.map((r) => r.user);
    expect(stored.every((u) => /^[0-9a-f]{64}$/.test(u))).toBe(true);

    await env.DB.prepare('UPDATE links SET t = t - 10800').run();
    const again = await dl('2001:db8:1:2::1');
    expect(again.status).toBe(200);
    await again.text();
    await settle();
    expect(await links()).toEqual([1, 1, 1]);
  });

  it('caps downloads running at once per visitor and frees the slot when one ends', async () => {
    const open = [];
    for (let i = 0; i < 4; i++) open.push(await dl('3.3.3.3'));
    const busy = await dl('3.3.3.3');
    expect(busy.status).toBe(429);
    expect(await busy.text()).toBe('Too many downloads at once. Wait for one to finish.');
    await open[0].text();
    await Promise.all(open.slice(1).map((r) => r.body!.cancel()));
    await settle();
    expect(await links()).toEqual([1]);
    const next = await dl('3.3.3.3');
    expect(next.status).toBe(200);
    await next.text();
  });

  it('refuses a request with no client IP', async () => {
    expect((await call(`/dl/std?dl=${ENTRY.name}`)).status).toBe(403);
  });

  it('tells the site, per ISO, how many downloads a visitor has left and when that window resets, and whether they are at the cap', async () => {
    const quota = async (ip = '4.4.4.4') => {
      const r = await call('/quota', { ip, headers: { origin: 'https://xerolinux.xyz' } });
      expect(r.headers.get('access-control-allow-origin')).toBe('https://xerolinux.xyz');
      return r.json<{ busy: boolean; editions: Record<string, { left: number; reset: number }> }>();
    };
    const fresh = { left: 5, reset: 0 };
    expect(await quota()).toEqual({ busy: false, editions: { std: fresh, nvidia: fresh } });
    const open = [];
    for (let i = 0; i < 4; i++) open.push(await dl('4.4.4.4'));
    expect(await quota()).toEqual({ busy: true, editions: { std: fresh, nvidia: fresh } });
    const before = Math.floor(Date.now() / 1000);
    await Promise.all(open.map((r) => r.text()));
    await settle();
    const q = await quota();
    expect(q.busy).toBe(false);
    expect(q.editions.nvidia).toEqual(fresh);
    expect(q.editions.std.left).toBe(1);
    expect(q.editions.std.reset).toBeGreaterThanOrEqual(before + 10800);
    expect(q.editions.std.reset).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + 10800);
    const last = await dl('4.4.4.4');
    await last.text();
    await settle();
    expect((await quota()).editions.std).toEqual({ left: 0, reset: q.editions.std.reset });
    await env.DB.prepare('UPDATE links SET t = t - 10800').run();
    expect(await quota()).toEqual({ busy: false, editions: { std: fresh, nvidia: fresh } });
    const none = { left: 0, reset: 0 };
    expect(await (await call('/quota')).json()).toEqual({ busy: false, editions: { std: none, nvidia: none } });
  });
});

describe('staff', () => {
  const SITE = 'https://xerolinux.xyz';
  const askLink = (key = 'test-staff-key', ip = '9.9.9.9', e = live) =>
    call('/staff/link', { method: 'POST', ip, headers: { origin: SITE, 'content-type': 'application/json' }, body: JSON.stringify({ key }) }, e);
  const token = async () => (await (await askLink()).json<{ token: string }>()).token;

  beforeEach(async () => {
    await adminPost('/admin/register', reg('std'));
    await adminPost('/admin/register', reg('test-edition'));
    await env.ISO.put(`std/${ENTRY.name}`, BODY);
    await env.ISO.put(`test/test-edition/${ENTRY.name}`, BODY);
  });

  it('hands the site a staff link token for the right key only', async () => {
    const pre = await call('/staff/link', { method: 'OPTIONS', headers: { origin: SITE } });
    expect(pre.status).toBe(204);
    expect(pre.headers.get('access-control-allow-methods')).toContain('POST');
    expect(pre.headers.get('access-control-allow-headers')).toBe('content-type');

    const bad = await askLink('wrong', '5.5.5.5');
    expect(bad.status).toBe(403);
    expect(await bad.json()).toEqual({ ok: false, error: 'wrong key' });

    const good = await askLink();
    expect(good.status).toBe(200);
    expect(good.headers.get('access-control-allow-origin')).toBe(SITE);
    expect((await good.json<{ token: string }>()).token).toMatch(/^[0-9a-f]{64}$/);
  });

  it('rate limits wrong keys', async () => {
    for (let i = 0; i < 10; i++) await askLink('x', '6.6.6.6');
    expect((await askLink('test-staff-key', '6.6.6.6')).status).toBe(429);
  });

  it('no longer has a staff page or cookie login', async () => {
    expect((await call('/staff')).status).toBe(404);
    expect((await call('/staff', { method: 'POST', ip: '9.9.9.9', body: new URLSearchParams({ key: 'test-staff-key' }) })).status).toBe(404);
  });

  it('staff links skip the limit and the counter, and can reach test-edition', async () => {
    const t = await token();
    for (let i = 0; i < 7; i++) {
      const r = await call(`/s/${t}/std`, { ip: '7.7.7.7' });
      expect(r.status).toBe(200);
      await r.text();
    }
    const te = await call(`/s/${t}/test-edition`, { ip: '7.7.7.7' });
    expect(te.status).toBe(200);
    await te.text();
    expect((await dl('7.7.7.7', 'test-edition')).status).toBe(404);
    await settle();
    expect(await counts()).toEqual([]);
    expect(await links()).toEqual([]);
  });

  it('staff links always serve the current release, answer the site on HEAD, and die with the key', async () => {
    const t = await token();
    const r = await call(`/s/${t}/std`, { ip: '4.4.4.4' });
    expect(r.headers.get('content-disposition')).toBe(`attachment; filename="${ENTRY.name}"`);
    await r.text();

    const next = 'xerolinux-2026.12-x86_64.iso';
    await adminPost('/admin/register', reg('std', { name: next, key: `std/${next}` }));
    await env.ISO.put(`std/${next}`, BODY);
    const r2 = await call(`/s/${t}/std`, { ip: '4.4.4.4' });
    expect(r2.headers.get('content-disposition')).toBe(`attachment; filename="${next}"`);
    await r2.text();

    const check = await call(`/s/${t}/std`, { method: 'HEAD', ip: '4.4.4.4', headers: { origin: SITE } });
    expect(check.status).toBe(200);
    expect(check.headers.get('access-control-allow-origin')).toBe(SITE);

    expect((await call(`/s/${'0'.repeat(64)}/std`, { ip: '4.4.4.4' })).status).toBe(404);
    expect((await call(`/s/${t}/std`, { ip: '4.4.4.4' }, { ...live, STAFF_KEY: 'rotated' })).status).toBe(404);
  });
});
