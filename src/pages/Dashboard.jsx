import { useEffect, useMemo, useState } from 'react';
import { useStore, actions, currentUser, currentContext, can, isOfficer, openSession, clubMembers, memberById } from '../lib/store.js';
import { clubStats, memberTrail, memberRate } from '../lib/stats.js';
import { Pulse, Avatar, Trail } from '../ui/Signature.jsx';
import { Crowd } from '../ui/People.jsx';
import { clubTheme } from '../lib/themes.js';
import { Icon } from '../ui/Icon.jsx';
import { Button, useToast, Empty } from '../ui/kit.jsx';
import { go } from '../lib/router.js';
import { roleLabel } from '../shell/Shell.jsx';
import { fTime, fDayLong, fMD, relDay, until, ago, pct, startOfDay, addDays, sameDay, cx, fMonthShort } from '../lib/util.js';

const KIND_ICON = { checkin: 'check', post: 'announce', rsvp: 'events', join: 'user', session: 'attendance', event: 'events', handoff: 'handoff', club: 'clubs' };

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function Dashboard() {
  const s = useStore();
  const toast = useToast();
  const user = currentUser(s);
  const { club, me } = currentContext(s);
  const officer = isOfficer(me);
  const th = clubTheme(club);
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => clearInterval(t);
  }, []);

  const now = Date.now();
  const stats = useMemo(() => clubStats(s, club.id), [s, club.id]);
  const upcoming = useMemo(
    () => s.events.filter((e) => e.clubId === club.id && new Date(e.end) > now).sort((a, b) => a.start.localeCompare(b.start)),
    [s.events, club.id, now],
  );
  const next = upcoming.find((e) => e.type === 'meeting') || upcoming[0];
  const live = openSession(s, club.id);
  const ahead = upcoming.filter((e) => e.type === 'meeting').length;

  const week = upcoming.filter((e) => new Date(e.start) < addDays(startOfDay(now), 8) && e.id !== next?.id);
  const activity = s.activity.filter((a) => a.clubId === club.id).slice(0, 8);
  const members = clubMembers(s, club.id);
  const officers = members.filter((m) => m.role !== 'member');
  const inactive = members.filter((m) => m.status === 'inactive');
  const pinned = s.posts.filter((p) => p.clubId === club.id && (officer || p.audience === 'all')).sort((a, b) => b.pinned - a.pinned || b.at.localeCompare(a.at))[0];
  const handoff = s.handoffs.find((h) => h.clubId === club.id && (h.fromId === me.id || h.toId === me.id)) || (officer ? s.handoffs.find((h) => h.clubId === club.id) : null);
  const myTrail = memberTrail(s, me, 12);
  const myRate = memberRate(s, me);

  const going = next ? next.rsvps.includes(me.id) : false;
  const goingNames = next ? next.rsvps.map((id) => memberById(s, id)?.name).filter(Boolean) : [];

  const startCheckin = () => {
    actions.openSession(club.id, next?.id || null);
    toast('Check-in is open');
    go('attendance');
  };

  const deltaPts = Math.round(stats.delta * 100);
  const finding =
    stats.meetings < 2
      ? 'Your pulse fills in as you take attendance. Each meeting becomes a tick.'
      : `Turnout averaged ${pct(stats.recentAvg, 1)}% over the last four meetings${deltaPts > 1 ? `, up ${deltaPts} points` : deltaPts < -1 ? `, down ${-deltaPts} points` : ', holding steady'}.`;

  return (
    <div className="dash">
      <div className="dash-hello">
        <p className="t-label">{fDayLong(now)}, {fMD(now)}</p>
        <h1 className="t-title">
          {greeting()}, {user.name.split(' ')[0]}
        </h1>
      </div>

      <section className={cx('hero-next', live && 'is-live')} aria-label="Next meeting">
        {live ? (
          <div className="hn-main">
            <div className="hn-kicker">
              <span className="live-dot" /> Check-in is open
            </div>
            <p className="hn-when">
              <span className="num">{live.checkins.length}</span> checked in
            </p>
            <p className="hn-meta">
              Opened {ago(live.openedAt)} · {members.length} on the roster
            </p>
            <div className="hn-actions">
              <Button variant="accent" icon="attendance" onClick={() => go('attendance')}>
                {officer ? 'Go to check-in' : 'Check in now'}
              </Button>
            </div>
          </div>
        ) : next ? (
          <div className="hn-main">
            <div className="hn-kicker">{next.type === 'meeting' ? `Next ${th.meeting.toLowerCase()}` : 'Coming up'} · {until(next.start, now)}</div>
            <p className="hn-when">
              {relDay(next.start, new Date(now))}, <span className="nowrap">{fTime(next.start)}</span>
            </p>
            <p className="hn-title">{next.title}</p>
            <p className="hn-meta">
              <Icon name="place" size={15} /> {next.location}
            </p>
            {next.desc && <p className="hn-desc">{next.desc}</p>}
            <div className="hn-actions">
              <Button
                variant={going ? 'onforest' : 'accent'}
                icon={going ? 'check' : undefined}
                onClick={() => {
                  actions.toggleRsvp(next.id);
                  toast(going ? 'RSVP removed' : `You’re going · ${fDayLong(next.start)}`);
                }}
              >
                {going ? 'Going' : 'I’m going'}
              </Button>
              {can(me, 'run-attendance') && (
                <Button variant="onforest" icon="attendance" onClick={startCheckin}>
                  Open check-in
                </Button>
              )}
              <button type="button" className="hn-link" onClick={() => go('events', { select: next.id })}>
                Details <Icon name="arrowRight" size={15} />
              </button>
            </div>
          </div>
        ) : (
          <div className="hn-main">
            <div className="hn-kicker">Nothing scheduled</div>
            <p className="hn-when">{can(me, 'manage-events') ? `Plan the next ${th.meeting.toLowerCase()}` : `No ${th.meeting.toLowerCase()}s yet`}</p>
            <p className="hn-meta">{can(me, 'manage-events') ? 'Members see it here as soon as you add it.' : 'When your officers schedule one, it shows up here.'}</p>
            {can(me, 'manage-events') && (
              <div className="hn-actions">
                <Button variant="accent" icon="plus" onClick={() => go('events', { open: 'new' })}>
                  Schedule a {th.meeting.toLowerCase()}
                </Button>
              </div>
            )}
          </div>
        )}
        {next && !live && (
          <div className="hn-side">
            <div className="hn-date" aria-hidden="true">
              <span className="hn-month">{fMonthShort(next.start)}</span>
              <span className="hn-day num">{new Date(next.start).getDate()}</span>
            </div>
            <div className="hn-going">
              {goingNames.length > 0 ? (
                <>
                  <Crowd names={going ? [user.name, ...goingNames.filter((n) => n !== user.name)] : goingNames} max={9} height={58} label={`${goingNames.length} going`} />
                  <span>
                    <b className="num">{goingNames.length}</b> going{going ? ', including you' : ''}
                  </span>
                </>
              ) : (
                <span>No RSVPs yet. Be the first.</span>
              )}
            </div>
          </div>
        )}
        {live && (
          <div className="hn-side hn-side-live">
            <Crowd names={live.checkins.slice(-10).map((c) => memberById(s, c.memberId)?.name).filter(Boolean)} max={10} height={60} label="Checked in" className="hn-livecrowd" />
            <div className="hn-livefeed">
              {live.checkins
                .slice(-5)
                .reverse()
                .map((c) => (
                  <div key={c.memberId} className="hn-liverow">
                    <Avatar name={memberById(s, c.memberId)?.name} size={26} />
                    <span>{memberById(s, c.memberId)?.name}</span>
                    <em>{fTime(c.at)}</em>
                  </div>
                ))}
              {live.checkins.length === 0 && <p className="hn-meta">Arrivals appear here as people check in.</p>}
            </div>
          </div>
        )}
      </section>

      <section className="agenda-card" aria-label="This week">
        <div className="ac-head">
          <h2 className="t-section">This week</h2>
          <a className="link" href="#events">
            Calendar <Icon name="arrowRight" size={14} />
          </a>
        </div>
        {week.length === 0 ? (
          <p className="ac-empty">Nothing else on the calendar for the next seven days.</p>
        ) : (
          <ol className="ac-list">
            {week.slice(0, 5).map((e, i) => {
              const showDay = i === 0 || !sameDay(week[i - 1].start, e.start);
              return (
                <li key={e.id}>
                  {showDay && <div className="ac-day">{relDay(e.start, new Date(now))}</div>}
                  <button type="button" className="ac-row" onClick={() => go('events', { select: e.id })}>
                    <span className="ac-time num">{fTime(e.start)}</span>
                    <span className="ac-what">
                      <span className="ac-title">{e.title}</span>
                      <span className="ac-loc">{e.location}</span>
                    </span>
                    {e.rsvps.includes(me.id) && <span className="ac-going" title="You’re going" />}
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="pulse-band" aria-label="Club pulse">
        <div className="pb-text">
          <h2 className="t-section">Club pulse</h2>
          <p className="pb-finding">{finding}</p>
          <dl className="pb-figs">
            <div>
              <dt>Term average</dt>
              <dd>
                <span className="t-figure">{stats.meetings ? `${pct(stats.termAvg, 1)}%` : '—'}</span>
                {stats.meetings >= 8 && (
                  <span className={cx('delta', deltaPts > 1 ? 'delta-up' : deltaPts < -1 ? 'delta-down' : 'delta-flat')}>
                    <Icon name={deltaPts >= 0 ? 'up' : 'down'} size={12} stroke={2.4} />
                    {Math.abs(deltaPts)}
                  </span>
                )}
              </dd>
            </div>
            <div>
              <dt>Active members</dt>
              <dd>
                <span className="t-figure">{stats.active}</span>
                <span className="pb-of">of {stats.total}</span>
              </dd>
            </div>
            <div>
              <dt>Meetings held</dt>
              <dd>
                <span className="t-figure">{stats.meetings}</span>
              </dd>
            </div>
            <div>
              <dt>Above 60% streak</dt>
              <dd>
                <span className="t-figure">{stats.streak}</span>
                <span className="pb-of">in a row</span>
              </dd>
            </div>
          </dl>
        </div>
        <div className="pb-chart">
          {stats.series.length ? (
            <Pulse series={stats.series} ahead={Math.min(ahead, 5)} height={150} avg={stats.meetings ? stats.termAvg : null} labels />
          ) : (
            <Empty compact title="No attendance yet">Open check-in at your next meeting to start the pulse.</Empty>
          )}
        </div>
      </section>

      <section className="panel feed" aria-label="Activity">
        <div className="panel-head">
          <h2 className="t-section">Activity</h2>
          {live && (
            <span className="pill pill-soft">
              <i className="live-dot live-dot-sm" /> Live
            </span>
          )}
        </div>
        <ol className="feed-list">
          {activity.length === 0 && <Empty compact title="Quiet so far">Check-ins, RSVPs and posts show up here.</Empty>}
          {activity.map((a) => {
            const m = memberById(s, a.memberId);
            return (
              <li key={a.id} className="feed-row">
                <span className="feed-av">
                  <Avatar name={m?.name || 'Former member'} size={30} />
                  <span className={cx('feed-kind', `fk-${a.kind}`)}>
                    <Icon name={KIND_ICON[a.kind] || 'spark'} size={10} stroke={2.4} />
                  </span>
                </span>
                <p className="feed-text">
                  <b>{m?.name || 'Former member'}</b> {a.text}
                </p>
                <time className="feed-time">{ago(a.at, now)}</time>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="panel roster-card" aria-label="Members">
        <div className="panel-head">
          <h2 className="t-section">Members</h2>
          <a className="link" href="#members">
            Directory <Icon name="arrowRight" size={14} />
          </a>
        </div>
        <div className="panel-body">
          <div className="rc-total">
            <span className="t-figure">{members.length}</span>
            <span className="t-small">
              {officers.length} officer{officers.length === 1 ? '' : 's'} · {members.length - officers.length - inactive.length} {members.length - officers.length - inactive.length === 1 ? th.member : th.members}{inactive.length ? ` · ${inactive.length} inactive` : ''}
            </span>
          </div>
          <div className="rc-bar" aria-hidden="true">
            <i style={{ flex: officers.length }} className="rc-off" />
            <i style={{ flex: members.length - officers.length - inactive.length }} className="rc-mem" />
            <i style={{ flex: inactive.length }} className="rc-in" />
          </div>
          {stats.newMembers.length > 0 && (
            <div className="rc-block">
              <p className="t-label">New this month</p>
              <div className="rc-new">
                <Crowd
                  names={stats.newMembers.slice(0, 8).map((m) => m.name)}
                  height={50}
                  label="New members"
                  onPick={(n) => {
                    const m = stats.newMembers.find((x) => x.name === n);
                    if (m) go('members', { select: m.id });
                  }}
                />
                <span className="t-small">Say hi. Click someone to open their profile.</span>
              </div>
            </div>
          )}
          {officer && stats.atRisk.length > 0 && (
            <div className="rc-block">
              <p className="t-label">Missed the last three meetings</p>
              <ul className="rc-risk">
                {stats.atRisk.slice(0, 3).map((m) => (
                  <li key={m.id}>
                    <button type="button" onClick={() => go('members', { select: m.id })}>
                      <Avatar name={m.name} size={26} />
                      <span>{m.name}</span>
                      <Trail trail={memberTrail(s, m, 6)} />
                    </button>
                  </li>
                ))}
              </ul>
              {stats.atRisk.length > 3 && (
                <button type="button" className="link" onClick={() => go('members', { filter: 'risk' })}>
                  {stats.atRisk.length - 3} more <Icon name="arrowRight" size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="dash-side">
        {handoff ? (
          <HandoffMini s={s} h={handoff} me={me} />
        ) : (
          <section className="panel me-card" aria-label="Your attendance">
            <div className="panel-head">
              <h2 className="t-section">Your attendance</h2>
            </div>
            <div className="panel-body">
              <div className="rc-total">
                <span className="t-figure">{myRate == null ? '—' : `${pct(myRate, 1)}%`}</span>
                <span className="t-small">of meetings since you joined</span>
              </div>
              <Trail trail={myTrail} className="me-trail" />
              <p className="t-small">You’re a {roleLabel(me).toLowerCase()} of {club.short}.</p>
            </div>
          </section>
        )}
        {pinned && (
          <button type="button" className="panel pin-card" onClick={() => go('announcements', { select: pinned.id })}>
            <span className="pin-head">
              <Icon name={pinned.pinned ? 'pin' : 'announce'} size={15} />
              {pinned.pinned ? 'Pinned' : 'Latest'} · {ago(pinned.at, now)}
            </span>
            <span className="pin-title">{pinned.title}</span>
            <span className="pin-body">{pinned.body}</span>
          </button>
        )}
      </div>
    </div>
  );
}

function HandoffMini({ s, h, me }) {
  const done = h.items.filter((i) => i.done).length;
  const total = h.items.length || 1;
  const from = memberById(s, h.fromId);
  const to = memberById(s, h.toId);
  return (
    <a href="#handoff" className="panel ho-mini">
      <span className="ho-mini-head">
        <span className="t-section">{h.role} handoff</span>
        <span className="t-small">{h.term}</span>
      </span>
      <span className="ho-mini-baton">
        <Avatar name={from?.name} size={28} />
        <span className="ho-mini-track">
          <i style={{ width: `${(done / total) * 100}%` }} />
        </span>
        <Avatar name={to?.name} size={28} />
      </span>
      <span className="ho-mini-foot">
        <span>
          <b className="num">{done}</b> of {h.items.length} passed on
        </span>
        <span className="link">
          Open <Icon name="arrowRight" size={14} />
        </span>
      </span>
      {h.fromId === me.id && <span className="t-small">You’re handing this role to {to?.name.split(' ')[0]}.</span>}
      {h.toId === me.id && <span className="t-small">{from?.name.split(' ')[0]} is handing this role to you.</span>}
    </a>
  );
}
