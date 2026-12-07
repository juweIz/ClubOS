import { useSyncExternalStore } from 'react';
import { uid, toLocalISO, hashPass } from './util.js';
import { defaultClubTheme } from './themes.js';

const KEY = 'clubos.v2';
const OLD_KEYS = ['clubos.v1'];

/** A clean slate: no accounts, no clubs, nothing invented. */
export function emptyState() {
  return { version: 2, users: [], session: null, clubs: [], members: [], events: [], sessions: [], posts: [], handoffs: [], terms: [], activity: [], prefs: {} };
}

function load() {
  try {
    OLD_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s && s.version === 2) return s;
    }
  } catch {
    /* storage unavailable: run in memory */
  }
  return null;
}

let state = load() || emptyState();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

function set(fn) {
  const next = typeof fn === 'function' ? fn(state) : fn;
  if (next === state) return;
  state = next;
  persist();
  listeners.forEach((l) => l());
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !e.newValue) return;
    try {
      state = JSON.parse(e.newValue);
      listeners.forEach((l) => l());
    } catch {
      /* ignore */
    }
  });
}

export const getState = () => state;
const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useStore = () => useSyncExternalStore(subscribe, getState, getState);

/* ---------------- Selectors ---------------- */
export const currentUser = (s) => s.users.find((u) => u.id === s.session?.userId) || null;
export const userPrefs = (s, uidv = s.session?.userId) => s.prefs[uidv] || {};
export const myMemberships = (s) => {
  const u = currentUser(s);
  return u ? s.members.filter((m) => m.userId === u.id) : [];
};
export const myClubs = (s) => {
  const ms = myMemberships(s);
  return ms.map((m) => ({ club: s.clubs.find((c) => c.id === m.clubId), me: m })).filter((x) => x.club);
};
export function currentContext(s) {
  const list = myClubs(s);
  const pref = userPrefs(s).currentClub;
  return list.find((x) => x.club.id === pref) || list[0] || null;
}
export const isOfficer = (m) => m && (m.role === 'president' || m.role === 'officer');
export const can = (me, action) => {
  if (!me) return false;
  const officer = isOfficer(me);
  switch (action) {
    case 'manage-members':
    case 'run-attendance':
    case 'manage-events':
    case 'post':
    case 'view-reports':
      return officer;
    case 'edit-club':
    case 'change-roles':
      return me.role === 'president';
    default:
      return true;
  }
};
export const clubMembers = (s, clubId) => s.members.filter((m) => m.clubId === clubId);
export const clubSessions = (s, clubId) =>
  s.sessions.filter((x) => x.clubId === clubId).sort((a, b) => a.openedAt.localeCompare(b.openedAt));
export const openSession = (s, clubId) => s.sessions.find((x) => x.clubId === clubId && !x.closedAt) || null;
export const memberById = (s, id) => s.members.find((m) => m.id === id);

/* ---------------- Actions ---------------- */
const log = (s, clubId, kind, memberId, text) => ({
  ...s,
  activity: [{ id: uid('a'), clubId, at: toLocalISO(new Date()), kind, memberId, text }, ...s.activity].slice(0, 400),
});
const meIn = (s, clubId) => myMemberships(s).find((m) => m.clubId === clubId);

export const actions = {
  async login(email, password) {
    const e = email.trim().toLowerCase();
    const u = state.users.find((x) => x.email.toLowerCase() === e);
    if (!u) return { error: 'No account uses that email. Check the spelling or create an account.' };
    if (u.pass !== (await hashPass(password))) return { error: 'That password doesn’t match this account.' };
    set((s) => ({ ...s, session: { userId: u.id, at: toLocalISO(new Date()) } }));
    return { user: u };
  },
  async signup({ name, email, password }) {
    const e = email.trim().toLowerCase();
    if (state.users.some((x) => x.email.toLowerCase() === e)) return { error: 'An account with this email already exists. Sign in instead.' };
    const u = { id: uid('u'), name: name.trim(), email: e, pass: await hashPass(password), createdAt: toLocalISO(new Date()), onboarded: false };
    set((s) => ({
      ...s,
      users: [...s.users, u],
      session: { userId: u.id, at: toLocalISO(new Date()) },
      prefs: { ...s.prefs, [u.id]: { currentClub: null, notify: { posts: true, events: true, digest: false }, theme: 'system', motion: 'system' } },
    }));
    return { user: u };
  },
  logout() {
    set((s) => ({ ...s, session: null }));
  },
  updateUser(patch) {
    set((s) => {
      const u = currentUser(s);
      if (!u) return s;
      const users = s.users.map((x) => (x.id === u.id ? { ...x, ...patch } : x));
      const members = patch.name ? s.members.map((m) => (m.userId === u.id ? { ...m, name: patch.name } : m)) : s.members;
      return { ...s, users, members };
    });
  },
  async changePassword(current, next) {
    const u = currentUser(state);
    if (u.pass !== (await hashPass(current))) return { error: 'Current password is incorrect.' };
    const pass = await hashPass(next);
    set((s) => ({ ...s, users: s.users.map((x) => (x.id === u.id ? { ...x, pass } : x)) }));
    return { ok: true };
  },
  setPrefs(patch) {
    set((s) => {
      const id = s.session?.userId;
      if (!id) return s;
      return { ...s, prefs: { ...s.prefs, [id]: { ...(s.prefs[id] || {}), ...patch } } };
    });
  },
  switchClub(clubId) {
    actions.setPrefs({ currentClub: clubId });
  },

  /* Clubs */
  createClub({ name, category, description, day, time, room, title, about = '' }) {
    const u = currentUser(state);
    const id = uid('c');
    const short = name.split(/\s+/)[0];
    const invite = `${short.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const tones = ['lime', 'orange', 'mint', 'sand'];
    const glyphs = ['bars', 'ring', 'split', 'grid'];
    set((s) => {
      const n = s.clubs.length;
      const club = { id, name: name.trim(), short, category, description: (description || about).trim(), about: about.trim(), theme: defaultClubTheme(`${name} ${category} ${about || description}`), tone: tones[n % 4], glyph: glyphs[n % 4], invite, createdAt: toLocalISO(new Date()), meets: { day: Number(day), time, room: room.trim() } };
      const me = { id: uid('m'), clubId: id, userId: u.id, name: u.name, email: u.email, role: 'president', title: title || 'President', year: '', major: '', joined: toLocalISO(new Date()), status: 'active' };
      const next = { ...s, clubs: [...s.clubs, club], members: [...s.members, me], prefs: { ...s.prefs, [u.id]: { ...(s.prefs[u.id] || {}), currentClub: id } } };
      return log(next, id, 'club', me.id, 'started the club on ClubOS');
    });
    return id;
  },
  joinClub(code) {
    const u = currentUser(state);
    const c = state.clubs.find((x) => x.invite.toLowerCase() === code.trim().toLowerCase());
    if (!c) return { error: 'That invite code doesn’t match any club. Codes look like ABC-1234.' };
    if (state.members.some((m) => m.clubId === c.id && m.userId === u.id)) return { error: `You’re already a member of ${c.name}.` };
    set((s) => {
      const me = { id: uid('m'), clubId: c.id, userId: u.id, name: u.name, email: u.email, role: 'member', title: '', year: '', major: '', joined: toLocalISO(new Date()), status: 'active' };
      const next = { ...s, members: [...s.members, me], prefs: { ...s.prefs, [u.id]: { ...(s.prefs[u.id] || {}), currentClub: c.id } } };
      return log(next, c.id, 'join', me.id, 'joined the club');
    });
    return { club: c };
  },
  updateClub(clubId, patch) {
    set((s) => ({ ...s, clubs: s.clubs.map((c) => (c.id === clubId ? { ...c, ...patch, meets: { ...c.meets, ...(patch.meets || {}) } } : c)) }));
  },
  leaveClub(clubId) {
    set((s) => {
      const me = meIn(s, clubId);
      if (!me) return s;
      return { ...s, members: s.members.filter((m) => m.id !== me.id) };
    });
  },
  completeOnboarding() {
    actions.updateUser({ onboarded: true });
  },

  /* Members */
  addMember(clubId, data) {
    const m = { id: uid('m'), clubId, name: data.name.trim(), email: data.email.trim(), role: data.role || 'member', title: data.title || '', year: data.year || '', major: data.major || '', joined: toLocalISO(new Date()), status: 'active' };
    set((s) => log({ ...s, members: [...s.members, m] }, clubId, 'join', m.id, 'was added to the roster'));
    return m;
  },
  updateMember(id, patch) {
    set((s) => ({ ...s, members: s.members.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));
  },
  removeMember(id) {
    let removed;
    set((s) => {
      removed = s.members.find((m) => m.id === id);
      return { ...s, members: s.members.filter((m) => m.id !== id) };
    });
    return removed;
  },
  restoreMember(m) {
    set((s) => ({ ...s, members: [...s.members, m] }));
  },

  /* Events */
  saveEvent(ev) {
    set((s) => {
      const exists = s.events.some((e) => e.id === ev.id);
      const me = meIn(s, ev.clubId);
      const next = { ...s, events: exists ? s.events.map((e) => (e.id === ev.id ? ev : e)) : [...s.events, { rsvps: [], ...ev, id: ev.id || uid('e') }] };
      return exists ? next : log(next, ev.clubId, 'event', me?.id, `scheduled ${ev.title}`);
    });
  },
  deleteEvent(id) {
    let removed;
    set((s) => {
      removed = s.events.find((e) => e.id === id);
      return { ...s, events: s.events.filter((e) => e.id !== id) };
    });
    return removed;
  },
  restoreEvent(ev) {
    set((s) => ({ ...s, events: [...s.events, ev] }));
  },
  toggleRsvp(eventId) {
    set((s) => {
      const ev = s.events.find((e) => e.id === eventId);
      const me = meIn(s, ev.clubId);
      if (!me) return s;
      const going = ev.rsvps.includes(me.id);
      const events = s.events.map((e) => (e.id === eventId ? { ...e, rsvps: going ? e.rsvps.filter((x) => x !== me.id) : [...e.rsvps, me.id] } : e));
      const next = { ...s, events };
      return going ? next : log(next, ev.clubId, 'rsvp', me.id, `is going to ${ev.title.toLowerCase()}`);
    });
  },

  /* Attendance */
  openSession(clubId, eventId) {
    const id = uid('s');
    set((s) => {
      if (openSession(s, clubId)) return s;
      const me = meIn(s, clubId);
      const next = { ...s, sessions: [...s.sessions, { id, clubId, eventId, openedAt: toLocalISO(new Date()), closedAt: null, checkins: [] }] };
      return log(next, clubId, 'session', me?.id, 'opened check-in');
    });
    return id;
  },
  closeSession(sessionId) {
    set((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, closedAt: toLocalISO(new Date()) } : x)) }));
  },
  reopenSession(sessionId) {
    set((s) => ({ ...s, sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, closedAt: null } : x)) }));
  },
  checkIn(sessionId, memberId, method = 'manual') {
    let result = 'ok';
    set((s) => {
      const sess = s.sessions.find((x) => x.id === sessionId);
      if (!sess || sess.closedAt) {
        result = 'closed';
        return s;
      }
      if (sess.checkins.some((c) => c.memberId === memberId)) {
        result = 'duplicate';
        return s;
      }
      const sessions = s.sessions.map((x) => (x.id === sessionId ? { ...x, checkins: [...x.checkins, { memberId, at: toLocalISO(new Date()), method }] } : x));
      return log({ ...s, sessions }, sess.clubId, 'checkin', memberId, 'checked in');
    });
    return result;
  },
  undoCheckIn(sessionId, memberId) {
    set((s) => ({
      ...s,
      sessions: s.sessions.map((x) => (x.id === sessionId ? { ...x, checkins: x.checkins.filter((c) => c.memberId !== memberId) } : x)),
      activity: s.activity.filter((a) => !(a.kind === 'checkin' && a.memberId === memberId && Date.now() - new Date(a.at) < 3 * 3600000)),
    }));
  },

  /* Announcements */
  createPost(clubId, { title, body, audience, pinned }) {
    set((s) => {
      const me = meIn(s, clubId);
      const p = { id: uid('p'), clubId, title: title.trim(), body: body.trim(), audience, pinned: !!pinned, authorId: me.id, at: toLocalISO(new Date()), reads: [me.id] };
      return log({ ...s, posts: [p, ...s.posts] }, clubId, 'post', me.id, `posted “${p.title}”`);
    });
  },
  updatePost(id, patch) {
    set((s) => ({ ...s, posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  },
  deletePost(id) {
    let removed;
    set((s) => {
      removed = s.posts.find((p) => p.id === id);
      return { ...s, posts: s.posts.filter((p) => p.id !== id) };
    });
    return removed;
  },
  restorePost(p) {
    set((s) => ({ ...s, posts: [p, ...s.posts] }));
  },
  markRead(postId) {
    set((s) => {
      const p = s.posts.find((x) => x.id === postId);
      const me = p && meIn(s, p.clubId);
      if (!me || p.reads.includes(me.id)) return s;
      return { ...s, posts: s.posts.map((x) => (x.id === postId ? { ...x, reads: [...x.reads, me.id] } : x)) };
    });
  },

  /* Handoff */
  createHandoff(clubId, { role, toId, term, due }) {
    const id = uid('h');
    set((s) => {
      const me = meIn(s, clubId);
      const h = { id, clubId, role, fromId: me.id, toId, term, due, notes: '', signed: { from: false, to: false }, items: [] };
      return log({ ...s, handoffs: [...s.handoffs, h] }, clubId, 'handoff', me.id, `started the ${role} handoff`);
    });
    return id;
  },
  updateHandoff(id, patch) {
    set((s) => ({ ...s, handoffs: s.handoffs.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  },
  toggleHandoffItem(hid, itemId) {
    set((s) => ({
      ...s,
      handoffs: s.handoffs.map((h) =>
        h.id === hid ? { ...h, items: h.items.map((i) => (i.id === itemId ? { ...i, done: !i.done, doneAt: i.done ? null : toLocalISO(new Date()) } : i)) } : h,
      ),
    }));
  },
  addHandoffItem(hid, item) {
    set((s) => ({ ...s, handoffs: s.handoffs.map((h) => (h.id === hid ? { ...h, items: [...h.items, { id: uid('hi'), done: false, doneAt: null, detail: '', ...item }] } : h)) }));
  },
  updateHandoffItem(hid, itemId, patch) {
    set((s) => ({ ...s, handoffs: s.handoffs.map((h) => (h.id === hid ? { ...h, items: h.items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)) } : h)) }));
  },
  removeHandoffItem(hid, itemId) {
    set((s) => ({ ...s, handoffs: s.handoffs.map((h) => (h.id === hid ? { ...h, items: h.items.filter((i) => i.id !== itemId) } : h)) }));
  },
  signHandoff(hid, side, value = true) {
    set((s) => {
      const h = s.handoffs.find((x) => x.id === hid);
      const next = { ...s, handoffs: s.handoffs.map((x) => (x.id === hid ? { ...x, signed: { ...x.signed, [side]: value } } : x)) };
      return value ? log(next, h.clubId, 'handoff', side === 'from' ? h.fromId : h.toId, `signed off on the ${h.role} handoff`) : next;
    });
  },

  /** Remove every account and club stored in this browser. */
  resetAll() {
    set(emptyState());
  },
};
