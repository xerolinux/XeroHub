import type { FestiveId } from '../data/festive';

export type Fall = 'snow' | 'hearts' | 'clovers';

interface Decor {
  center?: () => string;
  hat?: string;
  foot?: string;
  corner?: string;
  caps?: boolean;
  lights?: boolean;
  toran?: boolean;
  lanterns?: boolean;
  spider?: boolean;
  nation?: Nation;
  party?: boolean;
  grotto?: boolean;
  fireworks?: string[];
  foil?: string[];
  poppers?: boolean;
  fall?: Fall;
}

const svg = (vb: string, body: string, cls = '') => `<svg class="${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;

const flame = (x: number, y: number) => `<path class="flame" d="M${x} ${y}q3.5 4.5 0 9q-3.5-4.5 0-9z" fill="#ffd166"/>`;
const diya = (x: number, y: number) => `<g><path d="M${x - 8} ${y}q8 8 16 0z" fill="#c2410c"/><path d="M${x - 8} ${y}h16" stroke="#fbbf24" stroke-width="1.4"/>${flame(x, y - 10)}</g>`;

interface Greeting {
  text: string;
  colors: [string, string, string];
  rim?: string;
  hang: (i: number) => string;
  end: string;
  bit: string;
  stem?: string;
}

const heartBit = (c: string) => `<path d="M0 3C-5-.5-2.5-4.5 0-1.5C2.5-4.5 5-.5 0 3Z" fill="${c}"/>`;
const clover = (c: string, k = 1) => `<g transform="scale(${k})" fill="${c}">${[0, 120, 240].map((r) => `<path transform="rotate(${r})" d="M0 0C-3-1-3.4-4.6-1.4-4.6C-.6-4.6 0-4 0-3.4C0-4 .6-4.6 1.4-4.6C3.4-4.6 3-1 0 0Z"/>`).join('')}<path d="M0 0q1 3 2.4 4" stroke="${c}" stroke-width=".7" fill="none"/></g>`;
const star = (c: string, k = 1) => `<path transform="scale(${k})" d="M0-3.6l1 2.4 2.5.2-1.9 1.6.6 2.5L0 1.8-2.2 3.1l.6-2.5-1.9-1.6 2.5-.2z" fill="${c}"/>`;
const leaf = (c: string, k = 1, r = 0) => `<g transform="rotate(${r}) scale(${k})"><path d="M0-4Q3.4 0 0 4Q-3.4 0 0-4Z" fill="${c}"/><path d="M0-3.4V4" stroke="#5a3420" stroke-width=".4"/></g>`;
const sparkle = (c: string, k = 1) => `<path transform="scale(${k})" d="M0-3.6Q.5-.5 3.6 0Q.5.5 0 3.6Q-.5.5-3.6 0Q-.5-.5 0-3.6Z" fill="${c}"/>`;
const lantern = '<path d="M0-1.4v1.4" stroke="#f5c451" stroke-width=".5"/><rect x="-1.4" y="-.2" width="2.8" height=".8" fill="#f5c451"/><ellipse cy="2.8" rx="2.6" ry="2.4" fill="#e11d48"/><rect x="-1.4" y="4.9" width="2.8" height=".8" fill="#f5c451"/>';
const egg = (c: string, b: string) => `<ellipse cy="2.4" rx="1.9" ry="2.6" fill="${c}"/><path d="M-1.8 2.2q.9-.8 1.8 0t1.8 0" stroke="${b}" stroke-width=".5" fill="none"/>`;
const pumpkin = (k = 1) => `<g transform="scale(${k})"><ellipse cx="-1.6" rx="2.4" ry="2.6" fill="#e8741c"/><ellipse cx="1.6" rx="2.4" ry="2.6" fill="#e8741c"/><ellipse rx="1.8" ry="2.7" fill="#f28c28"/><path d="M0-2.6q0-1.4 1-2" stroke="#4d7a2a" stroke-width=".8" fill="none"/></g>`;
const batBit = '<path d="M0 0q-1.6-2-4.4-.8q1.2.8.8 2q-1.2-.4-2 .4q1.6.4 2.4 1.6q1.2-1.2 3.2-1.2zM0 0q1.6-2 4.4-.8q-1.2.8-.8 2q1.2-.4 2 .4q-1.6.4-2.4 1.6q-1.2-1.2-3.2-1.2z" fill="#1a1422"/><circle r="1.1" fill="#1a1422"/>';

const ends = {
  lantern: '<g transform="translate(0 -14)"><path d="M0 0v3" stroke="#f5c451"/><rect x="-4" y="3" width="8" height="2" rx=".8" fill="#f5c451"/><ellipse cy="11" rx="7.4" ry="6.6" fill="#d7263d"/><path d="M0 4.6v12.8M-4 6q-2.4 5 0 10M4 6q2.4 5 0 10" stroke="#b01e30" stroke-width=".9" fill="none"/><rect x="-4" y="16.6" width="8" height="2" rx=".8" fill="#f5c451"/><path d="M-1.6 18.6v5M0 18.6v6M1.6 18.6v5" stroke="#f5c451" stroke-width=".8"/></g>',
  heart: `<g transform="translate(0 -6)">${heartBit('#e63946').replace('<path ', '<path transform="scale(2.6)" ')}${heartBit('#ff8fab').replace('<path ', '<path transform="translate(-1.4 -1.6) scale(.9)" ')}</g>`,
  clover: `<g transform="translate(0 -6)">${clover('#2fa84f', 2.4)}</g>`,
  egg: '<g transform="translate(0 -7)"><ellipse rx="6" ry="8" fill="#ffc8dd"/><path d="M-6-1q3-3 6 0t6 0M-5.4 3.6q2.7-2.4 5.4 0t5.4 0" stroke="#7aa2ff" stroke-width="1.3" fill="none"/><circle cx="-2" cy="-4.6" r="1" fill="#fff1a8"/><circle cx="2.4" cy="-4" r="1" fill="#caffbf"/></g>',
  pumpkin: `<g transform="translate(0 -5)">${pumpkin(2.6)}<path d="M-3-2l1.4 1.2h-2.8zM3-2l-1.4 1.2h2.8zM-3.4 2q3.4 2.4 6.8 0" fill="#ffd166" stroke="#ffd166" stroke-width=".5" class="fxglow"/></g>`,
  diya: `<g transform="translate(0 -2)"><path d="M-8 0q8 8 16 0z" fill="#c2410c"/><path d="M-8 0h16" stroke="#fbbf24" stroke-width="1.4"/>${flame(0, -10)}</g>`,
  acorn: '<g transform="translate(0 -6)"><ellipse cy="2" rx="5" ry="6.4" fill="#b5652b"/><path d="M-6-1q6-6 12 0q-6 2.4-12 0z" fill="#6b4429"/><path d="M0-4q1-3 3-3.4" stroke="#6b4429" stroke-width="1.2" fill="none"/></g>',
};


const GREETINGS: Partial<Record<FestiveId, Greeting>> = {
  'lunar-new-year': { text: 'Happy Lunar New Year', colors: ['#ff4d4d', '#ffd95e', '#ff4d4d'], rim: '#ffd95e', hang: () => lantern, end: ends.lantern, bit: sparkle('#ffd95e'), stem: '#f5c451' },
  valentines: { text: "Happy Valentine's Day", colors: ['#ff5d8f', '#ffb3c7', '#e63946'], hang: (i) => `<g transform="translate(0 2)">${heartBit(i % 2 ? '#ff8fab' : '#e63946')}</g>`, end: ends.heart, bit: heartBit('#ff8fab'), stem: '#ffb3c7' },
  'st-patricks': { text: "Happy St. Patrick's Day", colors: ['#2fa84f', '#f5c451', '#7ee08a'], hang: () => `<g transform="translate(0 3)">${clover('#2fa84f', .6)}</g>`, end: ends.clover, bit: clover('#5fd38a', .8), stem: '#f5c451' },
  easter: { text: 'Happy Easter', colors: ['#ff9ec7', '#fff1a8', '#8fd3ff'], hang: (i) => egg(['#ffc8dd', '#bde0fe', '#fff1a8', '#caffbf', '#e4c1f9'][i % 5], '#ffffff'), end: ends.egg, bit: sparkle('#fff1a8'), stem: '#caffbf' },
  halloween: { text: 'Happy Halloween', colors: ['#ff8a1f', '#ffd166', '#a855f7'], hang: (i) => (i % 2 ? `<g transform="translate(0 3)">${pumpkin(.6)}</g>` : `<g transform="translate(0 2.6) scale(.55)">${batBit}</g>`), end: ends.pumpkin, bit: batBit, stem: '#6b5a7a' },
  diwali: { text: 'Happy Diwali', colors: ['#ff9933', '#ffd95e', '#e11d48'], hang: (i) => `<circle cy="1.8" r="1.7" fill="${i % 2 ? '#fbbf24' : '#f97316'}"/>`, end: ends.diya, bit: sparkle('#ffd95e'), stem: '#c2410c' },
  thanksgiving: { text: 'Happy Thanksgiving', colors: ['#d9631e', '#e3a33b', '#b5452b'], hang: (i) => `<g transform="translate(0 2.6)">${leaf(['#d9631e', '#b5452b', '#e3a33b', '#8c4a2f'][i % 4], .7, i * 37)}</g>`, end: ends.acorn, bit: 'leaf', stem: '#6b4429' },
};

const SCATTER = [[3, 8, 1], [11, 22, .8], [19, 6, 1.1], [26, 18, .7], [74, 7, .9], [81, 20, 1.1], [88, 9, .8], [96, 19, 1]];

// Big centred greeting under its own garland, with small themed bits scattered across the rest of the header bar.
const greeting = (id: FestiveId) => () => {
  const g = GREETINGS[id]!;
  const tl = Math.round(g.text.length * 13.6);
  const w = tl + 92;
  const n = Math.max(9, Math.round(tl / 11));
  const hang = Array.from({ length: n }, (_, i) => {
    const x = 40 + (i * (w - 80)) / (n - 1);
    const y = 2.4 + Math.sin((i / (n - 1)) * Math.PI) * 3;
    return `<g class="fxtw" style="animation-delay:${-((i * 0.53) % 2.4).toFixed(2)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${g.hang(i)}</g>`;
  }).join('');
  const t = (y: number, fill: string, extra = '') => `<text x="${w / 2}" y="${y}" textLength="${tl}" lengthAdjust="spacingAndGlyphs" fill="${fill}"${extra}>${g.text}</text>`;
  const bit = (i: number) => (g.bit === 'leaf' ? leaf(['#d9631e', '#b5452b', '#e3a33b'][i % 3], 1, i * 53) : g.bit);
  return `${svg(`0 0 ${w} 40`, `
  <defs><linearGradient id="fxg-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${g.colors[0]}"/><stop offset=".5" stop-color="${g.colors[1]}"/><stop offset="1" stop-color="${g.colors[2]}"/></linearGradient></defs>
  <path d="M40 2.4Q${w / 2} 9.4 ${w - 40} 2.4" stroke="${g.stem ?? '#d4af37'}" stroke-width=".7" fill="none"/>${hang}
  <g font-family="'Chakra Petch',sans-serif" font-weight="700" font-size="29" text-anchor="middle">
    ${g.rim ? t(34.2, g.rim) : ''}${t(36, `url(#fxg-${id})`, ' stroke="rgba(10,8,20,.75)" stroke-width=".7" paint-order="stroke"')}
  </g>
  <g transform="translate(22 34)">${g.end}</g><g transform="translate(${w - 22} 34) scale(-1 1)">${g.end}</g>`, 'fxgreet').replace('<svg ', `<svg style="max-width:${Math.round(w * 1.2)}px" `)}${SCATTER.map(([l, tp, k], i) => `<b class="fxfl" style="left:${l}%;top:${tp}px;--k:${k}">${svg('-4.5 -4.5 9 9', bit(i))}</b>`).join('')}`;
};

const LIGHTS = ['#ef4444', '#facc15', '#22c55e', '#60a5fa', '#e879f9', '#fb923c'];
const lights = (n = 36) => `${svg(`0 0 ${n * 10} 12`, `<path d="M0 2${Array.from({ length: n }, () => 'q5 8 10 0').join('')}" stroke="#2f4a2b" stroke-width="1.2" fill="none" vector-effect="non-scaling-stroke"/>`, 'fxwire').replace('<svg ', '<svg preserveAspectRatio="none" ')}${Array.from({ length: n }, (_, i) => `<i style="left:${((i + 0.5) / n) * 100}%;--c:${LIGHTS[i % LIGHTS.length]};animation-delay:${-((i * 0.53) % 2.4).toFixed(2)}s"></i>`).join('')}`;

const heartPath = (s: number, c: string, x = 0, y = 0) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-10-1-5-9 0-3C5-9 10-1 0 6Z" fill="${c}"/>`;

// National days: a commemorative lockup, a cloth-shaded waving flag, a gold seal and a faint aura in the flag colours.
export interface Nation { sparks: string[]; cloth: string; emblem: string; kicker: string; title: string; ring: string; colors: [string, string, string] }

const CEDAR = (() => {
  const r = [[10, 2], [11.6, 4.4], [11, 4.5], [13.6, 6.8], [12.4, 7], [15.8, 9.6], [14, 9.8], [18.2, 12.8], [15.6, 13], [19.6, 15.4], [11, 15.2], [11, 18.6]];
  const pts = [...r, ...r.slice(1).reverse().map(([x, y]) => [20 - x, y])];
  return `M${pts.map(([x, y]) => `${x} ${y}`).join('L')}Z`;
})();
const LEBANON = `<rect width="16" height="10.4" fill="#fff"/><rect width="16" height="2.6" fill="#ed1c24"/><rect y="7.8" width="16" height="2.6" fill="#ed1c24"/><path transform="translate(4.75 1.85) scale(.325)" d="${CEDAR}" fill="#00a651"/>`;
const USA = `${Array.from({ length: 13 }, (_, i) => `<rect y="${(i * 10.4) / 13}" width="16" height="${10.4 / 13 + 0.02}" fill="${i % 2 ? '#fff' : '#b22234'}"/>`).join('')}<rect width="6.4" height="5.6" fill="#3c3b6e"/>${Array.from({ length: 9 }, (_, r) => Array.from({ length: r % 2 ? 5 : 6 }, (_, c) => `<circle cx="${0.53 + c * 1.07 + (r % 2) * 0.53}" cy="${0.4 + r * 0.6}" r=".2" fill="#fff"/>`).join('')).join('')}`;
const GREECE = `${Array.from({ length: 9 }, (_, i) => `<rect y="${(i * 10.4) / 9}" width="16" height="${10.4 / 9 + 0.02}" fill="${i % 2 ? '#fff' : '#0d5eaf'}"/>`).join('')}<rect width="5.8" height="5.8" fill="#0d5eaf"/><path d="M2.9 0v5.8M0 2.9h5.8" stroke="#fff" stroke-width="1.15"/>`;

const GOLD = (id: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c9"/><stop offset=".35" stop-color="#e6c370"/><stop offset=".7" stop-color="#b88a2d"/><stop offset="1" stop-color="#f1d58b"/></linearGradient>`;

const YEAR = new Date().getMonth() >= 6 ? new Date().getFullYear() + 1 : new Date().getFullYear();

const NATIONS: Record<'lebanon' | 'greece' | 'usa', Nation> = {

  lebanon: {
    sparks: ['#ff3b46', '#fff6e8', '#22c55e', '#f1d58b'],
    cloth: LEBANON,
    emblem: `<circle r="26" fill="#fbfaf6"/><circle r="26" fill="none" stroke="#ed1c24" stroke-width="3.2"/><path transform="translate(-16 -16.5) scale(1.6)" d="${CEDAR}" fill="#00a651"/>`,
    kicker: 'Lebanon · 22 November 1943', title: 'Independence Day', ring: 'Lebanese Republic · 1943 ·', colors: ['#ed1c24', '#f4f1ea', '#00a651'],
  },
  greece: {
    sparks: ['#4f8fe6', '#fff6e8', '#8cc0ff', '#f1d58b'],
    cloth: GREECE,
    emblem: `<circle r="26" fill="#0d5eaf"/><path d="M-4.6-17h9.2v12.4h12.4v9.2H4.6v12.4h-9.2V4.6h-12.4v-9.2h12.4z" fill="#fbfaf6"/><circle r="26" fill="none" stroke="#0a4a8c" stroke-width="1.4"/>`,
    kicker: 'Greece · 25 March 1821', title: 'Independence Day', ring: 'Hellenic Republic · 1821 ·', colors: ['#0d5eaf', '#f4f1ea', '#0d5eaf'],
  },
  usa: {
    sparks: ['#ff4d5e', '#fff6e8', '#5b8cff', '#f1d58b'],
    cloth: USA,
    emblem: `<circle r="26" fill="#2b2f6b"/>${star('#fbfaf6', 5.2)}<circle r="21" fill="none" stroke="#b22234" stroke-width="1.6"/><circle r="26" fill="none" stroke="#1d2050" stroke-width="1.4"/>`,
    kicker: 'United States · 4 July 1776', title: 'Independence Day', ring: 'United States of America · 1776 ·', colors: ['#d23a4a', '#f4f1ea', '#5b6bff'],
  },
};

const medallion = (n: Nation, key: string) => svg('0 0 100 100', `
  <defs>${GOLD(`fxgd-${key}`)}<path id="fxring-${key}" d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1-72 0"/></defs>
  <circle cx="50" cy="50" r="48" fill="url(#fxgd-${key})"/><circle cx="50" cy="50" r="44.6" fill="#11131d"/><circle cx="50" cy="50" r="43.4" fill="none" stroke="url(#fxgd-${key})" stroke-width=".7"/>
  <g class="fxringtxt"><text font-family="Cinzel,serif" font-weight="600" font-size="${n.ring.length > 28 ? 7.2 : 8.4}" fill="url(#fxgd-${key})"><textPath href="#fxring-${key}" startOffset="0" textLength="224" lengthAdjust="spacing">${n.ring.toUpperCase()}</textPath></text></g>
  <circle cx="50" cy="50" r="29.5" fill="none" stroke="url(#fxgd-${key})" stroke-width="1.2"/>
  <g transform="translate(50 50)">${n.emblem}</g>`);

const lockup = (n: Nation) => () => `<div class="fxlock" style="--n1:${n.colors[0]};--n2:${n.colors[1]};--n3:${n.colors[2]}"><span class="fxlflag"><span class="fxpole"></span><canvas></canvas></span><span class="fxlt"><small><i></i>${n.kicker}</small><b>${n.title}</b></span></div>`;

// Draws the flag in thin vertical strips displaced by a travelling wave, then shades each strip by the wave's slope.
function waveFlag(canvas: HTMLCanvasElement, cloth: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10.4" width="480" height="312" preserveAspectRatio="none">${cloth}</svg>`)}`;
  let raf = 0;
  let w = 0, h = 0;
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const draw = (t: number) => {
    const pad = h * 0.12, fh = h - pad * 2, strips = Math.max(60, Math.round(w)), sw = w / strips;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    const wave = (u: number) => u * Math.PI * 2.4 - t / 520;
    for (let i = 0; i < strips; i++) {
      const u = i / strips;
      const y = pad + Math.sin(wave(u)) * pad * 0.85 * Math.pow(u, 0.9);
      ctx.drawImage(img, u * img.width, 0, img.width / strips, img.height, i * sw, y, sw + 0.5, fh);
    }
    ctx.globalCompositeOperation = 'source-atop';
    const g = ctx.createLinearGradient(0, 0, w, 0);
    for (let j = 0; j <= 24; j++) {
      const u = j / 24;
      const k = Math.cos(wave(u)) * Math.min(1, u * 3);
      g.addColorStop(u, k > 0 ? `rgba(255,255,255,${(k * 0.22).toFixed(3)})` : `rgba(0,0,0,${(-k * 0.34).toFixed(3)})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  const ro = new ResizeObserver(() => { size(); draw(performance.now()); });
  img.decode().then(() => {
    ro.observe(canvas);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const loop = (t: number) => { raf = requestAnimationFrame(loop); if (!document.hidden) draw(t); };
    raf = requestAnimationFrame(loop);
  }, () => {});
  return () => { cancelAnimationFrame(raf); ro.disconnect(); };
}

let stopFlag: (() => void) | null = null;
let resizeBeside: (() => void) | null = null;

// Puts a piece wherever the hero title leaves the most room: right of its longest line, or under the Arch logo on narrow screens.
function placeBeside(title: HTMLElement, seal: HTMLElement, reach = 14, cap = 170, min = 64, gap = 14, shift = 0) {
  title.append(seal);
  const h1 = title.querySelector('h1');
  const logo = title.querySelector('.archlogo');
  if (!h1 || !logo) return;
  const fit = () => {
    title.classList.remove('fxtop');
    const k = title.getBoundingClientRect().width / title.offsetWidth || 1;
    const px = (v: number) => `${v / k}px`;
    const range = document.createRange();
    range.selectNodeContents(h1);
    const box = title.getBoundingClientRect();
    const lines: { top: number; right: number }[] = [];
    for (const r of range.getClientRects()) {
      const l = lines.find((x) => Math.abs(x.top - r.top) < r.height / 2);
      if (l) l.right = Math.max(l.right, r.right);
      else lines.push({ top: r.top, right: r.right });
    }
    const panel = title.closest('section')?.getBoundingClientRect();
    const edge = Math.min(box.right + reach * k, (panel?.right ?? box.right) - 10 * k);
    let best = { size: 0, top: 0 };
    lines.forEach((l, j) => {
      const right = Math.max(...lines.slice(j).map((x) => x.right));
      const h = box.bottom - (j ? l.top : box.top);
      const size = Math.min(edge - right - gap * k, h, cap * k);
      if (size > best.size) best = { size, top: (j ? l.top : box.top) - box.top + (h - size) / 2 };
    });
    if (best.size >= min * k) {
      seal.hidden = false;
      seal.style.width = seal.style.height = px(best.size);
      seal.style.left = px(edge - box.left - best.size - shift * k);
      seal.style.top = px(best.top);
      return;
    }
    title.classList.add('fxtop');
    const t = title.getBoundingClientRect();
    const lr = logo.getBoundingClientRect();
    const room = t.bottom - lr.bottom - 10 * k;
    const size = Math.min(room, lr.width * 1.3, cap * 0.65 * k);
    seal.hidden = size < 48 * k;
    if (seal.hidden) { title.classList.remove('fxtop'); return; }
    seal.style.width = seal.style.height = px(size);
    seal.style.left = px(lr.left - t.left + (lr.width - size) / 2);
    seal.style.top = px(lr.bottom - t.top + 10 * k + (room - size) / 2);
  };
  fit();
  document.fonts?.ready.then(fit);
  resizeBeside = fit;
  window.addEventListener('resize', fit);
}

function loadFont(family: string) {
  if (document.querySelector(`link[data-fx-font="${family}"]`)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, '+')}&display=swap`;
  l.dataset.fxFont = family;
  document.head.append(l);
}

function mountNation(n: Nation, hdr: HTMLElement | null) {
  const vars = `--n1:${n.colors[0]};--n2:${n.colors[1]};--n3:${n.colors[2]}`;
  loadFont('Cinzel:wght@600;700');
  if (hdr) { const a = el('', 'fxaccent'); a.setAttribute('style', vars); hdr.append(a); }
  const aura = el('', 'fxaura'); aura.setAttribute('style', vars); document.body.append(aura);
  const title = document.querySelector<HTMLElement>('.htitle');
  if (title) placeBeside(title, el(medallion(n, 'seal'), 'fxseal'));
  const canvas = hdr?.querySelector<HTMLCanvasElement>('.fxlflag canvas');
  if (canvas) stopFlag = waveFlag(canvas, n.cloth);
}

// New Year: neon lettering over a mirror-tiled year, a mirror ball in the hero and disco light specks drifting over the page.
const DISCO_TONES = ['#e9ecf4', '#9aa1b5', '#ffffff', '#6c7388', '#c6ccdb', '#858ca0', '#b4bbcc', '#dfe3ee', '#7c8398', '#f4f6fb', '#a9b0c2', '#5f6679', '#d0d5e2', '#8d94a8', '#bfc5d4', '#ececf3'];
const mirror = (id: string, t = 8) => `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${t * 4}" height="${t * 4}">${DISCO_TONES.map((c, i) => `<rect x="${(i % 4) * t}" y="${Math.floor(i / 4) * t}" width="${t}" height="${t}" fill="${c}" stroke="#2c3041" stroke-width="${t / 11}"/>`).join('')}<animateTransform attributeName="patternTransform" type="translate" from="0 0" to="${t * 4} 0" dur="6s" repeatCount="indefinite"/></pattern>`;
const glint = (x: number, y: number, k: number, d: number) => `<path class="fxtw" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${k})" d="M0-5Q.6-.6 5 0Q.6.6 0 5Q-.6.6-5 0Q-.6-.6 0-5Z" fill="#fff"/>`;

// Hand-lettered marker greeting with a scribbled underline and doodled stars, wrapped in a softly breathing neon glow.
const partyTitle = () => `<div class="fxparty"><span class="fxmark">Happy New Year <em>${YEAR}</em>${svg('0 0 200 14', '<path d="M3 9C50 3 110 13 197 5M20 12C80 8 130 10 180 9" fill="none" stroke-width="2.4" stroke-linecap="round"/>').replace('<svg ', '<svg preserveAspectRatio="none" ')}<i class="fxdood a">✦</i><i class="fxdood b">✧</i></span></div>`;

const POPPER = svg('0 0 40 40', `<defs><linearGradient id="fxpc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7b5cff"/><stop offset="1" stop-color="#ff6fa8"/></linearGradient></defs><path d="M6 36L16 6l18 18z" fill="url(#fxpc)" stroke="#2a1f45" stroke-width="1"/><path d="M10 24l12-8M8 30l18-9M13 15l8-3" stroke="#f1d58b" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="25" cy="15" rx="10.5" ry="3.2" transform="rotate(45 25 15)" fill="#f1d58b" stroke="#a77a22" stroke-width=".8"/>`);

const DISCO = svg('0 0 100 100', `<defs>
    ${mirror('fxdisco')}
    <radialGradient id="fxdhi" cx=".34" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".35" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
    <linearGradient id="fxdtint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b48cff" stop-opacity=".22"/><stop offset="1" stop-color="#ff6fa8" stop-opacity=".22"/></linearGradient>
  </defs>
  <rect x="45" y="0" width="10" height="7" rx="1.5" fill="#c9a24a"/>
  <circle cx="50" cy="53" r="45" fill="url(#fxdisco)"/><circle cx="50" cy="53" r="45" fill="url(#fxdtint)"/><circle cx="50" cy="53" r="45" fill="url(#fxdhi)"/>
  ${glint(30, 32, 1.4, 0)}${glint(64, 70, 1, -0.7)}${glint(44, 84, 0.8, -1.3)}`);

// Gold stars and small mirror balls dangling on strings from the header, over the gaps between the panels' content.
const HANGING = (() => {
  const star = '<svg viewBox="-10 -10 20 20"><defs><linearGradient id="fxhs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c9"/><stop offset=".5" stop-color="#e6c370"/><stop offset="1" stop-color="#a77a22"/></linearGradient></defs><path d="M0-9.5l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L0 5 -5.7 8 -4.6 1.7-9.2-2.8l6.4-.9z" fill="url(#fxhs)" stroke="#8a6420" stroke-width=".5"/></svg>';
  const ball = '<svg viewBox="-10 -10 20 20"><defs><radialGradient id="fxhb" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#c6ccdb"/><stop offset="1" stop-color="#5f6679"/></radialGradient></defs><rect x="-1.6" y="-10" width="3.2" height="2.2" fill="#c9a24a"/><circle r="8" cy="1" fill="url(#fxhb)"/><path d="M-8 1h16M-7 -3h14M-7 5h14M0-7v16M-4-6v14M4-6v14" stroke="#4a5063" stroke-width=".45" opacity=".55"/></svg>';
  const items: [number, number, 'star' | 'ball', number][] = [[25, 26, 'star', 15], [28.5, 44, 'ball', 13], [32, 18, 'star', 11], [35.5, 36, 'ball', 15], [38.5, 22, 'star', 13], [56, 30, 'ball', 14], [60, 16, 'star', 12], [63.5, 40, 'star', 16], [67, 24, 'ball', 12], [71, 34, 'star', 13]];
  return items.map(([x, len, kind, size], i) => `<i style="left:${x}%;--len:${len}px;--sz:${size}px;animation-delay:${(-i * 0.43).toFixed(2)}s">${kind === 'star' ? star : ball}</i>`).join('');
})();

const SPECK_COLORS = ['rgba(255,255,255,.55)', 'rgba(255,170,210,.5)', 'rgba(150,190,255,.5)', 'rgba(241,213,139,.55)'];
const specks = () => Array.from({ length: 46 }, (_, i) => `<i style="left:${((i * 37) % 100) + ((i * 13) % 7) / 10}%;top:${((i * 61) % 100) + ((i * 7) % 5) / 10}%;--s:${2 + (i % 4)}px;background:${SPECK_COLORS[i % 4]};animation-delay:${(-i * 0.29).toFixed(2)}s"></i>`).join('');

function mountParty() {
  loadFont('Permanent Marker');
  const hdr = document.querySelector<HTMLElement>('.hdr');
  if (hdr) hdr.append(el(HANGING, 'fxhang'));
  for (const p of document.querySelectorAll<HTMLElement>('.main>section,.ftr')) p.prepend(el('', 'fxled'));
  document.body.append(el(POPPER, 'fxpop l'), el(POPPER, 'fxpop r'));
  document.body.append(el(specks(), 'fxspecks'));
  const title = document.querySelector<HTMLElement>('.htitle');
  if (title) placeBeside(title, el(DISCO, 'fxseal fxdisco'));
}

// Christmas: bulb letters between two trees in the header, and the grotto of the Nativity under the North Star in the hero.
const TREE = (cls: string) => svg('0 0 40 46', `<rect x="18" y="39" width="4" height="7" fill="#6b4429"/><path d="M20 5L9 20h6L6 31h7L3 41h34l-10-10h7l-9-11h6z" fill="#1f7a3a"/><path d="M15 20h4M13 31h5M24 31h4M8 41h6M26 41h6" stroke="#f4f8ff" stroke-width="1.6" stroke-linecap="round"/><path d="M12 17q8 5 16 0M9 27q11 6 22 0M6 37q14 6 28 0" stroke="#f5c451" stroke-width="1" fill="none"/>${[[15, 19, '#ef4444'], [25, 18, '#60a5fa'], [12, 29, '#facc15'], [21, 30, '#ef4444'], [29, 28, '#e879f9'], [9, 39, '#60a5fa'], [18, 40, '#facc15'], [27, 39, '#ef4444'], [33, 38, '#22d3ee']].map(([x, y, c], i) => `<circle class="fxtw" style="animation-delay:${-i * 0.37}s" cx="${x}" cy="${y}" r="1.7" fill="${c}"/>`).join('')}<path d="M20 0l1.6 3.3 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="#ffd95e"/>`, cls);

const xmasTitle = () => `<div class="fxxmas">${TREE('fxxtree')}<span class="fxbulbs">${[...'MERRY CHRISTMAS'].map((c, i) => (c === ' ' ? '<i></i>' : `<b style="animation-delay:${(-i * 0.3).toFixed(2)}s">${c}</b>`)).join('')}</span>${TREE('fxxtree')}</div>`;

const GROTTO = `<div class="fxcreche">${svg('0 0 120 40', `<defs><linearGradient id="gBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c8" stop-opacity=".55"/><stop offset="1" stop-color="#fff6c8" stop-opacity="0"/></linearGradient></defs>
  <path d="M60 18L46 40h28z" fill="url(#gBeam)"/>
  <g class="fxnstar"><path d="M60 0l2.6 12.4L76 15l-13.4 2.6L60 34l-2.6-16.4L44 15l13.4-2.6z" fill="#fff6c8"/><path d="M60 6l1.4 7.6L69 15l-7.6 1.4L60 26l-1.4-9.6L51 15l7.6-1.4z" fill="#ffd95e"/><circle cx="60" cy="15" r="2.4" fill="#fff"/></g>`, 'fxcstar')}<img src="/media/creche.webp" alt="" width="480" height="429" decoding="async">${svg('0 0 120 120', `<defs><path id="fxarc" d="M-4 100Q60 140 124 100"/></defs><path transform="translate(0 33) scale(1 .62) translate(0 -31)" d="M15.5 34.2Q17 30.4 21 30.6Q25 28.4 30 29.6Q36 27.6 42 29.4Q48 27.4 54 29Q60 27 66 28.8Q72 27 78 28.8Q84 27.2 90 29.6Q95 29 98.8 34Q96.6 32.6 94 33.2Q92.6 35.8 91 33.4Q86 32 80 32.6Q78.6 35.2 77 32.4Q70 31.6 62 32Q60.4 34.6 59 31.8Q50 31.8 42 32.4Q40.4 35 39 32.4Q32 32.2 26 32.8Q24.6 35.4 23 33Q19 33 15.5 34.2z" fill="#f7fbff" fill-opacity=".92" stroke="rgba(160,190,230,.5)" stroke-width=".3"/><g class="fxcsnow">${[[14, 18, .9], [30, 44, .7], [52, 12, .8], [70, 52, .6], [88, 22, .9], [104, 46, .7], [40, 70, .6], [96, 74, .8], [22, 62, .7], [62, 36, .6]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" style="animation-delay:${(-i * 0.6).toFixed(1)}s"/>`).join('')}</g><text text-anchor="middle" font-family="'Cinzel Decorative',Cinzel,serif" font-weight="700" font-size="14.5" letter-spacing="1.2" fill="#fff8ea" stroke="rgba(20,12,8,.75)" stroke-width="3" stroke-linejoin="round" paint-order="stroke"><textPath href="#fxarc" startOffset="50%">Jesus is Born</textPath></text>`, 'fxcarc')}</div>`;

const HATS = {
  santa: svg('0 0 60 40', '<path d="M8 30q14-30 38-24q8 3 4 14q-4-7-12-6l4 16z" fill="#c8102e"/><rect x="4" y="28" width="44" height="8" rx="4" fill="#fff"/><circle cx="51" cy="21" r="5" fill="#fff"/>'),
  party: svg('0 0 60 40', '<path d="M18 36L30 2l12 34z" fill="#7b5cd6"/><path d="M22 26l14-8M24 33l16-8M26 16l8-5" stroke="#f5c451" stroke-width="2.4"/><circle cx="30" cy="3" r="4" fill="#ff5d8f"/>'),
  leprechaun: svg('0 0 60 40', '<rect x="16" y="6" width="28" height="24" rx="2" fill="#1f7a3a"/><rect x="6" y="28" width="48" height="7" rx="3.5" fill="#1f7a3a"/><rect x="16" y="22" width="28" height="5" fill="#111"/><rect x="26" y="20" width="8" height="9" rx="1" fill="none" stroke="#f5c451" stroke-width="2"/><g transform="translate(40 12)" fill="#5fd38a"><circle cy="-3" r="3"/><circle cx="-3" cy="1" r="3"/><circle cx="3" cy="1" r="3"/></g>'),
  ears: svg('0 0 60 40', '<path d="M18 38q-10-36 2-36q8 2 4 36z" fill="#f4f1ec"/><path d="M19 34q-5-26 1-28q3 2 1 28z" fill="#ffb3c7"/><path d="M36 38q-2-36 10-34q8 4-4 36z" fill="#f4f1ec"/><path d="M38 34q1-24 7-26q2 3-4 26z" fill="#ffb3c7"/>'),
  witch: svg('0 0 60 40', '<path d="M14 32Q30 22 34 2q2 10 14 30z" fill="#2a1f3d"/><path d="M34 2q8 4 12 0" stroke="#2a1f3d" stroke-width="3" fill="none"/><ellipse cx="30" cy="33" rx="28" ry="5" fill="#2a1f3d"/><rect x="18" y="26" width="26" height="5" fill="#a855f7"/><rect x="28" y="25.5" width="6" height="6" fill="none" stroke="#f5c451" stroke-width="1.6"/>'),
  pilgrim: svg('0 0 60 40', '<path d="M18 30l3-26h18l3 26z" fill="#1d1d22"/><rect x="6" y="28" width="48" height="7" rx="3.5" fill="#1d1d22"/><rect x="18" y="22" width="24" height="5" fill="#6b4429"/><rect x="25" y="20.5" width="10" height="8" fill="none" stroke="#f5c451" stroke-width="2"/>'),
};

const FOOT = {
  'lunar-new-year': svg('0 0 110 30', '<g transform="translate(20 0)"><rect x="0" y="6" width="18" height="24" rx="2" fill="#d7263d"/><path d="M0 8l9 7 9-7" stroke="#f5c451" stroke-width="1.4" fill="none"/><circle cx="9" cy="20" r="3.5" fill="#f5c451"/></g>' + [52, 66, 80].map((x) => `<circle cx="${x}" cy="23" r="7" fill="#f97316"/><path d="M${x} 16q2-4 5-3" stroke="#3f8f4f" stroke-width="1.6" fill="none"/>`).join('')),
  valentines: svg('0 0 110 30', `${heartPath(1.6, '#8c1d2c', 40, 20)}${heartPath(1.4, '#c8102e', 40, 19)}<circle cx="34" cy="17" r="2" fill="#5a2d1a"/><circle cx="40" cy="20" r="2" fill="#5a2d1a"/><circle cx="46" cy="17" r="2" fill="#5a2d1a"/><path d="M72 30q2-12-1-20" stroke="#3f8f4f" stroke-width="1.8" fill="none"/><path d="M72 16q-6-2-6 4" stroke="#3f8f4f" stroke-width="1.4" fill="none"/><circle cx="71" cy="9" r="5.5" fill="#c8102e"/><path d="M68 8q3-4 6 0q-3 3-6 0" fill="#8c1d2c"/>`),
  'st-patricks': svg('0 0 110 30', '<g transform="translate(18 2)"><ellipse cx="20" cy="9" rx="13" ry="3.5" fill="#f5c451"/><circle cx="13" cy="7" r="3" fill="#ffd95e"/><circle cx="20" cy="5" r="3" fill="#ffd95e"/><circle cx="27" cy="7" r="2.6" fill="#ffd95e"/><path d="M6 10h28l-4 18H10z" fill="#1c1c22"/><rect x="5" y="9" width="30" height="3.5" rx="1.75" fill="#2b2b33"/></g><path d="M66 28v-14q0-9 9-9t9 9v14" stroke="#c0c4cc" stroke-width="4" fill="none"/><circle cx="66" cy="16" r="1" fill="#555"/><circle cx="84" cy="16" r="1" fill="#555"/>'),
  easter: svg('0 0 110 30', '<path d="M18 16h40l-5 14H23z" fill="#b8874a"/><path d="M20 20h36M22 25h32" stroke="#8c6234" stroke-width="1.4"/><path d="M20 16q18-22 36 0" stroke="#8c6234" stroke-width="2.4" fill="none"/><ellipse cx="28" cy="14" rx="5" ry="6.5" fill="#ffc8dd"/><ellipse cx="38" cy="13" rx="5" ry="6.5" fill="#bde0fe"/><ellipse cx="48" cy="14" rx="5" ry="6.5" fill="#fff1a8"/><path d="M33 13l2 1.5 3-2 3 2 2-1.5" stroke="#fff" fill="none"/><ellipse cx="78" cy="22" rx="6" ry="7.5" fill="#caffbf"/><path d="M72 22h12" stroke="#fff" stroke-width="1.6"/><ellipse cx="94" cy="23" rx="5" ry="6.5" fill="#e4c1f9"/><circle cx="92" cy="21" r="1.2" fill="#fff"/><circle cx="96" cy="25" r="1.2" fill="#fff"/>'),
  halloween: svg('0 0 110 30', `${[[20, 12, 9], [50, 9, 7]].map(([x, rx, ry]) => `<ellipse cx="${x}" cy="${30 - ry}" rx="${rx}" ry="${ry}" fill="#e8741c"/><ellipse cx="${x}" cy="${30 - ry}" rx="${rx / 2.4}" ry="${ry}" fill="#f28c28"/><path d="M${x} ${30 - ry * 2}c0-3 2-4 3-5" stroke="#4d7a2a" stroke-width="2" fill="none"/><path class="fxglow" d="M${x - rx / 2} ${28 - ry * 1.3}l2.4 2.4h-4.8zM${x + rx / 2} ${28 - ry * 1.3}l-2.4 2.4h4.8zM${x - rx / 2} ${30 - ry * 0.6}q${rx / 2} ${ry / 2.2} ${rx} 0" fill="#ffd166" stroke="#ffd166"/>`).join('')}<g transform="translate(74 14) rotate(-20)"><rect x="0" y="4" width="14" height="8" rx="4" fill="#a855f7"/><path d="M0 8l-5-4v8zM14 8l5-4v8z" fill="#a855f7"/></g><g transform="translate(90 18) rotate(15)"><rect x="0" y="4" width="12" height="7" rx="3.5" fill="#22c55e"/><path d="M0 7.5l-4-3v6zM12 7.5l4-3v6z" fill="#22c55e"/></g>`),
  diwali: svg('0 0 110 30', [20, 42, 64, 86].map((x) => diya(x, 22)).join('')),
  thanksgiving: svg('0 0 110 30', '<ellipse cx="34" cy="27" rx="26" ry="3.4" fill="#d9d4ca"/><path d="M12 26L34 10l22 16z" fill="#c76a1e"/><path d="M12 26L34 10l22 16" stroke="#e9b26a" stroke-width="2.4" fill="none" stroke-linejoin="round"/><path d="M14 26h40" stroke="#a65314" stroke-width="1"/><path d="M28 13q6-6 12 0q-3 4-6 2q-3 2-6-2z" fill="#fffaf0"/><path d="M33 9q1-3 2 0" stroke="#fffaf0" stroke-width="2" stroke-linecap="round"/><g transform="translate(70 4)"><path d="M6 24q-6-12 2-22q8 10 2 22z" fill="#f2c94c"/><path d="M5 8l3 1M4 12l4 1M4 16l4 1M5 20l3 1M10 8l-2 1M11 12l-3 1M11 16l-3 1" stroke="#c99a2a" stroke-width=".8"/><path d="M6 24q-8-4-10-14q6 4 10 14zM8 24q8-4 10-14q-6 4-10 14z" fill="#9bb36a"/></g><path d="M96 28l6-12l5 9z" fill="#b5452b"/>'),
} satisfies Partial<Record<FestiveId, string>>;

const CORNER = {
  web: svg('0 0 70 70', '<g stroke="rgba(230,230,240,.5)" stroke-width=".9" fill="none"><path d="M0 0L70 24M0 0L52 52M0 0L24 70M0 0L70 0M0 0L0 70"/><path d="M18 0Q15 6 0 18M36 0Q31 13 0 36M56 0Q48 22 0 56M70 9Q58 36 9 70"/></g>'),
  rose: svg('0 0 70 70', '<path d="M8 66q14-26 30-36" stroke="#3f8f4f" stroke-width="2.4" fill="none"/><path d="M20 50q-12-2-10 8q8 0 10-8zM26 42q10-10 14 0q-8 4-14 0z" fill="#4c9a52"/><circle cx="42" cy="26" r="11" fill="#c8102e"/><path d="M36 24q6-8 12 0q-6 5-12 0M38 30q4 4 8 0" stroke="#8c1d2c" stroke-width="1.6" fill="none"/>'),
  leaves: svg('0 0 70 70', '<path d="M6 8q20 20 46 22" stroke="#6b4429" stroke-width="2" fill="none"/>' + [[16, 16, 30, '#d9631e'], [30, 24, -10, '#b5452b'], [44, 28, 50, '#e3a33b'], [24, 8, 80, '#8c4a2f']].map(([x, y, r, c]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0-9Q8 0 0 9Q-8 0 0-9Z" fill="${c}"/>`).join('') + '<g transform="translate(52 34)"><ellipse cy="4" rx="4" ry="5" fill="#a0692f"/><path d="M-5 0h10q0-4-5-4t-5 4z" fill="#6b4429"/></g>'),
};

export const DECOR: Record<FestiveId, Decor> = {
  christmas: { center: xmasTitle, hat: HATS.santa, caps: true, lights: true, fall: 'snow', grotto: true },
  'new-year': { center: partyTitle, hat: HATS.party, party: true, fireworks: ['#f1d58b', '#fff6e8', '#ff6fa8', '#7fb2ff', '#b48cff'], foil: ['#e6c370', '#f6e7b8', '#c9ced9', '#eef1f6', '#e8a1bf'], poppers: true },
  'lunar-new-year': { center: greeting('lunar-new-year'), foot: FOOT['lunar-new-year'], lanterns: true },
  valentines: { center: greeting('valentines'), foot: FOOT.valentines, corner: CORNER.rose, fall: 'hearts' },
  'st-patricks': { center: greeting('st-patricks'), hat: HATS.leprechaun, foot: FOOT['st-patricks'], fall: 'clovers' },
  easter: { center: greeting('easter'), hat: HATS.ears, foot: FOOT.easter },
  'independence-day': { center: lockup(NATIONS.usa), nation: NATIONS.usa, fireworks: NATIONS.usa.sparks },
  'greek-independence': { center: lockup(NATIONS.greece), nation: NATIONS.greece, fireworks: NATIONS.greece.sparks },
  'lebanese-independence': { center: lockup(NATIONS.lebanon), nation: NATIONS.lebanon, fireworks: NATIONS.lebanon.sparks },
  halloween: { center: greeting('halloween'), hat: HATS.witch, foot: FOOT.halloween, corner: CORNER.web, spider: true },
  diwali: { center: greeting('diwali'), foot: FOOT.diwali, toran: true },
  thanksgiving: { center: greeting('thanksgiving'), hat: HATS.pilgrim, foot: FOOT.thanksgiving, corner: CORNER.leaves },
};

const LANTERN = svg('0 0 40 90', '<line x1="20" y1="0" x2="20" y2="22" stroke="#f5c451" stroke-width="1.5"/><rect x="12" y="20" width="16" height="5" rx="1.5" fill="#f5c451"/><ellipse cx="20" cy="42" rx="17" ry="18" fill="#d7263d"/><path d="M20 24v36M11 27q-5 15 0 30M29 27q5 15 0 30" stroke="#b01e30" stroke-width="1.5" fill="none"/><rect x="12" y="58" width="16" height="5" rx="1.5" fill="#f5c451"/><path d="M16 63v20M20 63v24M24 63v20" stroke="#f5c451" stroke-width="1.5"/>', 'lan');
const SPIDER = svg('0 0 30 120', '<line x1="15" y1="0" x2="15" y2="92" stroke="rgba(230,230,240,.6)"/><g fill="#1a1422" stroke="#1a1422" stroke-width="1.6"><ellipse cx="15" cy="102" rx="6" ry="7"/><circle cx="15" cy="93" r="4"/><path d="M9 98l-7-5M9 102l-8 0M9 106l-7 5M21 98l7-5M21 102l8 0M21 106l7 5" fill="none"/></g><circle cx="13.3" cy="92" r="1" fill="#f97316"/><circle cx="16.7" cy="92" r="1" fill="#f97316"/>', 'fxspider');
const TORAN = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='24' viewBox='0 0 48 24'><path d='M0 2Q24 10 48 2' stroke='#c2410c' fill='none'/>${[6, 16, 26, 36, 46].map((x, i) => `<circle cx='${x}' cy='${3 + Math.sin((x / 48) * Math.PI) * 4}' r='3.6' fill='${i % 2 ? '#fbbf24' : '#f97316'}'/>`).join('')}<path d='M24 8v8' stroke='#c2410c'/><path d='M24 15q-5 4 0 9q5-5 0-9z' fill='#3f8f4f'/></svg>`)}")`;

let resizeHat: (() => void) | null = null;

function el(html: string, cls: string) {
  const d = document.createElement('div');
  d.className = cls;
  d.dataset.fx = '';
  d.setAttribute('aria-hidden', 'true');
  d.innerHTML = html;
  return d;
}

export function clearDecor() {
  document.querySelectorAll('[data-fx]').forEach((n) => n.remove());
  if (resizeHat) window.removeEventListener('resize', resizeHat);
  resizeHat = null;
  stopFlag?.();
  stopFlag = null;
  if (resizeBeside) window.removeEventListener('resize', resizeBeside);
  resizeBeside = null;
}

export function mountDecor(id: FestiveId) {
  clearDecor();
  const d = DECOR[id];
  const hdr = document.querySelector<HTMLElement>('.hdr');
  const hero = document.querySelector<HTMLElement>('.main>section:first-child');
  const panels = [...document.querySelectorAll<HTMLElement>('.hdr,.main>section,.ftr')];
  const ftr = document.querySelector<HTMLElement>('.ftr');
  const brand = hdr?.querySelector(':scope > a');
  if (d.center && brand) brand.after(el(d.center(), `fxc fxc-${id}`));
  if (d.foot && ftr) ftr.prepend(el(d.foot, 'fxfoot'));
  if (d.corner && hero) hero.prepend(el(d.corner, `fxcorner fxcorner-${id}`));
  if (d.caps) for (const p of panels) p.prepend(el('', 'fxcap'), el('', 'fxfrost'));
  if (d.lights && hdr) hdr.prepend(el(lights(), 'fxlights'));
  if (d.nation) mountNation(d.nation, hdr);
  if (d.party) mountParty();
  if (d.grotto) { loadFont('Cinzel Decorative:wght@700'); const title = document.querySelector<HTMLElement>('.htitle'); if (title) placeBeside(title, el(GROTTO, 'fxseal fxgrotto'), 28, 260, 96, 4, 14); }
  if (d.toran && hdr) { const t = el('', 'fxtoran'); t.style.backgroundImage = TORAN; hdr.prepend(t); }
  if (d.spider && hdr) hdr.prepend(el(SPIDER, 'fxspiderwrap'));
  if (d.lanterns) document.body.append(el(LANTERN + LANTERN, 'fxlan'));
  const logo = document.querySelector<SVGElement>('.archlogo');
  if (d.hat && logo?.parentElement) {
    const hat = el(d.hat, `fxhat fxhat-${id}`);
    logo.parentElement.append(hat);
    resizeHat = () => {
      const parent = logo.parentElement!;
      const pr = parent.getBoundingClientRect();
      const lr = logo.getBoundingClientRect();
      const k = pr.width / parent.offsetWidth || 1;
      const w = lr.width / k;
      hat.style.width = `${w * 0.62}px`;
      hat.style.left = `${(lr.left - pr.left) / k + w * 0.2}px`;
      hat.style.top = `${(lr.top - pr.top) / k - w * 0.3}px`;
    };
    resizeHat();
    window.addEventListener('resize', resizeHat);
  }
}
