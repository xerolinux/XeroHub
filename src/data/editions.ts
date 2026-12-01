// Latest ISO per edition. Counts are a build-time snapshot; the live numbers come from the download API.
export interface EditionInfo {
  id: 'std' | 'nvidia';
  name: string;
  file: string;
  sizeGB: string;
  sha256: string;
  sha1: string;
  md5: string;
  date: string;
  blurb: string;
  // Name split for two-tone colouring, plus the disc's two RGB colours.
  l1: string; sep: string; l2: string; c1: string; c2: string; a: string; b: string;
  release: number;
  total: number;
}

export const EDITIONS: EditionInfo[] = [
  { id: 'std', name: 'Intel / AMD', file: 'xerolinux-2026.12-x86_64.iso', sizeGB: '5.9 GB', sha256: '86707633d921beb8897d88e02392c3af7f82950ea1c8ccfc4bba4dc9bfec595c', sha1: 'fe65ffea1cb18915c4c8ac3b27f8fcbf40a0f6e2', md5: 'e94938e82606e9afed4631ccbce427c2', date: 'Dec 1, 2026', blurb: 'For systems with an Intel or AMD GPU/iGPU', l1: 'Intel', sep: ' / ', l2: 'AMD', c1: '#84b0f8', c2: '#f69292', a: '66,133,244', b: '238,57,57', release: 0, total: 1048 },
  { id: 'nvidia', name: 'nVidia', file: 'xerolinux-nvidia-2026.12-x86_64.iso', sizeGB: '7.3 GB', sha256: 'a272e6eea59f2a48f2e713d9cf52a1407264129923e2b013f3a74fabdfd34462', sha1: 'd1a895d8057754251dd53f958cbc0bf1a5b498dc', md5: 'e9a2d19ba8b07df4e3b97b693331c4d8', date: 'Dec 1, 2026', blurb: 'For systems with an nVidia GPU', l1: 'nVidia', sep: '', l2: '', c1: '#2bd05a', c2: '#2bd05a', a: '43,208,90', b: '86,87,245', release: 0, total: 954 },
];

export const ISO_FEATURES = ['Live Environment based', 'Post-install toolkit included', 'Dedicated Intel/AMD & nVidia ISOs', 'Brand-new Xen graphical installer', 'Kernel Manager for CachyOS & tuned kernels', 'Hybrid graphics optimized out of the box'];

export const VERSION = EDITIONS[0].file.match(/\d{4}\.\d{2}/)?.[0] ?? '';

export const discStyle = (a: string, b: string) =>
  `background: radial-gradient(circle, var(--bg) 0 14%, rgba(255,255,255,0.55) 14.5% 16.5%, rgba(10,12,28,0.35) 17% 30%, transparent 30.5%), conic-gradient(from 0deg, rgb(${a}), rgba(${a},0.55) 12%, #fff 18%, rgba(${a},0.7) 25%, rgb(${b}) 42%, rgba(${b},0.6) 55%, #fff 62%, rgba(${b},0.75) 70%, rgb(${a}) 88%, rgb(${a})); box-shadow: 0 0 18px rgba(${a},0.4), inset 0 0 0 1px rgba(255,255,255,0.35);`;
