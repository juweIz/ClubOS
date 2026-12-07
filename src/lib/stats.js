import { clubMembers, clubSessions } from './store.js';
import { DAY } from './util.js';

/** One tick per closed or open attendance session: the club's Pulse. */
export function pulseSeries(s, clubId) {
  const ms = clubMembers(s, clubId);
  return clubSessions(s, clubId).map((sess) => {
    const at = new Date(sess.openedAt);
    const eligible = ms.filter((m) => new Date(m.joined) <= new Date(+at + DAY)).length || 1;
    const count = sess.checkins.length;
    const ev = s.events.find((e) => e.id === sess.eventId);
    return { id: sess.id, at: sess.openedAt, count, eligible, rate: Math.min(1, count / eligible), title: ev?.title || 'Meeting', live: !sess.closedAt };
  });
}

export function clubStats(s, clubId) {
  const series = pulseSeries(s, clubId);
  const ms = clubMembers(s, clubId);
  const sessions = clubSessions(s, clubId);
  const closed = series.filter((x) => !x.live);
  const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b.rate, 0) / arr.length : 0);
  const half = Math.floor(closed.length / 2);
  const recent = closed.slice(-4);
  const prior = closed.slice(-8, -4);
  const recent4 = sessions.filter((x) => x.closedAt).slice(-4);
  const attendedRecent = new Set(recent4.flatMap((x) => x.checkins.map((c) => c.memberId)));
  const now = Date.now();
  const newMembers = ms.filter((m) => now - new Date(m.joined) < 30 * DAY);
  const atRisk = ms.filter(
    (m) => m.status === 'active' && recent4.length >= 3 && now - new Date(m.joined) > 30 * DAY && !recent4.slice(-3).some((x) => x.checkins.some((c) => c.memberId === m.id)),
  );
  let streak = 0;
  for (let i = closed.length - 1; i >= 0 && closed[i].rate >= 0.6; i--) streak++;
  const best = closed.reduce((b, x) => (!b || x.rate > b.rate ? x : b), null);
  return {
    series,
    termAvg: avg(closed),
    firstHalf: avg(closed.slice(0, half)),
    secondHalf: avg(closed.slice(half)),
    recentAvg: avg(recent),
    priorAvg: avg(prior),
    delta: avg(recent) - avg(prior),
    total: ms.length,
    active: attendedRecent.size,
    newMembers,
    atRisk,
    streak,
    best,
    meetings: closed.length,
  };
}

/** Booleans for the member's last n closed sessions (oldest first). */
export function memberTrail(s, member, n = 10) {
  const sess = clubSessions(s, member.clubId).filter((x) => x.closedAt).slice(-n);
  return sess.map((x) => ({
    id: x.id,
    at: x.openedAt,
    eligible: new Date(member.joined) <= new Date(+new Date(x.openedAt) + DAY),
    present: x.checkins.some((c) => c.memberId === member.id),
  }));
}

export function memberRate(s, member) {
  const t = memberTrail(s, member, 50).filter((x) => x.eligible);
  if (!t.length) return null;
  return t.filter((x) => x.present).length / t.length;
}

export function lastSeen(s, member) {
  const sess = clubSessions(s, member.clubId);
  for (let i = sess.length - 1; i >= 0; i--) {
    const c = sess[i].checkins.find((x) => x.memberId === member.id);
    if (c) return c.at;
  }
  return null;
}
