import { useMemo, useState } from 'react';
import { useStore, currentContext, can, clubMembers, clubSessions } from '../lib/store.js';
import { clubStats, memberRate, memberTrail } from '../lib/stats.js';
import { Avatar, Trail } from '../ui/Signature.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Segmented, Empty, useToast } from '../ui/kit.jsx';
import { PageHead, NoAccess } from '../shell/Shell.jsx';
import { TYPES } from './Events.jsx';
import { fMD, fDay, pct, cx, toCSV, copyText, DAY } from '../lib/util.js';

export default function Reports() {
  const s = useStore();
  const toast = useToast();
  const { club, me } = currentContext(s);
  const [range, setRange] = useState('term');
  const [hover, setHover] = useState(null);

  const data = useMemo(() => {
    const st = clubStats(s, club.id);
    const series = st.series.filter((x) => !x.live);
    const shown = range === 'term' ? series : series.slice(-8);
    const members = clubMembers(s, club.id);
    const rates = members.map((m) => ({ m, r: memberRate(s, m) })).filter((x) => x.r != null);
    const buckets = [
      { label: 'Rarely · under 25%', n: rates.filter((x) => x.r < 0.25).length },
      { label: 'Sometimes · 25–50%', n: rates.filter((x) => x.r >= 0.25 && x.r < 0.5).length },
      { label: 'Often · 50–75%', n: rates.filter((x) => x.r >= 0.5 && x.r < 0.75).length },
      { label: 'Regulars · 75%+', n: rates.filter((x) => x.r >= 0.75).length },
    ];
    const sess = clubSessions(s, club.id).filter((x) => x.closedAt);
    const half = Math.floor(sess.length / 2);
    const firstHalf = new Set(sess.slice(0, half).flatMap((x) => x.checkins.map((c) => c.memberId)));
    const secondHalf = new Set(sess.slice(half).flatMap((x) => x.checkins.map((c) => c.memberId)));
    const retained = [...firstHalf].filter((id) => secondHalf.has(id)).length;
    const unique = new Set(sess.flatMap((x) => x.checkins.map((c) => c.memberId))).size;
    const allCheckins = sess.flatMap((x) => x.checkins);
    const byCode = allCheckins.filter((c) => c.method !== 'manual').length;
    const newM = members.filter((m) => Date.now() - new Date(m.joined) < 60 * DAY);
    const newStuck = newM.filter((m) => sess.filter((x) => x.checkins.some((c) => c.memberId === m.id)).length >= 2).length;
    const past = s.events.filter((e) => e.clubId === club.id && new Date(e.end) < Date.now());
    const types = Object.keys(TYPES)
      .map((k) => {
        const evs = past.filter((e) => e.type === k);
        const att = evs.map((e) => sess.find((x) => x.eventId === e.id)?.checkins.length).filter((x) => x != null);
        return { k, held: evs.length, avg: att.length ? Math.round(att.reduce((a, b) => a + b, 0) / att.length) : null };
      })
      .filter((x) => x.held);
    const top = rates
      .filter((x) => x.m.status === 'active')
      .sort((a, b) => b.r - a.r)
      .slice(0, 8);
    return { st, series, shown, buckets, retained, firstHalf: firstHalf.size, unique, byCode, total: allCheckins.length, newM, newStuck, types, top, members, sess };
  }, [s, club.id, range]);

  if (!can(me, 'view-reports')) {
    return (
      <div>
        <PageHead title="Reports" sub="Term-level attendance and engagement for your club." />
        <NoAccess what="Reporting" />
      </div>
    );
  }
  const { st, shown } = data;
  if (data.series.length < 2) {
    return (
      <div>
        <PageHead title="Reports" />
        <Empty title="Not enough meetings yet">Reports fill in after two meetings with attendance. Open check-in at your next meeting to get started.</Empty>
      </div>
    );
  }
  const shownAvg = shown.reduce((a, b) => a + b.rate, 0) / shown.length;
  const change = Math.round((st.secondHalf - st.firstHalf) * 100);
  const headline =
    change > 1
      ? `Turnout is up ${change} points since the start of term.`
      : change < -1
        ? `Turnout has slipped ${-change} points since the start of term.`
        : 'Turnout has held steady all term.';
  const maxBucket = Math.max(1, ...data.buckets.map((b) => b.n));

  const copyAll = async () => {
    const sess = data.sess;
    const rows = [['Name', 'Email', 'Role', 'Joined', 'Meetings attended', 'Meetings eligible', 'Attendance %']];
    data.members.forEach((m) => {
      const t = memberTrail(s, m, 999);
      const el = t.filter((x) => x.eligible).length;
      const at = t.filter((x) => x.present).length;
      rows.push([m.name, m.email, m.title || m.role, m.joined.slice(0, 10), at, el, el ? pct(at, el) : '']);
    });
    const ok = await copyText(toCSV(rows));
    toast(ok ? `Copied ${data.members.length} members across ${sess.length} meetings` : 'Couldn’t reach the clipboard', ok ? {} : { tone: 'danger' });
  };

  return (
    <div className="report">
      <PageHead eyebrow={`${club.name} · term report`} title={headline}>
        <Segmented
          value={range}
          onChange={setRange}
          label="Range"
          options={[
            { value: 'term', label: 'Whole term' },
            { value: 'recent', label: 'Last 8' },
          ]}
        />
        <Button icon="copy" onClick={copyAll}>
          Copy member CSV
        </Button>
      </PageHead>

      <section className="rep-lead">
        <div className="rep-chart">
          <div className="rep-chart-head">
            <h2 className="t-section">Turnout by meeting</h2>
            <span className="t-small">Share of members on the roster at the time who checked in</span>
          </div>
          <div className="bars" onMouseLeave={() => setHover(null)}>
            <div className="bars-grid" aria-hidden="true">
              {[100, 75, 50, 25].map((g) => (
                <span key={g} style={{ bottom: `${g}%` }}>
                  {g}%
                </span>
              ))}
            </div>
            <div className="bars-avg" style={{ bottom: `${shownAvg * 100}%` }}>
              <span>avg {pct(shownAvg, 1)}%</span>
            </div>
            <div className="bars-cols">
              {shown.map((x, i) => (
                <button
                  type="button"
                  key={x.id}
                  className={cx('bar', hover === i && 'is-hover', st.best?.id === x.id && 'is-best')}
                  style={{ '--v': x.rate, '--i': i }}
                  onMouseEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  aria-label={`${fMD(x.at)}: ${pct(x.count, x.eligible)}%, ${x.count} people`}
                >
                  <i />
                  <span className="bar-x">{fMD(x.at).replace(' ', ' ')}</span>
                  {hover === i && (
                    <span className="bar-tip">
                      <b className="num">{pct(x.count, x.eligible)}%</b>
                      {x.count} of {x.eligible} · {fDay(x.at)}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
        <dl className="rep-figs">
          <div>
            <dt>Average turnout</dt>
            <dd className="t-figure">{pct(shownAvg, 1)}%</dd>
            <p>{range === 'term' ? `${shown.length} meetings this term` : 'Last eight meetings'}</p>
          </div>
          <div>
            <dt>Best meeting</dt>
            <dd className="t-figure">{st.best ? `${pct(st.best.rate, 1)}%` : '—'}</dd>
            <p>{st.best ? `${fMD(st.best.at)} · ${st.best.count} people` : ''}</p>
          </div>
          <div>
            <dt>Came back</dt>
            <dd className="t-figure">{pct(data.retained, data.firstHalf || 1)}%</dd>
            <p>
              of the {data.firstHalf} who came early in term returned later
            </p>
          </div>
          <div>
            <dt>Different people</dt>
            <dd className="t-figure">{data.unique}</dd>
            <p>attended at least once, of {data.members.length} on the roster</p>
          </div>
        </dl>
      </section>

      <div className="rep-grid">
        <section className="rep-sec">
          <h2 className="t-section">How often members come</h2>
          <p className="t-small">Each member’s attendance since they joined</p>
          <ul className="hbars">
            {data.buckets.map((b, i) => (
              <li key={b.label}>
                <span className="hbar-l">{b.label}</span>
                <span className="hbar-t">
                  <i style={{ width: `${(b.n / maxBucket) * 100}%` }} className={i === 3 ? 'is-hi' : ''} />
                </span>
                <span className="hbar-n num">{b.n}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rep-sec">
          <h2 className="t-section">New members</h2>
          <p className="t-small">Joined in the last 60 days</p>
          <div className="rep-split">
            <div>
              <span className="t-figure">{data.newM.length}</span>
              <span className="t-small">joined</span>
            </div>
            <div>
              <span className="t-figure">{data.newStuck}</span>
              <span className="t-small">came to two or more meetings</span>
            </div>
          </div>
          <div className="rep-method">
            <p className="t-label">How people checked in</p>
            <div className="method-bar">
              <i style={{ flex: data.byCode }} />
              <b style={{ flex: data.total - data.byCode }} />
            </div>
            <p className="t-small">
              {pct(data.byCode, data.total)}% used the code or kiosk · {pct(data.total - data.byCode, data.total)}% checked in by an officer
            </p>
          </div>
        </section>

        <section className="rep-sec">
          <h2 className="t-section">By event type</h2>
          <p className="t-small">Past events this term</p>
          <table className="rep-table">
            <thead>
              <tr>
                <th>Type</th>
                <th className="r">Held</th>
                <th className="r">Avg. attendance</th>
              </tr>
            </thead>
            <tbody>
              {data.types.map((t) => (
                <tr key={t.k}>
                  <td>
                    <i className={`sw sw-${t.k}`} /> {TYPES[t.k].label}
                  </td>
                  <td className="r num">{t.held}</td>
                  <td className="r num">{t.avg ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rep-sec rep-top">
          <h2 className="t-section">Most consistent</h2>
          <p className="t-small">Highest attendance among active members</p>
          <ol className="top-list">
            {data.top.map(({ m, r }, i) => (
              <li key={m.id}>
                <span className="top-rank num">{i + 1}</span>
                <Avatar name={m.name} size={28} />
                <span className="top-name">{m.name}</span>
                <Trail trail={memberTrail(s, m, 8)} />
                <span className="num top-r">{pct(r, 1)}%</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
