import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useStore, actions, currentContext, can, openSession, clubMembers, clubSessions, memberById } from '../lib/store.js';
import { memberTrail, memberRate, pulseSeries } from '../lib/stats.js';
import { Avatar, Trail, Pulse, Logo, Crest } from '../ui/Signature.jsx';
import { Crowd, Buddy } from '../ui/People.jsx';
import { clubTheme } from '../lib/themes.js';
import { Icon } from '../ui/Icon.jsx';
import { Button, IconButton, Empty, Count, useToast, Pill } from '../ui/kit.jsx';
import { PageHead } from '../shell/Shell.jsx';
import { go, takeIntent } from '../lib/router.js';
import { checkinCode, fTime, fMD, fDay, ago, pct, cx, toCSV, copyText, relDay, sameDay } from '../lib/util.js';

function useNow(ms = 1000) {
  const [n, setN] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setN(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return n;
}

function QR({ text, size = 240 }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toString(text, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#121412', light: '#00000000' } })
      .then((x) => live && setSvg(x))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [text]);
  return <div className="qr" style={{ width: size, height: size }} role="img" aria-label="Check-in QR code" dangerouslySetInnerHTML={{ __html: svg }} />;
}

function CodeRing({ now }) {
  const left = 30 - Math.floor((now / 1000) % 30);
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="ring" title={`New code in ${left}s`}>
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r={r} className="ring-bg" />
        <circle cx="18" cy="18" r={r} className="ring-fg" strokeDasharray={c} strokeDashoffset={c * (1 - left / 30)} />
      </svg>
      <span className="num">{left}</span>
    </span>
  );
}

const sessionLabel = (s, sess) => s.events.find((e) => e.id === sess.eventId)?.title || 'Meeting';

export default function Attendance() {
  const s = useStore();
  const { club, me } = currentContext(s);
  const officer = can(me, 'run-attendance');
  const live = openSession(s, club.id);
  const intent = useRef(takeIntent('attendance'));
  return (
    <div className="att">
      {officer ? (
        live ? <LiveSession s={s} club={club} sess={live} /> : <StartSession s={s} club={club} me={me} autostart={intent.current?.open === 'start'} />
      ) : (
        <MemberCheckin s={s} club={club} me={me} sess={live} />
      )}
      <History s={s} club={club} me={me} officer={officer} />
    </div>
  );
}

function StartSession({ s, club, autostart }) {
  const toast = useToast();
  const now = new Date();
  const candidates = s.events
    .filter((e) => e.clubId === club.id && new Date(e.end) > now - 3 * 3600000 && new Date(e.start) - now < 7 * 86400000)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 4);
  const [eventId, setEventId] = useState(candidates[0]?.id || '');
  const start = () => {
    actions.openSession(club.id, eventId || null);
    toast('Check-in is open. Put the code on screen.');
  };
  useEffect(() => {
    if (autostart && candidates.length) {
      // land focused on the start button instead of auto-opening, so nothing happens without a click
      document.getElementById('start-checkin')?.focus();
    }
  }, []); // eslint-disable-line
  return (
    <section className="att-start">
      <div className="att-start-copy">
        <p className="hn-kicker">Attendance</p>
        <h1 className="t-display">Open check-in when {clubTheme(club).members} start arriving.</h1>
        <p className="att-start-sub">A QR code and a six-character code go on screen. The code changes every 30 seconds, so it only works for people in the room. You can also check people in by name.</p>
      </div>
      <div className="att-start-pick">
        <p className="t-label att-start-label">Which event is this for?</p>
        <div className="att-events" role="radiogroup" aria-label="Event">
          {candidates.map((e) => (
            <button key={e.id} type="button" role="radio" aria-checked={eventId === e.id} className={cx('att-ev', eventId === e.id && 'is-on')} onClick={() => setEventId(e.id)}>
              <span className="att-ev-dot" />
              <span className="att-ev-text">
                <span className="att-ev-title">{e.title}</span>
                <span className="att-ev-when">
                  {relDay(e.start, now)} · {fTime(e.start)}
                </span>
              </span>
            </button>
          ))}
          <button type="button" role="radio" aria-checked={eventId === ''} className={cx('att-ev', eventId === '' && 'is-on')} onClick={() => setEventId('')}>
            <span className="att-ev-dot" />
            <span className="att-ev-text">
              <span className="att-ev-title">Unscheduled {clubTheme(club).meeting.toLowerCase()}</span>
              <span className="att-ev-when">Not on the calendar</span>
            </span>
          </button>
        </div>
        <Button id="start-checkin" variant="accent" size="lg" icon="play" onClick={start} className="att-start-btn">
          Open check-in
        </Button>
      </div>
    </section>
  );
}

function LiveSession({ s, club, sess }) {
  const toast = useToast();
  const now = useNow(1000);
  const [q, setQ] = useState('');
  const inputRef = useRef(null);
  const code = checkinCode(sess.id, now);
  const members = clubMembers(s, club.id);
  const ev = s.events.find((e) => e.id === sess.eventId);
  const inIds = new Set(sess.checkins.map((c) => c.memberId));
  const expected = ev?.rsvps.length || 0;
  const term = q.trim().toLowerCase();
  const waiting = useMemo(
    () =>
      members
        .filter((m) => !inIds.has(m.id) && m.status === 'active')
        .map((m) => ({ m, rate: memberRate(s, m) ?? 0, rsvp: ev?.rsvps.includes(m.id) }))
        .filter(({ m }) => !term || m.name.toLowerCase().includes(term))
        .sort((a, b) => b.rsvp - a.rsvp || b.rate - a.rate),
    [members, sess.checkins.length, term], // eslint-disable-line
  );
  const arrivals = sess.checkins.slice().reverse();
  const elapsed = Math.max(0, Math.floor((now - new Date(sess.openedAt)) / 1000));
  const hh = String(Math.floor(elapsed / 3600)).padStart(2, '0');
  const mm = String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0');
  const ss = String(elapsed % 60).padStart(2, '0');

  const checkIn = (m) => {
    const r = actions.checkIn(sess.id, m.id, 'manual');
    if (r === 'ok') {
      toast(`${m.name} checked in`, { action: { label: 'Undo', onClick: () => actions.undoCheckIn(sess.id, m.id) } });
      setQ('');
      inputRef.current?.focus();
    }
  };
  const close = () => {
    actions.closeSession(sess.id);
    toast(`Check-in closed · ${sess.checkins.length} attended`, { action: { label: 'Reopen', onClick: () => actions.reopenSession(sess.id) } });
  };

  return (
    <section className="live">
      <div className="stage">
        <div className="stage-top">
          <span className="hn-kicker">
            <span className="live-dot" /> Live · {ev?.title || 'Meeting'}
          </span>
          <span className="stage-clock num">
            {hh}:{mm}:{ss}
          </span>
        </div>
        <div className="stage-qr">
          <QR text={`ClubOS check-in | ${club.name} | ${code}`} size={232} />
        </div>
        <div className="stage-code">
          <span className="stage-code-text" aria-live="polite" aria-label={`Code ${code.split('').join(' ')}`}>
            {code.split('').map((ch, i) => (
              <span key={`${code}-${i}`} style={{ '--i': i }}>
                {ch}
              </span>
            ))}
          </span>
          <CodeRing now={now} />
        </div>
        <p className="stage-help">Scan, or open ClubOS → Check-in and type the code.</p>
        <div className="stage-actions">
          <Button variant="onforest" icon="expand" onClick={() => go('kiosk')}>
            Kiosk mode
          </Button>
          <Button variant="onforest" icon="stop" onClick={close}>
            Close check-in
          </Button>
        </div>
      </div>

      <div className="live-side">
        <div className="live-count">
          <div>
            <span className="live-big">
              <Count value={sess.checkins.length} />
            </span>
            <span className="live-of">
              of {members.length} checked in{expected ? ` · ${expected} RSVP’d` : ''}
            </span>
          </div>
          <div className="room" aria-label="Who's here">
            {sess.checkins.length ? (
              <Crowd names={arrivals.slice(0, 22).reverse().map((c) => memberById(s, c.memberId)?.name).filter(Boolean)} max={22} height={54} label="Checked in" />
            ) : (
              <p className="room-empty">The room is empty. People appear here as they check in.</p>
            )}
          </div>
          <div className="live-meter" aria-hidden="true">
            <i style={{ width: `${pct(sess.checkins.length, members.length)}%` }} />
            {expected > 0 && <b style={{ left: `${pct(expected, members.length)}%` }} title="RSVPs" />}
          </div>
        </div>

        <div className="live-cols">
          <div className="live-panel">
            <div className="live-panel-head">
              <h2 className="t-section">Arrivals</h2>
              <span className="t-small">{arrivals.length ? `latest ${ago(arrivals[0].at, now)}` : 'none yet'}</span>
            </div>
            <ol className="arrivals">
              {arrivals.length === 0 && <Empty compact title="Waiting for the first arrival">Code check-ins and names you add show up here.</Empty>}
              {arrivals.map((c, i) => {
                const m = memberById(s, c.memberId);
                return (
                  <li key={c.memberId} className={cx('arrival', i === 0 && 'is-new')}>
                    <Avatar name={m?.name} size={32} />
                    <span className="arrival-name">
                      <span>{m?.name || 'Removed member'}</span>
                      <span className="t-small">
                        {fTime(c.at)} · {c.method === 'code' ? 'code' : c.method === 'kiosk' ? 'kiosk' : 'by officer'}
                      </span>
                    </span>
                    <IconButton icon="undo" size={16} label={`Undo check-in for ${m?.name}`} onClick={() => actions.undoCheckIn(sess.id, c.memberId)} />
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="live-panel">
            <div className="live-panel-head">
              <h2 className="t-section">Still to arrive</h2>
              <span className="t-small num">{waiting.length}</span>
            </div>
            <div className="search live-search">
              <Icon name="search" size={17} />
              <input
                ref={inputRef}
                className="input"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && waiting[0] && checkIn(waiting[0].m)}
                placeholder="Type a name, press Enter"
                aria-label="Find a member to check in"
              />
            </div>
            <ul className="waiting">
              {waiting.length === 0 && <p className="t-small waiting-empty">{term ? 'No one by that name is still to arrive.' : 'Everyone on the roster is here.'}</p>}
              {waiting.slice(0, 60).map(({ m, rsvp }, i) => (
                <li key={m.id}>
                  <button type="button" className={cx('wrow', term && i === 0 && 'is-first')} onClick={() => checkIn(m)}>
                    <Avatar name={m.name} size={28} />
                    <span className="wrow-name">{m.name}</span>
                    {rsvp && <span className="wrow-rsvp">RSVP</span>}
                    <span className="wrow-go">
                      <Icon name="check" size={15} stroke={2.2} /> Check in
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function MemberCheckin({ s, club, me, sess }) {
  const now = useNow(1000);
  const [val, setVal] = useState('');
  const [err, setErr] = useState('');
  const [shake, setShake] = useState(0);
  const mine = sess?.checkins.find((c) => c.memberId === me.id);
  const submit = (e) => {
    e.preventDefault();
    const v = val.trim().toUpperCase();
    if (v.length !== 6) return setErr('The code has six characters.');
    const ok = v === checkinCode(sess.id, now) || v === checkinCode(sess.id, now, -1);
    if (!ok) {
      setErr('That code doesn’t match. Codes change every 30 seconds, so check the screen again.');
      setShake((x) => x + 1);
      return;
    }
    actions.checkIn(sess.id, me.id, 'code');
    setErr('');
  };
  const trail = memberTrail(s, me, 16);
  const rate = memberRate(s, me);
  return (
    <section className="mcheck">
      <div className={cx('mcheck-card', mine && 'is-done')}>
        {!sess ? (
          <>
            <div className="mcheck-icon">
              <Icon name="clock" size={26} />
            </div>
            <h1 className="t-display">No check-in is open right now.</h1>
            <p className="att-start-sub">When an officer opens check-in at the meeting, a code appears on screen. Come back here and type it in.</p>
          </>
        ) : mine ? (
          <>
            <div className="mcheck-me-buddy">
              <Buddy name={me.name} height={96} waving />
            </div>
            <h1 className="t-display">You’re checked in.</h1>
            <p className="att-start-sub">
              Recorded at {fTime(mine.at)} for {sessionLabel(s, sess)}. Enjoy the meeting.
            </p>
          </>
        ) : (
          <>
            <p className="hn-kicker">
              <span className="live-dot" /> Check-in is open · {sessionLabel(s, sess)}
            </p>
            <h1 className="t-display">Type the code on screen.</h1>
            <form className="code-form" onSubmit={submit}>
              <div className={cx('code-input', shake && 'is-shake')} key={shake}>
                <input
                  value={val}
                  onChange={(e) => {
                    setVal(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    setErr('');
                  }}
                  inputMode="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck="false"
                  maxLength={6}
                  aria-label="Check-in code"
                  aria-invalid={!!err}
                  autoFocus
                />
                <div className="code-boxes" aria-hidden="true">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <span key={i} className={cx(i < val.length && 'is-filled', i === val.length && 'is-cursor')}>
                      {val[i] || ''}
                    </span>
                  ))}
                </div>
              </div>
              <Button variant="accent" size="lg" type="submit" disabled={val.length < 6}>
                Check in
              </Button>
            </form>
            {err && (
              <p className="field-error" role="alert">
                {err}
              </p>
            )}
          </>
        )}
      </div>
      <aside className="mcheck-me">
        <p className="t-label">Your attendance in {club.short}</p>
        <span className="t-figure">{rate == null ? '—' : `${pct(rate, 1)}%`}</span>
        <Trail trail={trail} className="profile-trail" />
        <p className="t-small">One mark per meeting since you joined. Filled means you were there.</p>
      </aside>
    </section>
  );
}

function History({ s, club, me, officer }) {
  const toast = useToast();
  const [open, setOpen] = useState(null);
  const sessions = clubSessions(s, club.id).filter((x) => x.closedAt).reverse();
  const series = pulseSeries(s, club.id).filter((x) => !x.live);
  const byId = Object.fromEntries(series.map((x) => [x.id, x]));
  const max = Math.max(1, ...series.map((x) => x.count));

  const copyCsv = async (sess) => {
    const rows = [['Name', 'Email', 'Checked in', 'Method']];
    sess.checkins.forEach((c) => {
      const m = memberById(s, c.memberId);
      rows.push([m?.name || 'Removed member', m?.email || '', `${fMD(c.at)} ${fTime(c.at)}`, c.method]);
    });
    const ok = await copyText(toCSV(rows));
    toast(ok ? `Copied ${sess.checkins.length} rows as CSV` : 'Couldn’t reach the clipboard', ok ? {} : { tone: 'danger' });
  };

  return (
    <section className="hist">
      <div className="hist-head">
        <div>
          <h2 className="t-section">Past sessions</h2>
          <p className="t-small">{sessions.length} meetings recorded this term</p>
        </div>
        {series.length > 0 && <Pulse series={series} height={44} compact interactive={false} className="hist-pulse" />}
      </div>
      {sessions.length === 0 ? (
        <Empty title="No sessions yet">Each meeting you take attendance for is listed here with its turnout.</Empty>
      ) : (
        <ol className="hist-list">
          {sessions.map((x) => {
            const p = byId[x.id];
            const mePresent = x.checkins.some((c) => c.memberId === me.id);
            const isOpen = open === x.id;
            return (
              <li key={x.id} className={cx('hist-item', isOpen && 'is-open')}>
                <button type="button" className="hist-row" onClick={() => setOpen(isOpen ? null : x.id)} aria-expanded={isOpen}>
                  <span className="hist-date">
                    <span className="num">{new Date(x.openedAt).getDate()}</span>
                    <span>
                      {fDay(x.openedAt)} · {fMD(x.openedAt).split(' ')[0]}
                    </span>
                  </span>
                  <span className="hist-title">{sessionLabel(s, x)}</span>
                  <span className="hist-bar" aria-hidden="true">
                    <i style={{ width: `${(x.checkins.length / max) * 100}%` }} />
                  </span>
                  <span className="hist-n num">{x.checkins.length}</span>
                  <span className="hist-pct num">{p ? `${pct(p.count, p.eligible)}%` : ''}</span>
                  {!officer && <span className={cx('hist-me', mePresent && 'on')}>{mePresent ? 'Present' : 'Absent'}</span>}
                  <Icon name="chevDown" size={16} className="hist-chev" />
                </button>
                {isOpen && (
                  <div className="hist-detail">
                    <div className="hist-people">
                      {x.checkins.map((c) => {
                        const m = memberById(s, c.memberId);
                        return (
                          <span key={c.memberId} className="hist-person" title={`${fTime(c.at)}`}>
                            <Avatar name={m?.name || '?'} size={22} />
                            {m?.name || 'Removed member'}
                          </span>
                        );
                      })}
                      {x.checkins.length === 0 && <span className="t-small">No one checked in.</span>}
                    </div>
                    {officer && (
                      <div className="hist-actions">
                        <Button size="sm" icon="copy" onClick={() => copyCsv(x)}>
                          Copy as CSV
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/* ---------- Kiosk: a member-facing screen for the door ---------- */
export function Kiosk() {
  const s = useStore();
  const ctx = currentContext(s);
  const now = useNow(1000);
  const [q, setQ] = useState('');
  const [welcome, setWelcome] = useState(null);
  const [welcomeName, setWelcomeName] = useState('');
  const sess = ctx && openSession(s, ctx.club.id);
  const officer = ctx && can(ctx.me, 'run-attendance');
  useEffect(() => {
    if (!welcome) return;
    const t = setTimeout(() => setWelcome(null), 2600);
    return () => clearTimeout(t);
  }, [welcome]);
  if (!ctx || !officer || !sess) {
    return (
      <div className="kiosk kiosk-off">
        <Logo size={40} />
        <h1 className="t-display">{!officer ? 'Kiosk mode is for officers.' : 'Check-in isn’t open.'}</h1>
        <Button variant="accent" onClick={() => go('attendance')}>
          Back to attendance
        </Button>
      </div>
    );
  }
  const { club } = ctx;
  const code = checkinCode(sess.id, now);
  const inIds = new Set(sess.checkins.map((c) => c.memberId));
  const term = q.trim().toLowerCase();
  const matches = term.length >= 2 ? clubMembers(s, club.id).filter((m) => !inIds.has(m.id) && m.name.toLowerCase().includes(term)).slice(0, 5) : [];
  const already = term.length >= 2 ? clubMembers(s, club.id).filter((m) => inIds.has(m.id) && m.name.toLowerCase().includes(term)).slice(0, 2) : [];
  const pickMember = (m) => {
    actions.checkIn(sess.id, m.id, 'kiosk');
    setWelcome(m.name.split(' ')[0]);
    setWelcomeName(m.name);
    setQ('');
  };
  return (
    <div className="kiosk">
      <header className="kiosk-top">
        <span className="kiosk-club">
          <Crest club={club} size={36} /> {club.name}
        </span>
        <span className="kiosk-count">
          <Count value={sess.checkins.length} /> here
        </span>
        <Button variant="onforest" size="sm" icon="x" onClick={() => go('attendance')}>
          Exit kiosk
        </Button>
      </header>
      <div className="kiosk-body">
        <div className="kiosk-qr">
          <QR text={`ClubOS check-in | ${club.name} | ${code}`} size={300} />
          <div className="stage-code kiosk-code">
            <span className="stage-code-text">
              {code.split('').map((ch, i) => (
                <span key={`${code}-${i}`} style={{ '--i': i }}>
                  {ch}
                </span>
              ))}
            </span>
            <CodeRing now={now} />
          </div>
        </div>
        <div className="kiosk-self">
          {welcome ? (
            <div className="kiosk-welcome" role="status">
              <Buddy name={welcomeName} height={150} waving />
              <p className="t-hero">Welcome, {welcome}.</p>
            </div>
          ) : (
            <>
              <h1 className="t-display">No phone? Type your name.</h1>
              <input className="kiosk-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing your name" aria-label="Your name" autoFocus onKeyDown={(e) => e.key === 'Enter' && matches.length === 1 && pickMember(matches[0])} />
              <div className="kiosk-matches">
                {matches.map((m) => (
                  <button key={m.id} type="button" className="kiosk-match" onClick={() => pickMember(m)}>
                    <Avatar name={m.name} size={36} />
                    <span>{m.name}</span>
                    <Icon name="arrowRight" size={20} />
                  </button>
                ))}
                {already.map((m) => (
                  <div key={m.id} className="kiosk-match is-in">
                    <Avatar name={m.name} size={36} />
                    <span>{m.name}</span>
                    <Pill tone="lime">Already here</Pill>
                  </div>
                ))}
                {term.length >= 2 && matches.length === 0 && already.length === 0 && <p className="kiosk-none">No one on the roster by that name. Ask an officer to add you.</p>}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
