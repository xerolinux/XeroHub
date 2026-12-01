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

const REPLY = {
  wrong: 'Access denied · wrong key',
  busy: 'Access locked · too many attempts, try later',
  offline: 'Link down · download service unreachable',
} as const;

const parts = (form: HTMLFormElement) => ({
  key: form.querySelector<HTMLInputElement>('input[name="key"]')!,
  msg: form.querySelector<HTMLElement>('[data-staff-msg]')!,
  submit: form.querySelector<HTMLButtonElement>('[data-staff-submit]')!,
  label: form.querySelector<HTMLElement>('[data-staff-label]')!,
});

const status = (msg: HTMLElement, text: string, state = '') => {
  msg.textContent = text;
  msg.dataset.state = state;
};

export function openStaffPopup() {
  const wrap = document.querySelector<HTMLElement>('[data-staff]');
  const form = wrap?.querySelector<HTMLFormElement>('[data-staff-form]');
  if (!wrap || !form) return;
  const on = !!staffToken();
  const { key, msg, submit, label } = parts(form);
  form.dataset.on = String(on);
  form.querySelectorAll<HTMLElement>('[data-staff-off]').forEach((el) => { el.hidden = on; });
  form.querySelectorAll<HTMLElement>('[data-staff-on]').forEach((el) => { el.hidden = !on; });
  label.textContent = on ? 'Turn it off' : 'Turn it on';
  submit.disabled = false;
  key.value = '';
  status(msg, on ? 'Clearance active' : 'Awaiting key', on ? 'ok' : '');
  wrap.hidden = false;
  (on ? submit : key).focus({ preventScroll: true });
}

export function initStaffPopup() {
  const wrap = document.querySelector<HTMLElement>('[data-staff]');
  const form = wrap?.querySelector<HTMLFormElement>('[data-staff-form]');
  if (!wrap || !form || form.dataset.ready) return;
  form.dataset.ready = '1';
  const { key, msg, submit } = parts(form);
  const close = () => { wrap.hidden = true; key.value = ''; };
  form.querySelector('[data-staff-close]')!.addEventListener('click', close);
  wrap.addEventListener('click', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (staffToken()) { setStaffToken(''); close(); return; }
    if (!key.value) { key.focus(); return; }
    submit.disabled = true;
    status(msg, 'Verifying key', 'busy');
    const res = await requestStaff(key.value);
    if (res === 'ok') {
      status(msg, 'Access granted', 'ok');
      setTimeout(close, 700);
      return;
    }
    submit.disabled = false;
    status(msg, REPLY[res], 'err');
    form.classList.remove('spshake');
    void form.offsetWidth;
    form.classList.add('spshake');
    key.select();
  });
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
