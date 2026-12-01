import { DL_API } from '../config';

// Staff link token from the hidden `staff` terminal command; the key itself is never stored.
const KEY = 'xero-staff';

export function staffToken() {
  try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; }
}

export function setStaffToken(token: string) {
  try {
    if (token) localStorage.setItem(KEY, token);
    else localStorage.removeItem(KEY);
  } catch { /* storage blocked */ }
  document.dispatchEvent(new Event('xero:staff'));
}

export async function requestStaff(key: string): Promise<'ok' | 'wrong' | 'busy' | 'offline'> {
  try {
    const r = await fetch(`${DL_API}/staff/link`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key }) });
    if (r.status === 403) return 'wrong';
    if (r.status === 429) return 'busy';
    const token = r.ok ? ((await r.json()) as { token?: string }).token : '';
    if (!token) return 'offline';
    setStaffToken(token);
    return 'ok';
  } catch {
    return 'offline';
  }
}
