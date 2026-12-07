export const uid = (p = 'id') => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export function prng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const cx = (...a) => a.filter(Boolean).join(' ');

/* ---------- Dates (always local time) ---------- */
export const DAY = 86400000;
export const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
export const startOfWeek = (d) => {
  const x = startOfDay(d);
  const dow = (x.getDay() + 6) % 7; // Monday first
  return addDays(x, -dow);
};
export const sameDay = (a, b) => startOfDay(a).getTime() === startOfDay(b).getTime();

/** Local ISO without timezone, e.g. 2026-12-03T18:30 */
export const toLocalISO = (d) => {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`;
};
export const toDateInput = (d) => toLocalISO(d).slice(0, 10);
export const toTimeInput = (d) => toLocalISO(d).slice(11, 16);
export const fromLocal = (date, time) => {
  const [y, m, dd] = date.split('-').map(Number);
  const [h, mi] = (time || '00:00').split(':').map(Number);
  return new Date(y, m - 1, dd, h, mi);
};

const fmt = (opts) => new Intl.DateTimeFormat('en-US', opts);
const F = {
  time: fmt({ hour: 'numeric', minute: '2-digit' }),
  day: fmt({ weekday: 'short' }),
  dayLong: fmt({ weekday: 'long' }),
  md: fmt({ month: 'short', day: 'numeric' }),
  mdy: fmt({ month: 'short', day: 'numeric', year: 'numeric' }),
  month: fmt({ month: 'long', year: 'numeric' }),
  monthShort: fmt({ month: 'short' }),
};
export const fTime = (d) => F.time.format(new Date(d)).replace(' AM', ' am').replace(' PM', ' pm');
export const fDay = (d) => F.day.format(new Date(d));
export const fDayLong = (d) => F.dayLong.format(new Date(d));
export const fMD = (d) => F.md.format(new Date(d));
export const fMDY = (d) => F.mdy.format(new Date(d));
export const fMonth = (d) => F.month.format(new Date(d));
export const fMonthShort = (d) => F.monthShort.format(new Date(d));

export function relDay(d, now = new Date()) {
  const diff = Math.round((startOfDay(d) - startOfDay(now)) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1 && diff < 7) return fDayLong(d);
  return `${fDay(d)}, ${fMD(d)}`;
}

export function ago(d, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(d)) / 1000));
  if (s < 45) return 'just now';
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const dd = Math.round(h / 24);
  if (dd < 7) return `${dd} day${dd > 1 ? 's' : ''} ago`;
  return fMD(d);
}

export function until(d, now = Date.now()) {
  const ms = new Date(d) - now;
  if (ms <= 0) return 'now';
  const m = Math.round(ms / 60000);
  if (m < 60) return `in ${m} min`;
  const h = Math.round(m / 60);
  if (h < 36) return `in ${h} hr`;
  const dd = Math.round(h / 24);
  return `in ${dd} days`;
}

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

export const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

export async function hashPass(pw) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`clubos:${pw}`));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    let h = 5381;
    for (const c of `clubos:${pw}`) h = (h * 33) ^ c.charCodeAt(0);
    return `f${(h >>> 0).toString(16)}`;
  }
}

export function toCSV(rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(esc).join(',')).join('\n');
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

/** Rotating 6-character check-in code, changes every 30s */
const ALPH = 'ACDEFHJKMNPRTUVWXY34679';
export function checkinCode(sessionId, t = Date.now(), offset = 0) {
  const win = Math.floor(t / 30000) + offset;
  let h = 2166136261;
  for (const c of `${sessionId}:${win}`) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += ALPH[(h >>> 0) % ALPH.length];
    h = Math.imul(h ^ (h >>> 13), 2654435761);
  }
  return out;
}
