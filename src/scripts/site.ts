import { STACKED } from './layout';
import { applyTheme, currentTheme } from './theme';
import { initStaffPopup, setStaffToken, staffToken } from './staff';
import { DL_API } from '../config';
import './picker';
import { initFestive } from './festive';

const DESIGN_W = 1920;
const DESIGN_H = 950;
// Smallest canvas every page fits without scrolling; shorter or narrower windows shrink it to fit.
const MIN_W = 1400;
const MIN_H = 880;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function fit() {
  const frame = document.querySelector<HTMLElement>('[data-frame]');
  if (!frame) return;
  const pad = getComputedStyle(frame.parentElement!);
  const w = window.innerWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  const h = window.innerHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
  const big = w > DESIGN_W;
  const scale = big ? Math.min(w / DESIGN_W, h / DESIGN_H) : Math.min(w / MIN_W, h / MIN_H);
  if (!window.matchMedia(STACKED).matches && (big || scale < 1)) {
    frame.classList.add('scaled');
    frame.style.width = `${big ? DESIGN_W : w / scale}px`;
    frame.style.height = `${big ? DESIGN_H : h / scale}px`;
    frame.style.transform = `translate(-50%, -50%) scale(${scale})`;
  } else {
    frame.classList.remove('scaled');
    frame.style.width = frame.style.height = frame.style.transform = '';
  }
}
window.addEventListener('resize', fit);

function setWindow(title?: string, sub?: string) {
  const t = document.querySelector<HTMLElement>('[data-wt]');
  const s = document.querySelector<HTMLElement>('[data-ws]');
  if (t && title !== undefined) t.textContent = title;
  if (s && sub !== undefined) s.textContent = sub;
}

let slide = 0;
let timer: number | undefined;
function show(i: number) {
  slide = i;
  const shots = [...document.querySelectorAll<HTMLElement>('[data-slide]')];
  shots.forEach((el, k) => el.classList.toggle('on', k === i));
  document.querySelectorAll<HTMLButtonElement>('[data-slide-btn]').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  if (shots[i]) setWindow(shots[i].dataset.title, shots[i].dataset.sub);
}
function start() {
  window.clearInterval(timer);
  const count = document.querySelectorAll('[data-slide]').length;
  if (!reduced && count > 1) timer = window.setInterval(() => show((slide + 1) % count), 14000);
}

const RING_MS = 10000;
function syncRings() {
  const phase = -(Date.now() % RING_MS) / 1000;
  ([['.hdr', 0], ['.ftr', 0], ['.main>section:first-child', -3.3], ['.main>section:last-child', -6.6]] as const).forEach(([sel, off]) => {
    const el = document.querySelector<HTMLElement>(sel);
    if (el && !el.style.getPropertyValue('--rd')) el.style.setProperty('--rd', `${(phase + off).toFixed(3)}s`);
  });
}

interface Asset { name: string; browser_download_url: string }

// Same approach as the wiki: swap release-page links for the newest AppImage files.
async function releaseAssets(repo: string): Promise<Asset[]> {
  const key = `gh-assets:${repo}`;
  try { const hit = sessionStorage.getItem(key); if (hit) return JSON.parse(hit); } catch { /* storage blocked */ }
  const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`);
  if (!r.ok) throw new Error(String(r.status));
  const assets: Asset[] = ((await r.json()).assets ?? []).map((a: Asset) => ({ name: a.name, browser_download_url: a.browser_download_url }));
  try { sessionStorage.setItem(key, JSON.stringify(assets)); } catch { /* storage blocked */ }
  return assets;
}

function appImageLinks() {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-appimage]')];
  for (const repo of new Set(links.map((a) => a.dataset.appimage!))) {
    releaseAssets(repo).then((assets) => {
      for (const a of links.filter((l) => l.dataset.appimage === repo)) {
        const file = assets.find((x) => x.name.endsWith(`-${a.dataset.arch}.AppImage`));
        if (!file) continue;
        a.href = file.browser_download_url;
        a.setAttribute('download', '');
        a.removeAttribute('target');
      }
    }).catch(() => {});
  }
}

function lightbox() {
  let lb = document.querySelector<HTMLDialogElement>('dialog.lb');
  if (lb) return lb;
  lb = document.createElement('dialog');
  lb.className = 'lb';
  lb.setAttribute('aria-label', 'Media');
  lb.innerHTML = '<button type="button" aria-label="Close">✕</button><img alt=""><video controls playsinline preload="metadata"></video>';
  const video = lb.querySelector('video')!;
  lb.addEventListener('click', (e) => { if (e.target !== video) lb!.close(); });
  lb.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });
  document.body.append(lb);
  return lb;
}

function openLightbox(src: string, alt: string, isVideo = false) {
  const lb = lightbox();
  const img = lb.querySelector('img')!;
  const video = lb.querySelector('video')!;
  img.hidden = isVideo;
  video.hidden = !isVideo;
  if (isVideo) {
    img.removeAttribute('src');
    video.src = src;
    video.setAttribute('aria-label', alt);
  } else {
    img.src = src;
    img.alt = alt;
  }
  lb.showModal();
  if (isVideo) video.play().catch(() => {});
}

// Phone-only Download pill: shown once the header (with its own Download link) scrolls out of view.
let pillWatch: IntersectionObserver | undefined;
function initDownloadPill() {
  pillWatch?.disconnect();
  const pill = document.querySelector<HTMLElement>('[data-mdl]');
  const hdr = document.querySelector('.hdr');
  if (!pill || !hdr) return;
  pillWatch = new IntersectionObserver(([e]) => {
    const on = !e.isIntersecting;
    pill.toggleAttribute('data-off', !on);
    pill.setAttribute('aria-hidden', String(!on));
    pill.tabIndex = on ? 0 : -1;
  });
  pillWatch.observe(hdr);
}

function initPage() {
  fit();
  syncRings();
  show(slide);
  start();
  initDownloadPill();

  const current = document.querySelector<HTMLElement>('[data-current]')?.dataset.current;
  document.querySelectorAll<HTMLAnchorElement>('.nav a[href^="/"]').forEach((a) => {
    if (a.pathname === current) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  document.querySelectorAll<HTMLButtonElement>('[data-slide-btn]').forEach((b, k) => b.addEventListener('click', () => { show(k); start(); }));

  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((group) => {
    const btns = [...group.querySelectorAll<HTMLButtonElement>('[data-tab]')];
    const panes = [...group.querySelectorAll<HTMLElement>('[data-pane]')];
    btns.forEach((btn) => btn.addEventListener('click', () => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      panes.forEach((p) => {
        const on = p.dataset.pane === btn.dataset.tab;
        p.hidden = !on;
        p.querySelectorAll('video').forEach((v) => (on ? v.play().catch(() => {}) : v.pause()));
        if (on && p.dataset.title) setWindow(p.dataset.title, p.dataset.sub);
      });
    }));
  });

  document.querySelectorAll<HTMLElement>('[data-more-wrap]').forEach((wrap) => {
    const row = wrap.querySelector<HTMLElement>('[data-more-scroll]');
    const btn = wrap.querySelector<HTMLButtonElement>('[data-more-btn]');
    const back = wrap.querySelector<HTMLButtonElement>('[data-more-back]');
    if (!row || !btn || !back) return;
    const update = () => {
      const left = row.scrollLeft > 2;
      const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
      wrap.toggleAttribute('data-l', left);
      wrap.toggleAttribute('data-r', right);
      btn.hidden = !right;
      back.hidden = !left;
    };
    row.addEventListener('scroll', update, { passive: true });
    new ResizeObserver(update).observe(row);
    const go = (dir: number) => row.scrollBy({ left: dir * row.clientWidth * 0.8, behavior: reduced ? 'auto' : 'smooth' });
    btn.addEventListener('click', () => go(1));
    back.addEventListener('click', () => go(-1));
    update();
  });

  const kset = [...document.querySelectorAll<HTMLButtonElement>('[data-kset]')];
  if (kset.length) {
    const groupBtns = [...document.querySelectorAll<HTMLButtonElement>('.dk[data-group]')];
    const pick = (name: string) => {
      kset.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.kset === name)));
      groupBtns.forEach((b) => { b.hidden = b.dataset.group !== name; });
      groupBtns.find((b) => b.dataset.group === name)?.click();
    };
    kset.forEach((b) => b.addEventListener('click', () => {
      pick(b.dataset.kset ?? 'apps');
      history.replaceState(history.state, '', b.dataset.kset === 'scripts' ? '#scripts' : location.pathname);
    }));
    if (location.hash === '#scripts') pick('scripts');
  }

  document.querySelectorAll<HTMLButtonElement>('[data-lightbox]').forEach((btn) => btn.addEventListener('click', () => {
    openLightbox(btn.dataset.lightbox ?? '', btn.querySelector('img')?.alt ?? btn.getAttribute('aria-label') ?? '');
  }));

  appImageLinks();
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((btn) => {
    const label = btn.innerHTML;
    btn.addEventListener('click', () => {
      navigator.clipboard?.writeText(btn.dataset.copy ?? '').then(() => {
        btn.textContent = btn.querySelector('svg') ? '✓' : 'Copied';
        window.setTimeout(() => { btn.innerHTML = label; }, 2000);
      }, () => {});
    });
  });

  document.querySelectorAll<HTMLElement>('.ed').forEach((card) => {
    const pop = card.querySelector<HTMLElement>('[data-pop]');
    const open = card.querySelector<HTMLButtonElement>('[data-pop-open]');
    const close = card.querySelector<HTMLButtonElement>('[data-pop-close]');
    if (!pop || !open || !close) return;
    const set = (on: boolean) => {
      pop.hidden = !on;
      open.setAttribute('aria-expanded', String(on));
      (on ? close : open).focus();
    };
    open.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-qr-open]').forEach((open) => {
    const pop = document.getElementById(open.getAttribute('aria-controls') ?? '');
    const close = pop?.querySelector<HTMLButtonElement>('[data-qr-close]');
    if (!pop || !close) return;
    const set = (on: boolean) => {
      pop.hidden = !on;
      (on ? close : open).focus({ preventScroll: true });
      if (on) pop.querySelector('.clbody')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    };
    open.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    pop.addEventListener('click', (e) => { if (e.target === pop) set(false); });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  });

  document.querySelectorAll<HTMLButtonElement>('[data-cl-open]').forEach((clOpen) => {
    const cl = clOpen.nextElementSibling as HTMLElement | null;
    const clClose = cl?.querySelector<HTMLButtonElement>('[data-cl-close]');
    if (!cl?.matches('[data-cl]') || !clClose) return;
    const set = (on: boolean) => {
      cl.hidden = !on;
      (on ? clClose : clOpen).focus({ preventScroll: true });
      if (on) cl.querySelector('.clbody')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
    };
    clOpen.addEventListener('click', () => set(true));
    clClose.addEventListener('click', () => set(false));
    cl.addEventListener('click', (e) => { if (e.target === cl) set(false); });
    cl.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  });

  const goalOpen = document.querySelector<HTMLButtonElement>('[data-goal-open]');
  const goal = document.querySelector<HTMLElement>('[data-goal]');
  // The hero persists across navigation, so bind its popup only once.
  if (goalOpen && goal && !goalOpen.dataset.bound) {
    goalOpen.dataset.bound = '1';
    const close = goal.querySelector<HTMLButtonElement>('[data-goal-close]')!;
    const home = goal.parentElement!;
    // The hero's glass blur traps position:fixed, so the popup moves to <body> while open: wider than the hero on desktop, a full sheet on phones.
    const set = (on: boolean) => {
      goal.classList.toggle('goalsheet', on);
      // Carry the frame's sizing unit along, since --qh is only defined inside it.
      if (on) { goal.style.setProperty('--qh', getComputedStyle(home).getPropertyValue('--qh')); document.body.append(goal); }
      else if (goal.parentElement !== home) goalOpen.parentElement!.after(goal);
      goal.hidden = !on;
      document.documentElement.style.overflow = on ? 'hidden' : '';
      (on ? close : goalOpen).focus({ preventScroll: true });
    };
    goalOpen.addEventListener('click', () => set(true));
    close.addEventListener('click', () => set(false));
    goal.addEventListener('click', (e) => { if (e.target === goal) set(false); });
    goal.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  loadStats();
  applyStaff();
  loadCounts();
  checkStaff();
  watchQuota();
  guardDownloads();
  initStaffPopup();
  void loadSupporters();
  void loadAnnouncements();
  pollAnnouncements();
  liveBars();
}

let supportersAt = 0;

async function loadSupporters() {
  const el = document.querySelector<HTMLElement>('[data-supporters]');
  if (!el?.dataset.supporters || Date.now() - supportersAt < 60_000) return;
  supportersAt = Date.now();
  try {
    const d = await (await fetch(el.dataset.supporters)).json() as { supporters?: number };
    if (typeof d.supporters === 'number') el.textContent = d.supporters.toLocaleString('en-US');
  } catch { /* keep the build-time figure */ }
}

interface Post { id: string; ts: string; edited: string | null; text: string; images: string[]; videos?: string[]; files?: { name: string; url: string }[] }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const stamp = (iso: string) => new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

// Discord's markdown subset, on already-escaped text; links are http(s) only.
const SITES: Record<string, string> = { 'github.com': 'GitHub', 'youtube.com': 'YouTube', 'youtu.be': 'YouTube', 'aur.archlinux.org': 'the AUR', 'wiki.xerolinux.xyz': 'the Wiki', 'xerolinux.xyz': 'xerolinux.xyz', 'ko-fi.com': 'Ko-fi', 'reddit.com': 'Reddit' };

// A bare URL shown as a name: owner/repo for GitHub, otherwise the site's name.
function linkName(raw: string) {
  try {
    const u = new URL(raw.replace(/&#38;/g, '&'));
    const host = u.hostname.replace(/^www\./, '');
    const parts = u.pathname.split('/').filter(Boolean);
    if (host === 'github.com' && parts.length >= 2) return `${parts[0]}/${parts[1]} on GitHub`;
    if (SITES[host]) return SITES[host];
    return host;
  } catch {
    return raw;
  }
}

function discordMarkdown(text: string) {
  // Code and links are set aside first so formatting never reaches inside them.
  const kept: string[] = [];
  const keep = (html: string) => `\u0000${kept.push(html) - 1}\u0000`;
  const link = (href: string, label: string) => keep(`<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`);
  return esc(text)
    .replace(/```(?:\w*\n)?([\s\S]*?)```/g, (_, c) => keep(`<pre>${c.trim()}</pre>`))
    .replace(/`([^`\n]+)`/g, (_, c) => keep(`<code>${c}</code>`))
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, href) => link(href, label))
    .replace(/https?:\/\/[^\s<\u0000]+[^\s<.,;:!?)\u0000]/g, (url) => link(url, `${linkName(url)} ↗`))
    .replace(/^#{1,3} (.+)$/gm, '<b class="ah">$1</b>')
    .replace(/^-# (.+)$/gm, '<small>$1</small>')
    .replace(/^&#62; (.+)$/gm, '<q>$1</q>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/(^|[^*\w])[*_](?=\S)(.+?)(?<=\S)[*_](?![*\w])/g, '$1<i>$2</i>')
    .replace(/\|\|(.+?)\|\|/g, '<span class="spoil" tabindex="0">$1</span>')
    .replace(/\u0000(\d+)\u0000/g, (_, i) => kept[+i]);
}

// Five bars this week, fading to two for anything older than three months
function bars(iso: string) {
  const days = (Date.now() - new Date(iso).getTime()) / 864e5;
  const on = days <= 7 ? 5 : days <= 30 ? 4 : days <= 90 ? 3 : 2;
  return [5, 8, 11, 14, 17].map((h, k) => `<i style="height:${h}px"${k < on ? ' class="on"' : ''}></i>`).join('');
}

// 64 pastel tints, stepped round the colour wheel by the golden angle so neighbours never look alike
const tint = (i: number) => `hsl(${Math.round(((i % 64) * 137.508 + 230) % 360)} 72% 72%)`;

let annAt = 0;
let annFeed = '';
let annTimer = 0;

// While the Updates page is open and visible, check for new posts every 5 minutes
function pollAnnouncements() {
  if (annTimer || !document.querySelector('[data-ann]')) return;
  annTimer = window.setInterval(() => {
    if (!document.querySelector('[data-ann]')) { clearInterval(annTimer); annTimer = 0; return; }
    if (!document.hidden) { annAt = 0; void loadAnnouncements(); }
  }, 300_000);
}

// Faint voice-meter bars under the page header; stops once the page navigates away
function liveBars() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-ann-bars]');
  const g = canvas?.getContext('2d');
  if (!canvas || !g) return;
  let level: number[] = [], next = 0, last = 0;
  const target: number[] = [];
  const draw = (t: number) => {
    if (!canvas.isConnected) return;
    // 30 frames a second is plenty; the smoothing below is tuned for that rate.
    if (!reduced && t - last < 32) { requestAnimationFrame(draw); return; }
    last = t;
    const dpr = devicePixelRatio || 1;
    // Sized from the wrapper, not the canvas, so a canvas without its CSS can't grow itself
    const box = canvas.parentElement!;
    const w = box.clientWidth, h = box.clientHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    const n = Math.floor(w / 6);
    if (level.length !== n) level = Array(n).fill(0);
    // New "sample" ~14 times a second: speech-like loudness with pauses, peaking around a drifting formant
    if (t >= next || reduced) {
      next = t + 70;
      const voice = Math.max(0, Math.sin(t / 420) * 0.6 + Math.sin(t / 157) * 0.4);
      const loud = voice < 0.12 ? 0.06 : voice;
      const peak = 0.5 + Math.sin(t / 2300) * 0.3;
      for (let i = 0; i < n; i++) {
        const d = i / n - peak;
        target[i] = loud * (0.35 + 0.65 * Math.exp(-d * d * 9)) * (0.45 + Math.random() * 0.55);
      }
    }
    const mid = h / 2;
    for (let i = 0; i < n; i++) {
      const v = (level[i] += (target[i] - level[i]) * (target[i] > level[i] ? 0.8 : 0.226));
      const bh = Math.max(2, v * (h - 4));
      g.globalAlpha = 0.2 + v * 0.4;
      // Teal, violet, pink spread over the unfaded middle of the strip
      const x = Math.min(1, Math.max(0, (i / n - 0.15) / 0.7));
      g.fillStyle = `hsl(${Math.round(170 + x * 165 + Math.sin(t / 3000) * 10)} 80% 68%)`;
      g.fillRect(i * 6, mid - bh / 2, 2, bh);
    }
    g.globalAlpha = 1;
    if (!reduced) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}

async function loadAnnouncements() {
  const log = document.querySelector<HTMLElement>('[data-ann]');
  // The throttle only applies when posts are already on screen; a fresh visit always loads
  if (!log?.dataset.ann || (log.querySelector('.atx') && Date.now() - annAt < 30_000)) return;
  annAt = Date.now();
  const status = document.querySelector<HTMLElement>('[data-ann-status]');
  try {
    const d = await (await fetch(log.dataset.ann)).json() as { posts?: Post[]; error?: string };
    if (!d.posts) throw new Error(d.error ?? 'bad response');
    if (status) status.textContent = `synced ${new Date().toTimeString().slice(0, 5)}`;
    const feed = JSON.stringify(d.posts);
    if (feed === annFeed && log.querySelector('.atx')) return;
    annFeed = feed;
    const total = d.posts.length;
    log.innerHTML = d.posts.map((p, i) => `<article class="atx" style="--tint:${tint(i)}"><div class="atop"><span class="abars" title="Signal fades with age">${bars(p.ts)}</span><span class="afreq">TX-${String(total - i).padStart(3, '0')}</span><time datetime="${esc(p.ts)}">${stamp(p.ts)}</time>${p.edited ? '<span>edited</span>' : ''}${i ? '' : '<span class="aonair">on air</span>'}</div><div class="abody"><span class="awm" aria-hidden="true">${String(total - i).padStart(3, '0')}</span>${p.text ? `<div class="atext">${discordMarkdown(p.text)}</div>` : ''}${p.images.length || p.videos?.length || p.files?.length ? `<div class="aatt">${p.images.map((u) => `<button type="button" class="aimg" data-src="${esc(u)}">View image</button>`).join('')}${(p.videos ?? []).map((u) => `<button type="button" class="aimg avid" data-src="${esc(u)}" data-video>View video</button>`).join('')}${(p.files ?? []).map((f) => `<a class="afile" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.name)}</a>`).join('')}</div>` : ''}</div></article>`).join('')
      || '<p class="aempty">No updates yet.</p>';
    log.querySelectorAll<HTMLButtonElement>('.aimg').forEach((b) => b.addEventListener('click', () => openLightbox(b.dataset.src ?? '', b.textContent ?? '', 'video' in b.dataset)));
  } catch {
    annAt = 0;
    log.innerHTML = '<p class="aempty">Could not reach the updates feed. Try again in a minute.</p>';
    if (status) status.textContent = 'offline';
  }
}

interface Quota { busy: boolean; editions: Record<string, { left: number; reset: number }> }

let quota: Quota | null = null;
let quotaAt = 0;
let quotaTimer = 0;

const fetchQuota = () => fetch(`${DL_API}/quota`, { signal: AbortSignal.timeout(4000) })
  .then((r) => (r.ok ? r.json() as Promise<Quota> : null))
  .catch(() => null);

const untilReset = (reset: number) => {
  const m = Math.max(1, Math.ceil((reset * 1000 - Date.now()) / 60000));
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
};

// One light per ISO. Red: that ISO's limit is used up until its 3-hour window resets. Green: it can be downloaded.
function showQuota() {
  document.querySelectorAll<HTMLElement>('[data-quota]').forEach((el) => {
    const e = quota?.editions[el.dataset.quota ?? ''];
    el.hidden = !e || !!staffToken();
    if (!e) return;
    el.dataset.state = e.left < 1 ? 'red' : quota!.busy ? 'amber' : 'green';
    el.querySelector('[data-quota-text]')!.textContent = e.left < 1 ? `Limit reached · resets in ${untilReset(e.reset)}`
      : quota!.busy ? '4 downloads running' : `Ready · ${e.left} of 5 left`;
  });
}

async function refreshQuota() {
  quotaAt = Date.now();
  quota = await fetchQuota();
  showQuota();
}

function watchQuota() {
  window.clearInterval(quotaTimer);
  if (!document.querySelector('[data-quota]')) return;
  void refreshQuota();
  quotaTimer = window.setInterval(() => {
    if (!document.querySelector('[data-quota]')) return window.clearInterval(quotaTimer);
    const expired = Object.values(quota?.editions ?? {}).some((e) => e.left < 1 && Date.now() >= e.reset * 1000);
    if (expired || Date.now() - quotaAt > 300_000) void refreshQuota();
    else showQuota();
  }, 30_000);
}

const at = (reset: number) => new Date(reset * 1000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const LIMIT_MSG = {
  limit: (name: string, reset: number) => ['// Download limit', 'Limit reached', `Each ISO can be downloaded 5 times every 3 hours. Your ${name} limit resets in ${untilReset(reset)}, at ${at(reset)}. Its light turns green once it does, and you can download it again.`],
  busy: () => ['// Hold on', '4 downloads already running', 'This connection already has 4 downloads in progress. Let one finish, then try again.'],
};

// Ask the Worker first so a visitor at the limit gets a popup instead of a plain-text error page.
function guardDownloads() {
  const pop = document.querySelector<HTMLElement>('[data-limit]');
  if (!pop) return;
  const set = (mode: keyof typeof LIMIT_MSG | '', name = '', reset = 0) => {
    pop.hidden = !mode;
    if (!mode) return;
    const [kick, title, text] = LIMIT_MSG[mode](name, reset);
    pop.querySelector('[data-limit-kick]')!.textContent = kick;
    pop.querySelector('[data-limit-title]')!.textContent = title;
    pop.querySelector('[data-limit-text]')!.textContent = text;
    pop.querySelector<HTMLElement>('[data-limit-close]')?.focus({ preventScroll: true });
    pop.querySelector('.clbody')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' });
  };
  pop.querySelectorAll('[data-limit-close]').forEach((b) => b.addEventListener('click', () => set('')));
  pop.addEventListener('click', (e) => { if (e.target === pop) set(''); });
  pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(''); });
  document.querySelectorAll<HTMLAnchorElement>('[data-dl]').forEach((a) => a.addEventListener('click', async (e) => {
    if (staffToken()) return;
    e.preventDefault();
    const href = a.href;
    await refreshQuota();
    const ed = quota?.editions[a.dataset.dl ?? ''];
    if (ed && ed.left < 1) set('limit', a.dataset.dlName ?? 'ISO', ed.reset);
    else if (quota?.busy) set('busy');
    else location.href = href;
  }));
}

// Staff mode: download buttons point at the staff links, which always serve the current release uncounted.
function applyStaff() {
  const token = staffToken();
  document.querySelectorAll<HTMLElement>('[data-staff-badge], [data-staff-only]').forEach((el) => { el.hidden = !token; });
  document.querySelectorAll<HTMLElement>('[data-public-only]').forEach((el) => { el.hidden = !!token; });
  document.querySelectorAll<HTMLAnchorElement>('[data-dl]').forEach((a) => {
    a.dataset.href ??= a.href;
    a.href = token ? `${DL_API}/s/${token}/${a.dataset.dl}` : a.dataset.href;
  });
}

// A rotated STAFF_KEY revokes the link, so drop a token the Worker no longer knows.
function checkStaff() {
  const token = staffToken();
  if (!token || !document.querySelector('[data-dl]')) return;
  fetch(`${DL_API}/s/${token}/std`, { method: 'HEAD' })
    .then((r) => { if (r.status === 404) setStaffToken(''); })
    .catch(() => {});
}

interface Edition { file: string; version: string; release?: number; total?: number }
interface Stats { editions: Record<string, Edition>; allTime?: number; releaseTotal?: number }

const fmt = (n: number) => n.toLocaleString('en-US');
const putStat = (key: string, value: string) => {
  document.querySelectorAll<HTMLElement>(`[data-stat="${key}"]`).forEach((el) => { el.textContent = value; });
};
const getStats = (url: string) => fetch(url).then((r) => (r.ok ? r.json() as Promise<Stats> : Promise.reject(new Error(String(r.status)))));

function loadStats() {
  const url = document.querySelector<HTMLElement>('[data-stats]')?.dataset.stats;
  if (!url) return;
  getStats(url)
    .then((d) => {
      Object.entries(d.editions).forEach(([id, e]) => {
        putStat(`${id}.version`, e.version);
        putStat(`${id}.file`, e.file);
        const link = document.querySelector<HTMLAnchorElement>(`[data-dl="${id}"]`);
        if (link) link.dataset.href = `${new URL(url).origin}/dl/${id}?dl=${encodeURIComponent(e.file)}`;
      });
      applyStaff();
    })
    .catch(() => {});
}

// Download counts are staff-only: the Worker hands them out only for a valid staff link token.
function loadCounts() {
  const token = staffToken();
  if (!token || !document.querySelector('[data-staff-only]')) return;
  getStats(`${DL_API}/s/${token}/stats`)
    .then((d) => {
      putStat('allTime', fmt(d.allTime ?? 0));
      putStat('releaseTotal', fmt(d.releaseTotal ?? 0));
      Object.entries(d.editions).forEach(([id, e]) => {
        putStat(`${id}.release`, fmt(e.release ?? 0));
        putStat(`${id}.total`, fmt(e.total ?? 0));
      });
    })
    .catch(() => {});
}

document.addEventListener('astro:after-swap', () => applyTheme(currentTheme()));
document.addEventListener('astro:page-load', initPage);
document.addEventListener('xero:staff', () => { applyStaff(); loadCounts(); showQuota(); });

initFestive();
