import { FESTIVE_IDS, FESTIVITIES, festiveFor, type FestiveId } from '../data/festive';
import { DECOR, clearDecor, liteFestive, mountDecor, onLiteChange, type Fall } from './festive-decor';

interface Flake { x: number; y: number; vy: number; r: number; ph: number; a: number; c: string }

const FORCE = 'festive-force';
const offKey = (id: FestiveId) => `festive-off:${id}`;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* storage blocked */ } };

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let stopLoop: (() => void) | null = null;

export function forcedFestive(): FestiveId | null {
  const f = get(FORCE);
  return f && (FESTIVE_IDS as string[]).includes(f) ? (f as FestiveId) : null;
}

export function festiveState() {
  const forced = forcedFestive();
  const id = forced ?? festiveFor(new Date());
  return { id, forced: !!forced, on: !!id && get(offKey(id)) !== '1' };
}

const COLORS: Record<Fall, string[]> = { snow: ['#ffffff', '#e8f1ff'], hearts: ['#ff5d8f', '#ff8fab', '#e63946'], clovers: ['#2bb24c', '#5fd38a', '#1f9d55'] };

function heart(ctx: CanvasRenderingContext2D, f: Flake, x: number) {
  const s = f.r / 8;
  ctx.save(); ctx.translate(x, f.y); ctx.rotate(Math.sin(f.a) * 0.3); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-10, -1, -5, -9, 0, -3); ctx.bezierCurveTo(5, -9, 10, -1, 0, 6); ctx.fill();
  ctx.restore();
}

function clover(ctx: CanvasRenderingContext2D, f: Flake, x: number) {
  ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.a);
  for (let i = 0; i < 3; i++) { const g = (i / 3) * Math.PI * 2 - Math.PI / 2; ctx.beginPath(); ctx.arc(Math.cos(g) * f.r * 0.55, Math.sin(g) * f.r * 0.55, f.r * 0.5, 0, 7); ctx.fill(); }
  ctx.strokeStyle = f.c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(f.r * 0.3, f.r, f.r * 0.1, f.r * 1.4); ctx.stroke();
  ctx.restore();
}

function falling(kind: Fall) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-festive-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d')!;
  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  const big = kind !== 'snow';
  const flake = (top: boolean): Flake => ({ x: rand(0, w), y: top ? rand(-40, -5) : rand(0, h), vy: big ? rand(0.02, 0.04) : rand(0.025, 0.06), r: big ? rand(5, 9) : rand(1.2, 3), ph: rand(0, 6.28), a: rand(0, 6.28), c: COLORS[kind][(Math.random() * COLORS[kind].length) | 0] });
  const flakes = Array.from({ length: big ? 14 : 30 }, () => flake(false));
  const draw = (dt: number) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * dt;
      f.ph += dt / 1500;
      f.a += dt / 2000;
      if (f.y > h + 20) flakes[i] = flake(true);
      const x = f.x + Math.sin(f.ph) * 12;
      ctx.fillStyle = f.c;
      if (kind === 'hearts') heart(ctx, f, x);
      else if (kind === 'clovers') clover(ctx, f, x);
      else { ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, 7); ctx.fill(); }
    }
  };
  if (reduced()) { draw(0); stopLoop = () => ctx.clearRect(0, 0, w, h); return; }
  let raf = 0;
  let last = performance.now();
  const loop = (ts: number) => { raf = requestAnimationFrame(loop); if (ts - last < 32) return; draw(Math.min(66, ts - last)); last = ts; };
  raf = requestAnimationFrame(loop);
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('resize', size);
  stopLoop = () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', size); ctx.clearRect(0, 0, w, h); };
}

interface Spark { x: number; y: number; vx: number; vy: number; age: number; max: number; c: string }
interface Rocket { x: number; y: number; vy: number; top: number; c: string }
interface Pop { x: number; y: number; vx: number; vy: number; age: number; max: number; c: string; ribbon: boolean; ph: number; trail: [number, number][] }
interface Foil { x: number; y: number; vy: number; ph: number; spin: number; rot: number; c: string }

// Sparse fireworks: one rocket every couple of seconds, bursting into sparks that fall and fade, leaving soft trails.
// Optional foil confetti flutters down underneath.
function fireworks(colors: string[], foil: string[] = [], poppers = false) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-festive-canvas]');
  if (!canvas || reduced()) return;
  const ctx = canvas.getContext('2d')!;
  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  size();
  const pick = () => colors[(Math.random() * colors.length) | 0];
  let rockets: Rocket[] = [];
  let sparks: Spark[] = [];
  let next = performance.now() + 600;
  const piece = (top: boolean): Foil => ({ x: rand(0, w), y: top ? rand(-30, -8) : rand(0, h), vy: rand(0.025, 0.05), ph: rand(0, 6.28), spin: rand(0.002, 0.005), rot: rand(0, 6.28), c: foil[(Math.random() * foil.length) | 0] });
  let pops: Pop[] = [];
  let nextPop = performance.now() + 2500;
  let side = 0;
  // A popper in a bottom corner fires streamers and confetti up and in towards the middle.
  const pop = () => {
    side ^= 1;
    const cone = document.querySelector(`.fxpop.${side ? 'r' : 'l'}`);
    cone?.classList.remove('go'); void (cone as HTMLElement | null)?.offsetWidth; cone?.classList.add('go');
    const x = side ? w - 40 : 40, y = h - 40, dir = side ? -1 : 1;
    for (let i = 0; i < 46; i++) {
      const ribbon = i < 9, a = rand(-1.35, -0.55), v = rand(0.45, 0.8) * Math.min(1.3, h / 800);
      pops.push({ x, y, vx: Math.cos(a) * v * dir * rand(0.5, 1), vy: Math.sin(a) * v, age: 0, max: rand(2200, 3200), c: (foil.length ? foil : colors)[(Math.random() * (foil.length || colors.length)) | 0], ribbon, ph: rand(0, 6.28), trail: [] });
    }
  };
  const foils = foil.length ? Array.from({ length: 26 }, () => piece(false)) : [];
  const burst = (r: Rocket) => {
    const n = (rand(64, 90)) | 0, sp = rand(0.09, 0.15) * Math.min(1.4, Math.max(0.7, w / 1400));
    const second = Math.random() < 0.45 ? pick() : r.c;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05), v = sp * rand(0.75, 1);
      sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, max: rand(1100, 1700), c: i % 3 ? r.c : second });
    }
  };
  const draw = (now: number, dt: number) => {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${Math.min(1, dt / 70).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < foils.length; i++) {
      const f = foils[i];
      f.y += f.vy * dt; f.ph += f.spin * dt; f.rot += dt / 3000;
      if (f.y > h + 20) foils[i] = piece(true);
      ctx.save();
      ctx.translate(f.x + Math.sin(f.ph * 0.6) * 14, f.y);
      ctx.rotate(f.rot);
      ctx.scale(1, Math.cos(f.ph));
      ctx.globalAlpha = 0.55 + Math.abs(Math.sin(f.ph)) * 0.4;
      ctx.fillStyle = f.c;
      ctx.fillRect(-4, -2, 8, 4);
      ctx.restore();
    }
    if (poppers && now > nextPop) { pop(); nextPop = now + rand(6500, 9500); }
    const pdrag = Math.pow(0.975, dt / 16);
    pops = pops.filter((p) => {
      p.age += dt; p.ph += dt / 160;
      p.vx *= pdrag; p.vy = p.vy * pdrag + 0.0006 * dt;
      if (p.vy > 0.12) p.vy = 0.12;
      p.x += p.vx * dt + Math.sin(p.ph) * (p.ribbon ? 1.4 : 0.5); p.y += p.vy * dt;
      const life = 1 - p.age / p.max;
      if (life <= 0) return false;
      ctx.globalAlpha = Math.min(1, life * 2) * 0.9;
      if (p.ribbon) {
        p.trail.push([p.x, p.y]);
        if (p.trail.length > 16) p.trail.shift();
        ctx.strokeStyle = p.c; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
        ctx.beginPath(); p.trail.forEach(([tx, ty], i) => (i ? ctx.lineTo(tx, ty) : ctx.moveTo(tx, ty))); ctx.stroke();
      } else {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ph); ctx.scale(1, Math.cos(p.ph * 1.7));
        ctx.fillStyle = p.c; ctx.fillRect(-3.5, -1.8, 7, 3.6); ctx.restore();
      }
      return true;
    });
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    if (now > next) {
      rockets.push({ x: rand(0.1, 0.9) * w, y: h + 10, vy: -rand(0.42, 0.55) * (h / 900), top: rand(0.14, 0.42) * h, c: pick() });
      next = now + rand(1300, 2800);
    }
    rockets = rockets.filter((r) => {
      r.y += r.vy * dt;
      ctx.fillStyle = r.c;
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.arc(r.x, r.y, 1.4, 0, 7); ctx.fill();
      if (r.y > r.top) return true;
      burst(r);
      return false;
    });
    const drag = Math.pow(0.986, dt / 16);
    sparks = sparks.filter((p) => {
      p.age += dt;
      p.vx *= drag; p.vy = p.vy * drag + 0.00009 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const life = 1 - p.age / p.max;
      if (life <= 0) return false;
      ctx.globalAlpha = Math.pow(life, 1.3) * (0.75 + Math.random() * 0.25);
      ctx.strokeStyle = p.c;
      ctx.beginPath(); ctx.moveTo(p.x - p.vx * 26, p.y - p.vy * 26); ctx.lineTo(p.x, p.y); ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;
  };
  let raf = 0;
  let last = performance.now();
  const loop = (ts: number) => { raf = requestAnimationFrame(loop); if (ts - last < 32) return; draw(ts, Math.min(66, ts - last)); last = ts; };
  raf = requestAnimationFrame(loop);
  const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) { last = performance.now(); next = last + 400; raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', vis);
  window.addEventListener('resize', size);
  stopLoop = () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); window.removeEventListener('resize', size); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, w, h); };
}

export function applyFestive() {
  stopLoop?.();
  stopLoop = null;
  const { id, on } = festiveState();
  const root = document.documentElement;
  if (id && on) root.dataset.festive = id;
  else delete root.dataset.festive;
  const btn = document.querySelector<HTMLButtonElement>('[data-festive-toggle]');
  if (btn) {
    btn.hidden = !id;
    btn.setAttribute('aria-pressed', String(on));
    btn.title = id ? `${FESTIVITIES[id].name} decorations: ${on ? 'on' : 'off'}` : '';
  }
  if (id && on) {
    mountDecor(id);
    const { fall, fireworks: sparks, foil, poppers } = DECOR[id];
    if (!liteFestive()) {
      if (fall) falling(fall);
      else if (sparks) fireworks(sparks, foil, poppers);
    }
  } else clearDecor();
  document.dispatchEvent(new CustomEvent('xero-festive'));
}

export function setFestiveOn(on: boolean) {
  const { id } = festiveState();
  if (!id) return;
  put(offKey(id), on ? null : '1');
  applyFestive();
}

export function forceFestive(id: FestiveId | null) {
  put(FORCE, id);
  if (id) put(offKey(id), null);
  applyFestive();
}

export function initFestive() {
  onLiteChange(applyFestive);
  document.querySelector('[data-festive-toggle]')?.addEventListener('click', () => setFestiveOn(!festiveState().on));
  document.addEventListener('astro:after-swap', () => {
    const { id, on } = festiveState();
    if (id && on) document.documentElement.dataset.festive = id;
  });
  document.addEventListener('astro:page-load', () => {
    const { id, on } = festiveState();
    if (id && on) mountDecor(id);
  });
  applyFestive();
}
