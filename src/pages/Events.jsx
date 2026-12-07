import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, actions, currentContext, can, memberById, openSession } from '../lib/store.js';
import { Avatar, AvatarStack } from '../ui/Signature.jsx';
import { Crowd } from '../ui/People.jsx';
import { clubTheme } from '../lib/themes.js';
import { Icon } from '../ui/Icon.jsx';
import { Button, IconButton, Field, Modal, Drawer, Segmented, Empty, useToast, Pill } from '../ui/kit.jsx';
import { PageHead } from '../shell/Shell.jsx';
import { go, takeIntent } from '../lib/router.js';
import { addDays, startOfWeek, startOfDay, sameDay, fTime, fMD, fDay, fDayLong, fMonth, fMDY, toDateInput, toTimeInput, fromLocal, toLocalISO, cx, relDay, pct } from '../lib/util.js';

export const TYPES = {
  meeting: { label: 'Meeting' },
  workshop: { label: 'Workshop' },
  competition: { label: 'Competition' },
  social: { label: 'Social' },
  officers: { label: 'Officers only' },
};
const H0 = 8;
const H1 = 23;
const ROW = 46;

export default function Events() {
  const s = useStore();
  const toast = useToast();
  const { club, me } = currentContext(s);
  const manage = can(me, 'manage-events');
  const narrow = typeof window !== 'undefined' && window.innerWidth < 760;
  const [view, setView] = useState(narrow ? 'agenda' : 'week');
  const [anchor, setAnchor] = useState(() => startOfWeek(new Date()));
  const [types, setTypes] = useState(() => new Set(Object.keys(TYPES)));
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const i = takeIntent('events');
    if (i?.select) {
      const ev = s.events.find((e) => e.id === i.select);
      if (ev) {
        setSelected(ev.id);
        setAnchor(startOfWeek(new Date(ev.start)));
      }
    }
    if (i?.open === 'new' && manage) setEditing({});
  }, []); // eslint-disable-line

  const officerish = can(me, 'manage-events');
  const evs = useMemo(
    () => s.events.filter((e) => e.clubId === club.id && types.has(e.type) && (e.type !== 'officers' || officerish)).sort((a, b) => a.start.localeCompare(b.start)),
    [s.events, club.id, types, officerish],
  );
  const sel = selected && s.events.find((e) => e.id === selected);
  const days = Array.from({ length: 7 }, (_, i) => addDays(anchor, i));

  const shift = (n) => setAnchor((a) => addDays(a, n * 7));
  const toggleType = (t) =>
    setTypes((prev) => {
      const n = new Set(prev);
      if (n.has(t) && n.size > 1) n.delete(t);
      else n.add(t);
      return n;
    });

  const weekLabel = `${fMD(days[0])} – ${sameDay(days[0], days[6]) ? '' : days[0].getMonth() === days[6].getMonth() ? days[6].getDate() : fMD(days[6])}`;
  const upcomingCount = evs.filter((e) => new Date(e.start) > Date.now()).length;

  return (
    <div className="events">
      <PageHead title="Events" sub={`${upcomingCount} upcoming for ${club.name}. Meets ${['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'][club.meets.day]} at ${fTime(fromLocal('2000-01-01', club.meets.time))}.`}>
        {manage && (
          <Button variant="primary" icon="plus" onClick={() => setEditing({})}>
            New event
          </Button>
        )}
      </PageHead>

      <div className="cal">
        <aside className="cal-side">
          <MiniMonth anchor={anchor} evs={evs} onPick={(d) => setAnchor(startOfWeek(d))} />
          <div className="fgroup">
            <p className="t-label">Show</p>
            <div className="type-list">
              {Object.entries(TYPES)
                .filter(([k]) => k !== 'officers' || officerish)
                .map(([k, t]) => (
                  <button key={k} type="button" className={cx('type-opt', !types.has(k) && 'is-off')} onClick={() => toggleType(k)} aria-pressed={types.has(k)}>
                    <i className={`sw sw-${k}`} />
                    <span>{t.label}</span>
                    <span className="num fopt-c">{s.events.filter((e) => e.clubId === club.id && e.type === k && new Date(e.start) > Date.now()).length}</span>
                  </button>
                ))}
            </div>
          </div>
        </aside>

        <section className="cal-main">
          <div className="cal-bar">
            <div className="cal-nav">
              <IconButton icon="chevLeft" label="Previous week" variant="outline" onClick={() => shift(-1)} />
              <Button size="sm" onClick={() => setAnchor(startOfWeek(new Date()))}>
                Today
              </Button>
              <IconButton icon="chevRight" label="Next week" variant="outline" onClick={() => shift(1)} />
              <h2 className="cal-title">{view === 'week' ? weekLabel : fMonth(anchor)}</h2>
            </div>
            <Segmented
              value={view}
              onChange={setView}
              label="View"
              options={[
                { value: 'week', label: 'Week', icon: 'week' },
                { value: 'agenda', label: 'Agenda', icon: 'agenda' },
              ]}
            />
          </div>
          {view === 'week' ? (
            <WeekGrid days={days} evs={evs} me={me} selected={selected} onSelect={setSelected} onCreate={manage ? (d) => setEditing({ start: toLocalISO(d), end: toLocalISO(new Date(+d + 3600000)) }) : null} />
          ) : (
            <Agenda evs={evs.filter((e) => new Date(e.end) >= anchor)} me={me} onSelect={setSelected} s={s} />
          )}
        </section>
      </div>

      <Drawer open={!!sel} onClose={() => setSelected(null)} label="Event details">
        {sel && (
          <EventDetail
            s={s}
            ev={sel}
            me={me}
            club={club}
            onClose={() => setSelected(null)}
            onEdit={() => setEditing(sel)}
            onDelete={() => {
              const removed = actions.deleteEvent(sel.id);
              setSelected(null);
              toast(`${removed.title} deleted`, { action: { label: 'Undo', onClick: () => actions.restoreEvent(removed) } });
            }}
          />
        )}
      </Drawer>
      <EventForm
        open={!!editing}
        initial={editing}
        club={club}
        onClose={() => setEditing(null)}
        onSaved={(ev, isNew) => {
          setEditing(null);
          setAnchor(startOfWeek(new Date(ev.start)));
          toast(isNew ? `${ev.title} added to the calendar` : 'Event updated');
        }}
      />
    </div>
  );
}

function MiniMonth({ anchor, evs, onPick }) {
  const [month, setMonth] = useState(() => new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  useEffect(() => {
    const a = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    const b = addDays(anchor, 6);
    if (a.getMonth() !== month.getMonth() && b.getMonth() !== month.getMonth()) setMonth(a);
  }, [anchor]); // eslint-disable-line
  const start = startOfWeek(month);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const today = new Date();
  const weekEnd = addDays(anchor, 7);
  return (
    <div className="mini">
      <div className="mini-head">
        <span className="t-section">{fMonth(month)}</span>
        <span>
          <IconButton icon="chevLeft" size={16} label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} />
          <IconButton icon="chevRight" size={16} label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} />
        </span>
      </div>
      <div className="mini-grid">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="mini-dow">
            {d}
          </span>
        ))}
        {cells.map((d) => {
          const has = evs.some((e) => sameDay(e.start, d));
          const inWeek = d >= anchor && d < weekEnd;
          return (
            <button
              type="button"
              key={d.toISOString()}
              className={cx('mini-day', d.getMonth() !== month.getMonth() && 'is-out', sameDay(d, today) && 'is-today', inWeek && 'is-week')}
              onClick={() => onPick(d)}
              aria-label={fDayLong(d) + ' ' + fMD(d)}
            >
              <span className="num">{d.getDate()}</span>
              {has && <i />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function layoutDay(list) {
  // assign side-by-side columns to overlapping events
  const cols = [];
  const out = list.map((e) => ({ e, s: new Date(e.start), en: new Date(e.end), col: 0, cols: 1 }));
  out.forEach((x) => {
    let c = 0;
    while (cols[c] && cols[c] > x.s) c++;
    cols[c] = x.en;
    x.col = c;
  });
  out.forEach((x) => {
    x.cols = Math.max(1, ...out.filter((y) => y.s < x.en && y.en > x.s).map((y) => y.col + 1));
  });
  return out;
}

function WeekGrid({ days, evs, me, selected, onSelect, onCreate }) {
  const scroller = useRef(null);
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const first = evs.find((e) => days.some((d) => sameDay(d, e.start)));
    const h = first ? new Date(first.start).getHours() : 16;
    scroller.current?.scrollTo({ top: Math.max(0, (Math.min(h, 17) - H0 - 1) * ROW), behavior: 'smooth' });
  }, [days[0].getTime()]); // eslint-disable-line
  const hours = Array.from({ length: H1 - H0 }, (_, i) => H0 + i);
  const top = (d) => ((d.getHours() + d.getMinutes() / 60 - H0) / 1) * ROW;
  return (
    <div className="week">
      <div className="week-head">
        <span />
        {days.map((d) => (
          <div key={d.toISOString()} className={cx('week-day', sameDay(d, now) && 'is-today')}>
            <span>{fDay(d)}</span>
            <b className="num">{d.getDate()}</b>
          </div>
        ))}
      </div>
      <div className="week-body" ref={scroller}>
        <div className="week-grid" style={{ height: hours.length * ROW }}>
          <div className="week-hours">
            {hours.map((h) => (
              <span key={h} style={{ top: (h - H0) * ROW }}>
                {h === 12 ? '12 pm' : h > 12 ? `${h - 12} pm` : `${h} am`}
              </span>
            ))}
          </div>
          {days.map((d) => {
            const list = evs.filter((e) => sameDay(e.start, d));
            const laid = layoutDay(list);
            return (
              <div
                key={d.toISOString()}
                className={cx('week-col', sameDay(d, now) && 'is-today', onCreate && 'can-create')}
                onDoubleClick={(ev) => {
                  if (!onCreate || ev.target !== ev.currentTarget) return;
                  const rect = ev.currentTarget.getBoundingClientRect();
                  const hrs = H0 + Math.floor(((ev.clientY - rect.top) / ROW) * 2) / 2;
                  const dt = new Date(d);
                  dt.setHours(Math.floor(hrs), (hrs % 1) * 60, 0, 0);
                  onCreate(dt);
                }}
                title={onCreate ? 'Double-click to add an event' : undefined}
              >
                {sameDay(d, now) && now.getHours() >= H0 && now.getHours() < H1 && (
                  <div className="now-line" style={{ top: top(now) }}>
                    <i />
                  </div>
                )}
                {laid.map(({ e, s: st, en, col, cols }) => {
                  const t = Math.max(0, top(st));
                  const h = Math.max(26, Math.min(top(en), (H1 - H0) * ROW) - t - 2);
                  const past = en < now;
                  return (
                    <button
                      type="button"
                      key={e.id}
                      className={cx('wev', `wev-${e.type}`, past && 'is-past', selected === e.id && 'is-sel', h < 44 && 'is-short')}
                      style={{ top: t, height: h, left: `calc(${(col / cols) * 100}% + 3px)`, width: `calc(${100 / cols}% - 6px)` }}
                      onClick={() => onSelect(e.id)}
                    >
                      <span className="wev-title">{e.title}</span>
                      <span className="wev-time num">
                        {fTime(st)}
                        {h >= 58 && ` – ${fTime(en)}`}
                      </span>
                      {h >= 78 && <span className="wev-loc">{e.location}</span>}
                      {e.rsvps.includes(me.id) && <i className="wev-going" title="You’re going" />}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Agenda({ evs, me, onSelect, s }) {
  if (!evs.length) return <Empty title="Nothing on the calendar">Events you schedule appear here, grouped by day.</Empty>;
  const groups = [];
  evs.slice(0, 60).forEach((e) => {
    const last = groups[groups.length - 1];
    if (last && sameDay(last.day, e.start)) last.items.push(e);
    else groups.push({ day: startOfDay(e.start), items: [e] });
  });
  const now = new Date();
  return (
    <ol className="agenda">
      {groups.map((g) => (
        <li key={g.day.toISOString()} className={cx('ag-day', sameDay(g.day, now) && 'is-today')}>
          <div className="ag-date">
            <b className="num">{g.day.getDate()}</b>
            <span>
              {relDay(g.day, now)}
              <em>{fMonth(g.day).split(' ')[0]}</em>
            </span>
          </div>
          <ul className="ag-items">
            {g.items.map((e) => {
              const going = e.rsvps.includes(me.id);
              return (
                <li key={e.id}>
                  <button type="button" className={cx('ag-row', new Date(e.end) < now && 'is-past')} onClick={() => onSelect(e.id)}>
                    <span className={`sw sw-${e.type}`} />
                    <span className="ag-time num">
                      {fTime(e.start)}
                      <em>{fTime(e.end)}</em>
                    </span>
                    <span className="ag-what">
                      <span className="ag-title">{e.title}</span>
                      <span className="ag-loc">
                        <Icon name="place" size={13} /> {e.location}
                      </span>
                    </span>
                    <span className="ag-people">
                      {e.rsvps.length > 0 && <AvatarStack names={e.rsvps.map((id) => memberById(s, id)?.name).filter(Boolean)} max={3} size={24} />}
                      <span className="t-small num">{e.rsvps.length ? `${e.rsvps.length}${e.capacity ? `/${e.capacity}` : ''}` : ''}</span>
                    </span>
                    {going ? <Pill tone="soft">Going</Pill> : <span className="ag-spacer" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}

function EventDetail({ s, ev, me, club, onClose, onEdit, onDelete }) {
  const toast = useToast();
  const manage = can(me, 'manage-events');
  const going = ev.rsvps.includes(me.id);
  const full = ev.capacity && ev.rsvps.length >= ev.capacity && !going;
  const st = new Date(ev.start);
  const en = new Date(ev.end);
  const past = en < new Date();
  const startsSoon = !past && st - Date.now() < 3 * 3600000;
  const live = openSession(s, club.id);
  const people = ev.rsvps.map((id) => memberById(s, id)).filter(Boolean);
  return (
    <div className="evd">
      <div className={cx('evd-top', `evd-${ev.type}`)}>
        <div className="evd-topbar">
          <Pill tone="outline" className="evd-type">
            <i className={`sw sw-${ev.type}`} /> {TYPES[ev.type]?.label}
          </Pill>
          <IconButton icon="x" label="Close" onClick={onClose} className="evd-close" />
        </div>
        <h2 className="evd-title">{ev.title}</h2>
        <p className="evd-when">
          {fDayLong(st)}, {fMDY(st)}
          <br />
          <span className="num">
            {fTime(st)} – {fTime(en)}
          </span>
        </p>
      </div>
      <div className="profile-sec">
        <p className="evd-line">
          <Icon name="place" size={17} /> {ev.location}
        </p>
        {ev.desc && <p className="t-body">{ev.desc}</p>}
      </div>
      {!past && (
        <div className="profile-sec">
          <div className="evd-rsvp">
            <Button
              variant={going ? 'default' : 'primary'}
              icon={going ? 'check' : undefined}
              disabled={!!full}
              onClick={() => {
                actions.toggleRsvp(ev.id);
                toast(going ? 'RSVP removed' : 'You’re going');
              }}
            >
              {going ? 'Going · tap to cancel' : full ? 'Event is full' : 'I’m going'}
            </Button>
            {manage && startsSoon && !live && (
              <Button
                variant="accent"
                icon="attendance"
                onClick={() => {
                  actions.openSession(club.id, ev.id);
                  go('attendance');
                }}
              >
                Open check-in
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="profile-sec">
        <div className="evd-cap">
          <p className="t-label">{past ? 'RSVP’d' : 'Going'}</p>
          <span className="num t-small">
            {people.length}
            {ev.capacity ? ` of ${ev.capacity} spots` : ''}
          </span>
        </div>
        {ev.capacity > 0 && (
          <div className="live-meter evd-meter">
            <i style={{ width: `${Math.min(100, pct(people.length, ev.capacity))}%` }} />
          </div>
        )}
        {people.length > 0 && <Crowd names={people.map((m) => m.name)} max={10} height={50} label="Going" className="evd-crowd" />}
        {people.length ? (
          <ul className="evd-people">
            {people.map((m) => (
              <li key={m.id}>
                <Avatar name={m.name} size={26} />
                {m.name}
              </li>
            ))}
          </ul>
        ) : (
          <p className="t-small">No RSVPs yet.</p>
        )}
      </div>
      {manage && (
        <div className="profile-sec">
          <div className="profile-actions">
            <Button size="sm" icon="edit" onClick={onEdit}>
              Edit event
            </Button>
            <Button size="sm" variant="ghost" icon="trash" className="btn-danger-ghost" onClick={onDelete}>
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function EventForm({ open, initial, club, onClose, onSaved }) {
  const blank = () => {
    const d = new Date();
    d.setDate(d.getDate() + ((club.meets.day - d.getDay() + 7) % 7 || 7));
    const [h, m] = club.meets.time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return { title: clubTheme(club).meeting, type: 'meeting', date: toDateInput(d), from: toTimeInput(d), to: toTimeInput(new Date(+d + 90 * 60000)), location: club.meets.room, capacity: '', desc: '' };
  };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  useEffect(() => {
    if (!open) return;
    setErr({});
    if (initial?.id || initial?.start) {
      const st = new Date(initial.start);
      const en = new Date(initial.end || +st + 3600000);
      setF({
        title: initial.title || '',
        type: initial.type || 'meeting',
        date: toDateInput(st),
        from: toTimeInput(st),
        to: toTimeInput(en),
        location: initial.location ?? club.meets.room,
        capacity: initial.capacity ? String(initial.capacity) : '',
        desc: initial.desc || '',
      });
    } else setF(blank());
  }, [open]); // eslint-disable-line
  const isNew = !initial?.id;
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.title.trim()) er.title = 'Give the event a name.';
    if (!f.date) er.date = 'Pick a date.';
    const st = fromLocal(f.date, f.from);
    const en = fromLocal(f.date, f.to);
    if (en <= st) er.to = 'End time must be after the start.';
    if (!f.location.trim()) er.location = 'Where is it?';
    if (f.capacity && !(Number(f.capacity) > 0)) er.capacity = 'Use a positive number, or leave blank.';
    setErr(er);
    if (Object.keys(er).length) return;
    const ev = {
      ...(initial?.id ? initial : {}),
      id: initial?.id,
      clubId: club.id,
      title: f.title.trim(),
      type: f.type,
      start: toLocalISO(st),
      end: toLocalISO(en),
      location: f.location.trim(),
      capacity: Number(f.capacity) || 0,
      desc: f.desc.trim(),
      rsvps: initial?.rsvps || [],
    };
    if (!ev.id) ev.id = `e_${Math.random().toString(36).slice(2, 10)}`;
    actions.saveEvent(ev);
    onSaved(ev, isNew);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={isNew ? 'New event' : 'Edit event'}
      subtitle={isNew ? `Members of ${club.short} see it on their dashboard right away.` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="event-form">
            {isNew ? 'Add to calendar' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id="event-form" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Title" error={err.title} className="span-2">
          {(id) => <input id={id} className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-autofocus />}
        </Field>
        <Field label="Type" className="span-2">
          {() => (
            <div className="type-pick" role="radiogroup" aria-label="Event type">
              {Object.entries(TYPES).map(([k, t]) => (
                <button type="button" key={k} role="radio" aria-checked={f.type === k} className={cx('type-chip', f.type === k && 'is-on')} onClick={() => setF({ ...f, type: k })}>
                  <i className={`sw sw-${k}`} /> {t.label}
                </button>
              ))}
            </div>
          )}
        </Field>
        <Field label="Date" error={err.date}>
          {(id) => <input id={id} type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />}
        </Field>
        <div className="form-pair">
          <Field label="Starts">{(id) => <input id={id} type="time" className="input" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />}</Field>
          <Field label="Ends" error={err.to}>
            {(id) => <input id={id} type="time" className="input" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />}
          </Field>
        </div>
        <Field label="Location" error={err.location}>
          {(id) => <input id={id} className="input" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />}
        </Field>
        <Field label="Capacity" optional error={err.capacity} hint="Leave blank for no limit.">
          {(id) => <input id={id} className="input" inputMode="numeric" value={f.capacity} onChange={(e) => setF({ ...f, capacity: e.target.value.replace(/[^0-9]/g, '') })} />}
        </Field>
        <Field label="Details" optional className="span-2">
          {(id) => <textarea id={id} className="textarea" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Agenda, what to bring, who it’s for" />}
        </Field>
      </form>
    </Modal>
  );
}
