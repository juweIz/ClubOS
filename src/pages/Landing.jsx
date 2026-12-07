import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { useStore, actions, currentUser } from '../lib/store.js';
import { Logo, Pulse, Avatar, AvatarStack, Crest } from '../ui/Signature.jsx';
import { Crowd, Bust, FIGURES } from '../ui/People.jsx';
import { themeById, motifVars } from '../lib/themes.js';
import { Emblem } from '../ui/Emblems.jsx';

const SHOWCASE = ['chess', 'robotics', 'music', 'theater', 'sports', 'coding', 'arts', 'space'];

const SCENE = FIGURES;
import { Icon } from '../ui/Icon.jsx';
import { Button } from '../ui/kit.jsx';
import { go } from '../lib/router.js';
import { checkinCode, cx } from '../lib/util.js';

const FALLBACK = [0.48, 0.55, 0.52, 0.6, 0.57, 0.63, 0.58, 0.67, 0.64, 0.7, 0.69, 0.74, 0.72].map((rate, i) => ({ id: `f${i}`, rate, count: Math.round(rate * 46), eligible: 46, at: new Date(Date.now() - (13 - i) * 7 * 864e5).toISOString(), title: 'Meeting' }));

function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && (e.target.classList.add('is-seen'), io.unobserve(e.target))),
      { threshold: 0.18 },
    );
    el.querySelectorAll('.reveal').forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, []);
  return ref;
}

function LiveCode() {
  const [now, setNow] = useState(Date.now());
  const [svg, setSvg] = useState('');
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const code = checkinCode('landing-demo', now);
  useEffect(() => {
    QRCode.toString(`ClubOS check-in | ${code}`, { type: 'svg', margin: 0, color: { dark: '#121412', light: '#00000000' } }).then(setSvg).catch(() => {});
  }, [code]);
  const left = 30 - Math.floor((now / 1000) % 30);
  return (
    <div className="l-code">
      <div className="l-qr" dangerouslySetInnerHTML={{ __html: svg }} role="img" aria-label="Example check-in QR code" />
      <div className="l-code-row">
        <span className="stage-code-text">
          {code.split('').map((c, i) => (
            <span key={`${code}${i}`} style={{ '--i': i }}>
              {c}
            </span>
          ))}
        </span>
        <span className="l-code-left num">{left}s</span>
      </div>
    </div>
  );
}

export default function Landing() {
  const s = useStore();
  const user = currentUser(s);
  const root = useReveal();
  const pulse = FALLBACK;
  const [kind, setKind] = useState(0);
  const [pinned, setPinned] = useState(false);
  useEffect(() => {
    if (pinned) return;
    const t = setInterval(() => setKind((k) => (k + 1) % SHOWCASE.length), 3200);
    return () => clearInterval(t);
  }, [pinned]);
  const showTheme = themeById(SHOWCASE[kind]);
  const start = () => go(user ? 'dashboard' : 'signup');
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  return (
    <div className="landing" ref={root}>
      <header className="l-nav">
        <a href="#home" className="l-logo" aria-label="ClubOS">
          <Logo size={32} word />
        </a>
        <nav className="l-links" aria-label="Sections">
          <button type="button" onClick={() => scrollTo('l-week')}>
            How it works
          </button>
          <button type="button" onClick={() => scrollTo('l-checkin')}>
            Check-in
          </button>
          <button type="button" onClick={() => scrollTo('l-relay')}>
            Handoff
          </button>
        </nav>
        <div className="l-nav-cta">
          {user ? (
            <Button variant="primary" size="sm" iconRight="arrowRight" onClick={() => go('dashboard')}>
              Open ClubOS
            </Button>
          ) : (
            <>
              <a href="#login" className="l-signin">
                Sign in
              </a>
              <Button variant="primary" size="sm" onClick={() => go('signup')}>
                Start a club
              </Button>
            </>
          )}
        </div>
      </header>

      <section className="l-hero">
        <h1 className="l-headline">
          Run the club.
          <br />
          <span>ClubOS keeps everyone together.</span>
        </h1>
        <div className="l-deck">
          <p>
            Tell ClubOS what your club is about and AI designs it: a chess club gets a board, a robotics team gets a blueprint. Then run everything in one place: scheduling, attendance, announcements and the yearly officer handoff. Members check in with a code that changes every 30 seconds. Officers see who’s coming back. Next year’s president starts with everything this year learned.
          </p>
          <div className="l-cta">
            <Button variant="accent" size="lg" iconRight="arrowRight" onClick={start}>
              {user ? 'Open ClubOS' : 'Start your club'}
            </Button>
            {!user && (
              <Button size="lg" onClick={() => go('signup')}>
                Join with an invite code
              </Button>
            )}
          </div>
        </div>

        <div className="l-kinds" role="radiogroup" aria-label="See ClubOS designed for a club type">
          <span className="l-kinds-label">Designed for your club:</span>
          {SHOWCASE.map((id, i) => (
            <button key={id} type="button" role="radio" aria-checked={kind === i} className={cx('l-kind', kind === i && 'is-on')} onClick={() => { setKind(i); setPinned(true); }}>
              {themeById(id).name}
            </button>
          ))}
        </div>
        <div className={cx('l-scene', `theme-${showTheme.id}`)} style={motifVars(showTheme.id)} aria-label={`A ${showTheme.name.toLowerCase()} club, designed by ClubOS`}>
          <div className="l-scene-motif" key={showTheme.id} aria-hidden="true" />
          <div className="l-scene-emblem" key={`e-${showTheme.id}`} aria-hidden="true">
            <Emblem id={showTheme.id} size={150} />
          </div>
          <div className="l-sign" aria-hidden="true">
            <span className="l-sign-board" key={`s-${showTheme.id}`}>
              <small>{showTheme.tagline || 'Thursday · 6:30 pm'}</small>
              {showTheme.meeting}
            </span>
            <span className="l-sign-post" />
          </div>
          <div className="l-scene-crowd">
            <Crowd names={SCENE.slice(0, 7)} max={7} height={122} anonymous />
          </div>
          <div className="l-ground" aria-hidden="true" />
          <div className="l-chip l-chip-a" aria-hidden="true">
            <Bust name={FIGURES[4]} size={30} />
            <span>
              <b>Live</b> check-in
            </span>
          </div>
          <div className="l-chip l-chip-b" aria-hidden="true">
            <b>RSVP</b> in one tap
          </div>
          <div className="l-chip l-chip-c" aria-hidden="true">
            <span className="l-chip-code">K7MXPA</span>
            <span>a new code every 30s</span>
          </div>
        </div>
      </section>

      <section className="l-peek">
        <div className="l-sec-head reveal">
          <h2 className="l-h2">A peek inside.</h2>
          <p>Your next meeting, the week ahead and how turnout is trending, on one friendly home screen.</p>
        </div>
        <div className="l-product reveal" aria-label="The ClubOS dashboard">
          <div className="lp-window">
            <div className="lp-rail">
              <Logo size={26} />
              {['dashboard', 'events', 'attendance', 'members', 'announce', 'handoff'].map((n, i) => (
                <span key={n} className={cx('lp-ri', i === 0 && 'is-on')}>
                  <Icon name={n} size={17} />
                </span>
              ))}
            </div>
            <div className="lp-main">
              <div className="lp-top">
                <Crest club={{ tone: 'lime', glyph: 'bars', name: 'Your club' }} size={26} />
                <b>Your club</b>
                <span>President</span>
              </div>
              <div className="lp-grid">
                <div className="lp-next">
                  <span className="lp-kicker">Next meeting</span>
                  <span className="lp-when">Thursday, 6:30 pm</span>
                  <span className="lp-title">Weekly meeting · your usual room</span>
                  <span className="lp-going">
                    <Crowd names={FIGURES.slice(5, 11)} height={34} anonymous />
                    Who’s going shows up here
                  </span>
                </div>
                <div className="lp-agenda">
                  <b>This week</b>
                  {[
                    ['Tue', 'Workshop', 'Hands-on session'],
                    ['Fri', 'Officer call', 'Officers only'],
                    ['Sat', 'Social night', 'Open to everyone'],
                  ].map(([t, a, l]) => (
                    <span key={a} className="lp-ag">
                      <em className="num">{t}</em>
                      <span>
                        {a}
                        <small>{l}</small>
                      </span>
                    </span>
                  ))}
                </div>
                <div className="lp-pulse">
                  <span className="lp-pulse-head">
                    <b>Club pulse</b>
                    <span>Turnout for every meeting, at a glance</span>
                  </span>
                  <Pulse series={pulse} ahead={4} height={96} interactive={false} />
                </div>
              </div>
            </div>
          </div>
          <div className="lp-phone">
            <span className="lp-phone-kick">
              <i className="live-dot live-dot-sm" /> Check-in is open
            </span>
            <span className="lp-phone-t">Type the code on screen.</span>
            <span className="lp-phone-boxes">
              {'K7MXP'.split('').map((c) => (
                <i key={c}>{c}</i>
              ))}
              <i className="is-cursor" />
            </span>
            <span className="lp-phone-btn">Check in</span>
          </div>
        </div>
      </section>

      <section className="l-week" id="l-week">
        <div className="l-sec-head reveal">
          <h2 className="l-h2">One week of a club, start to finish.</h2>
          <p>Most of running a club is the same loop every week. ClubOS is shaped around it.</p>
        </div>
        <ol className="l-days">
          <li className="reveal" style={{ '--d': 0 }}>
            <span className="l-day">Monday</span>
            <h3>Schedule it</h3>
            <p>Put the meeting on the calendar once. Members see it on their dashboard with the room, the agenda and who else is going.</p>
            <div className="l-frag l-frag-cal">
              <span className="sw sw-meeting" />
              <span>
                <b>General meeting</b>
                <small>Thu · 6:30 – 8:00 pm</small>
              </span>
              <em>RSVP</em>
            </div>
          </li>
          <li className="reveal" style={{ '--d': 1 }}>
            <span className="l-day">Wednesday</span>
            <h3>Tell everyone</h3>
            <p>Post an announcement to the whole club or just officers, pin what matters, and see how many people have actually read it.</p>
            <div className="l-frag l-frag-post">
              <b>Qualifier travel sign-ups are open</b>
              <span className="seen">
                <span className="seen-bar">
                  <i style={{ width: '72%' }} />
                </span>
                <span>Read receipts</span>
              </span>
            </div>
          </li>
          <li className="reveal" style={{ '--d': 2 }}>
            <span className="l-day">Thursday, 6:30 pm</span>
            <h3>Take attendance</h3>
            <p>Open check-in and put the code on screen. Members type it on their phone. No phone? A kiosk lets them tap their name.</p>
            <div className="l-frag l-frag-arr">
              {FIGURES.slice(1, 4).map((n, i) => (
                <span key={n} style={{ '--i': i }}>
                  <Bust name={n} size={22} />
                  Member checked in
                  <em>{i === 0 ? 'now' : `${i} min ago`}</em>
                </span>
              ))}
            </div>
          </li>
          <li className="reveal" style={{ '--d': 3 }}>
            <span className="l-day">Friday</span>
            <h3>See what changed</h3>
            <p>Turnout per meeting, who came back, who has quietly stopped coming. Copy any of it as CSV for your student org office.</p>
            <div className="l-frag l-frag-bars">
              {[0.52, 0.61, 0.58, 0.7, 0.66, 0.79].map((v, i) => (
                <i key={i} style={{ '--v': v }} className={i === 5 ? 'on' : ''} />
              ))}
            </div>
          </li>
        </ol>
      </section>

      <section className="l-checkin" id="l-checkin">
        <div className="l-checkin-in">
          <div className="reveal">
            <LiveCode />
          </div>
          <div className="l-checkin-copy reveal">
            <h2 className="l-h2">A code that only works in the room.</h2>
            <p>The check-in code on the screen changes every 30 seconds, so a screenshot in a group chat won’t mark anyone present. Arrivals appear on the officer’s screen the moment they check in.</p>
            <ul className="l-facts">
              <li>
                <Icon name="clock" size={18} /> New code every 30 seconds
              </li>
              <li>
                <Icon name="members" size={18} /> Officers can check anyone in by name
              </li>
              <li>
                <Icon name="expand" size={18} /> Kiosk mode for a laptop at the door
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="l-pulse">
        <div className="l-sec-head reveal">
          <h2 className="l-h2">Every meeting is a tick.</h2>
          <p>
            The pulse is how ClubOS draws a club: one mark per meeting, as tall as the turnout. Dashed marks are the meetings still ahead this term. Your club’s pulse starts with its first check-in.
          </p>
        </div>
        <div className="l-pulse-big reveal">
          <Pulse series={pulse} ahead={5} height={220} interactive={false} />
        </div>
      </section>

      <section className="l-relay" id="l-relay">
        <div className="l-relay-copy reveal">
          <h2 className="l-h2">Officers graduate. The club shouldn’t start over.</h2>
          <p>Each role is handed on like a baton: what the job involves, the logins and keys to transfer, the people to know, and the work still in motion. Both officers sign off when it’s done.</p>
        </div>
        <div className="l-relay-art reveal" aria-hidden="true">
          {[
            ['President', ['3 years ago', '2 years ago', 'Last year', 'This year'], 'Next year', 0.62],
            ['Treasurer', ['3 years ago', '2 years ago', 'Last year', 'This year'], 'Next year', 0.3],
          ].map(([role, legs, next, p]) => (
            <div className="l-lane" key={role}>
              <span className="l-lane-role">{role}</span>
              {legs.map((n, i) => (
                <span key={n + i} className={cx('leg', i === legs.length - 1 && 'leg-now')}>
                  <span className="leg-name">{n}</span>
                  {i === legs.length - 1 && (
                    <span className="leg-baton" style={{ '--p': p }}>
                      <i />
                    </span>
                  )}
                </span>
              ))}
              <span className="leg leg-next has-next">
                <span className="leg-name">{next}</span>
              </span>
            </div>
          ))}
          <div className="l-checklist">
            {[
              ['Student org portal admin', true],
              ['Lab key card access', true],
              ['Sponsor contacts', false],
              ['Spring parts order', false],
            ].map(([t, d]) => (
              <span key={t} className={cx('l-check', d && 'on')}>
                <i>{d && <Icon name="check" size={12} stroke={3} />}</i>
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="l-close">
        <h2 className="l-h2">Start with a clean slate.</h2>
        <p>Create your club, share its invite code, and schedule your first meeting. It takes about two minutes, and everything starts empty, ready for your people.</p>
        <div className="l-cta">
          <Button variant="accent" size="lg" iconRight="arrowRight" onClick={start}>
            {user ? 'Open ClubOS' : 'Start your club'}
          </Button>
          {!user && (
            <Button variant="onforest" size="lg" onClick={() => go('login')}>
              I already have an account
            </Button>
          )}
        </div>
      </section>

      <footer className="l-foot">
        <Logo size={26} word />
        <span>Built for student organizations.</span>
        <span className="l-foot-links">
          <a href="#login">Sign in</a>
          <a href="#signup">Create account</a>
        </span>
      </footer>
    </div>
  );
}
