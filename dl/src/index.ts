import type { Env } from './env';
import { Fail, PREFIX, PUBLIC_EDITIONS, current, importVps, register, type Entry } from './catalog';
import { hmac, ipScope, safeEqual } from './crypto';

const LIMIT = 5;
const WINDOW = 3 * 3600;
const MAX_ACTIVE = 4;
const ACTIVE_TTL = 6 * 3600;
const STAFF_TRIES = 10;
const STAFF_WINDOW = 900;

const MSG = {
  notFound: 'File not found.',
  unavailable: 'Downloads are temporarily unavailable. Please try again later.',
  limit: 'Download limit reached: 5 per ISO every 3 hours. Try again later.',
  busy: 'Too many downloads at once. Wait for one to finish.',
};

const text = (body: string, status: number, headers: Record<string, string> = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

const visitor = (req: Request, env: Env) => {
  const scope = ipScope(req.headers.get('cf-connecting-ip') ?? '');
  return scope ? hmac(env.SALT, `ip:${scope}`) : Promise.resolve('');
};

async function usage(env: Env, user: string, edition: string, now: number) {
  const row = await env.DB.prepare('SELECT n, t FROM links WHERE user = ? AND edition = ?').bind(user, edition).first<{ n: number; t: number }>();
  return row && now - row.t < WINDOW ? { n: row.n, reset: row.t + WINDOW } : { n: 0, reset: 0 };
}

// Staff links: rotating STAFF_KEY revokes every one.
const linkToken = (env: Env) => hmac(env.SALT, `staff-link:${env.STAFF_KEY}`);

function cors(req: Request, env: Env): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const ok = env.ORIGINS.split(',').map((o) => o.trim()).includes(origin);
  return ok ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET, HEAD, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '600', vary: 'Origin' } : { vary: 'Origin' };
}

async function stats(env: Env, counts = false) {
  const rows = (await env.DB.prepare('SELECT edition, file, n FROM counts').all<{ edition: string; file: string; n: number }>()).results;
  const editions: Record<string, unknown> = {};
  let allTime = 0, releaseTotal = 0;
  for (const id of PUBLIC_EDITIONS) {
    const f = await current(env.DB, id);
    const mine = rows.filter((r) => r.edition === id);
    const total = mine.filter((r) => r.file.toLowerCase().endsWith('.iso')).reduce((s, r) => s + r.n, 0);
    allTime += total;
    if (!f) continue;
    const release = mine.find((r) => r.file === f.name)?.n ?? 0;
    releaseTotal += release;
    const info = {
      file: f.name, version: f.name.match(/\d{4}\.\d{2}(?:\.\d+)?/)?.[0] ?? '', size: f.size, date: f.modified,
      md5: f.md5, sha1: f.sha1, sha256: f.sha256,
    };
    editions[id] = counts ? { ...info, release, total } : info;
  }
  return counts ? { editions, allTime, releaseTotal } : { editions };
}

type Span = { offset: number; length: number } | 'full' | 'bad';

// One "bytes=" range only; anything else is served whole, as RFC 9110 allows.
function span(header: string | null, size: number): Span {
  const m = header?.match(/^bytes=(\d*)-(\d*)$/);
  if (!m || (!m[1] && !m[2])) return 'full';
  if (!m[1]) {
    const n = Math.min(Number(m[2]), size);
    return n > 0 ? { offset: size - n, length: n } : 'bad';
  }
  const start = Number(m[1]);
  const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start < size && start <= end ? { offset: start, length: end - start + 1 } : 'bad';
}

async function download(req: Request, env: Env, ctx: ExecutionContext, edition: string, name: string | null) {
  const staff = name === null;
  if (!(edition in PREFIX) || (!staff && !(PUBLIC_EDITIONS as readonly string[]).includes(edition))) return text(MSG.notFound, 404);

  const file: Entry | null = await current(env.DB, edition);
  if (!file || (name !== null && file.name !== name.trim())) return text(MSG.notFound, 404);

  const user = staff ? '' : await visitor(req, env);
  if (!staff && !user) return text(MSG.limit, 403);

  const meta = await env.ISO.head(file.key).catch(() => null);
  if (!meta) return text(MSG.unavailable, 503);
  const size = meta.size;
  const headers: Record<string, string> = {
    'content-type': 'application/x-iso9660-image',
    'content-disposition': `attachment; filename="${file.name}"`,
    'accept-ranges': 'bytes',
    etag: meta.httpEtag,
    'cache-control': 'no-store',
  };
  const range = span(req.headers.get('range'), size);
  if (range === 'bad') return text('Range not satisfiable.', 416, { 'content-range': `bytes */${size}` });
  const part = range === 'full' ? { offset: 0, length: size } : range;
  headers['content-length'] = String(part.length);
  if (range !== 'full') headers['content-range'] = `bytes ${part.offset}-${part.offset + part.length - 1}/${size}`;
  const status = range === 'full' ? 200 : 206;

  if (req.method === 'HEAD') return new Response(null, { status, headers });

  let slot = '';
  if (!staff) {
    const now = Math.floor(Date.now() / 1000);
    try {
      if ((await usage(env, user, edition, now)).n >= LIMIT) return text(MSG.limit, 403);
      await env.DB.prepare('DELETE FROM active WHERE t < ?').bind(now - ACTIVE_TTL).run();
      const running = await env.DB.prepare('SELECT COUNT(*) AS n FROM active WHERE user = ?').bind(user).first<{ n: number }>();
      if (running && running.n >= MAX_ACTIVE) return text(MSG.busy, 429);
      slot = crypto.randomUUID();
      await env.DB.prepare('INSERT INTO active (id, user, t) VALUES (?, ?, ?)').bind(slot, user, now).run();
    } catch {
      return text(MSG.unavailable, 503);
    }
  }
  const release = () => (slot ? env.DB.prepare('DELETE FROM active WHERE id = ?').bind(slot).run().catch(() => {}) : undefined);

  const obj = await env.ISO.get(file.key, { range: part }).catch(() => null);
  if (!obj) {
    await release();
    return text(MSG.unavailable, 503);
  }

  // Native pipe: a JS transform per chunk runs out of Worker CPU after a few MB. The pipe only resolves once
  // every byte has gone to the client, so cancelled or partial transfers never count.
  const { readable, writable } = new FixedLengthStream(part.length);
  const finished = obj.body.pipeTo(writable).then(
    async () => {
      if (staff || part.offset + part.length !== size) return;
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO links (user, edition, n, t) VALUES (?1, ?4, 1, ?2) ON CONFLICT(user, edition) DO UPDATE SET n = CASE WHEN ?2 - t >= ?3 THEN 1 ELSE n + 1 END, t = CASE WHEN ?2 - t >= ?3 THEN ?2 ELSE t END',
        ).bind(user, Math.floor(Date.now() / 1000), WINDOW, edition),
        env.DB.prepare('INSERT INTO counts (edition, file, n) VALUES (?, ?, 1) ON CONFLICT(edition, file) DO UPDATE SET n = n + 1').bind(edition, file.name),
      ]);
    },
    () => {},
  ).finally(release);
  ctx.waitUntil(finished);
  return new Response(readable, { status, headers });
}

async function quota(req: Request, env: Env) {
  const user = await visitor(req, env);
  const now = Math.floor(Date.now() / 1000);
  const editions: Record<string, { left: number; reset: number }> = {};
  for (const id of PUBLIC_EDITIONS) {
    const used = user ? await usage(env, user, id, now) : { n: LIMIT, reset: 0 };
    editions[id] = { left: Math.max(0, LIMIT - used.n), reset: used.reset };
  }
  const running = user ? await env.DB.prepare('SELECT COUNT(*) AS n FROM active WHERE user = ? AND t >= ?').bind(user, now - ACTIVE_TTL).first<{ n: number }>() : null;
  return { busy: (running?.n ?? 0) >= MAX_ACTIVE, editions };
}

async function staffLink(req: Request, env: Env) {
  const headers = cors(req, env);
  const user = (await visitor(req, env)) || 'unknown';
  const now = Math.floor(Date.now() / 1000);
  const row = await env.DB.prepare('SELECT n, t FROM staff_attempts WHERE user = ?').bind(user).first<{ n: number; t: number }>();
  if (row && now - row.t < STAFF_WINDOW && row.n >= STAFF_TRIES) return json({ ok: false, error: 'too many attempts' }, 429, headers);

  let key = '';
  try { key = String((await req.json<{ key?: unknown }>()).key ?? ''); } catch { /* treated as a wrong key */ }
  if (!env.STAFF_KEY || !(await safeEqual(key, env.STAFF_KEY, env.SALT))) {
    const n = row && now - row.t < STAFF_WINDOW ? row.n + 1 : 1;
    await env.DB.prepare('INSERT INTO staff_attempts (user, n, t) VALUES (?, ?, ?) ON CONFLICT(user) DO UPDATE SET n = excluded.n, t = excluded.t').bind(user, n, now).run();
    return json({ ok: false, error: 'wrong key' }, 403, headers);
  }
  await env.DB.prepare('DELETE FROM staff_attempts WHERE user = ?').bind(user).run();
  return json({ token: await linkToken(env) }, 200, headers);
}

async function admin(req: Request, env: Env, fn: (db: D1Database, raw: string) => Promise<unknown>) {
  const auth = req.headers.get('authorization') ?? '';
  if (!env.ADMIN_TOKEN || !auth.startsWith('Bearer ') || !(await safeEqual(auth.slice(7), env.ADMIN_TOKEN, env.SALT))) return json({ ok: false, error: 'unauthorized' }, 401);
  try {
    return json(await fn(env.DB, await req.text()));
  } catch (e) {
    if (e instanceof Fail) return json({ ok: false, error: e.message }, e.message === 'already imported' ? 409 : 400);
    return json({ ok: false, error: 'internal error' }, 500);
  }
}

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/stats') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
      if (req.method !== 'GET') return text('Method not allowed.', 405);
      return json(await stats(env), 200, { ...cors(req, env), 'cache-control': 'public, max-age=60' });
    }

    if (path === '/quota') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
      if (req.method !== 'GET') return text('Method not allowed.', 405);
      try {
        return json(await quota(req, env), 200, cors(req, env));
      } catch {
        return text(MSG.unavailable, 503, cors(req, env));
      }
    }

    const dl = path.match(/^\/dl\/([a-z-]+)$/);
    if (dl && (req.method === 'GET' || req.method === 'HEAD')) return download(req, env, ctx, dl[1], url.searchParams.get('dl') ?? '');

    const link = path.match(/^\/s\/([0-9a-f]{64})\/([a-z-]+)$/);
    if (link && (req.method === 'GET' || req.method === 'HEAD')) {
      if (!env.STAFF_KEY || !(await safeEqual(link[1], await linkToken(env), env.SALT))) return text(MSG.notFound, 404, cors(req, env));
      if (link[2] === 'stats') return json(await stats(env, true), 200, { ...cors(req, env), 'cache-control': 'no-store' });
      const r = await download(req, env, ctx, link[2], null);
      Object.entries(cors(req, env)).forEach(([k, v]) => r.headers.set(k, v));
      return r;
    }

    if (path === '/staff/link') {
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req, env) });
      if (req.method === 'POST') return staffLink(req, env);
    }

    if (req.method === 'POST' && path === '/admin/register') return admin(req, env, register);
    if (req.method === 'POST' && path === '/admin/import') return admin(req, env, importVps);

    return text('Not found.', 404);
  },
} satisfies ExportedHandler<Env>;
