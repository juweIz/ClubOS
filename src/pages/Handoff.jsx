import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore, actions, currentContext, isOfficer, memberById, clubMembers } from '../lib/store.js';
import { Avatar } from '../ui/Signature.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, IconButton, Field, Modal, Empty, useToast, Pill } from '../ui/kit.jsx';
import { PageHead, NoAccess, roleLabel } from '../shell/Shell.jsx';
import { fMD, fMDY, until, cx, pct, toDateInput, fromLocal, toLocalISO, addDays } from '../lib/util.js';

const SECTIONS = [
  { id: 'resp', label: 'Responsibilities', hint: 'What this role does, week to week' },
  { id: 'access', label: 'Accounts and access', hint: 'Logins, keys, ownership to transfer' },
  { id: 'contacts', label: 'Key contacts', hint: 'People to introduce' },
  { id: 'threads', label: 'Open threads', hint: 'Work in progress that carries over' },
];

export default function Handoff() {
  const s = useStore();
  const toast = useToast();
  const { club, me } = currentContext(s);
  const officer = isOfficer(me);
  const all = s.handoffs.filter((h) => h.clubId === club.id && (officer || h.toId === me.id || h.fromId === me.id));
  const [activeId, setActiveId] = useState(() => (all.find((h) => h.fromId === me.id || h.toId === me.id) || all[0])?.id);
  const [starting, setStarting] = useState(false);
  useEffect(() => {
    if (!all.some((h) => h.id === activeId)) setActiveId(all[0]?.id);
  }, [club.id, all.length]); // eslint-disable-line
  const h = all.find((x) => x.id === activeId);
  const terms = s.terms.filter((t) => t.clubId === club.id);

  if (!officer && !all.length) {
    return (
      <div className="handoff">
        <PageHead title="Leadership handoff" sub="Where outgoing officers pass their role, accounts and know-how to whoever is next." />
        <NoAccess what="The handoff workspace" />
      </div>
    );
  }

  return (
    <div className="handoff">
      <PageHead title="Leadership handoff" sub="Every role is passed on like a baton: what it does, the access it needs, who to know, and what’s still in motion.">
        {officer && (
          <Button variant="primary" icon="plus" onClick={() => setStarting(true)}>
            Start a handoff
          </Button>
        )}
      </PageHead>

      <Relay terms={terms} handoffs={all} s={s} activeRole={h?.role} onPick={(role) => { const x = all.find((y) => y.role === role); if (x) setActiveId(x.id); }} />

      {all.length > 1 && (
        <div className="ho-tabs" role="tablist" aria-label="Handoffs">
          {all.map((x) => {
            const done = x.items.filter((i) => i.done).length;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={x.id === activeId} className={cx('ho-tab', x.id === activeId && 'is-on')} onClick={() => setActiveId(x.id)}>
                <span>{x.role}</span>
                <span className="num">{pct(done, x.items.length || 1)}%</span>
              </button>
            );
          })}
        </div>
      )}

      {h ? <Workspace key={h.id} s={s} h={h} me={me} club={club} toast={toast} /> : <Empty title="No handoffs in progress" action={officer && <Button variant="primary" onClick={() => setStarting(true)}>Start a handoff</Button>}>When an officer is stepping down, start a handoff to pass on the role in an organized way.</Empty>}

      <StartModal open={starting} onClose={() => setStarting(false)} club={club} s={s} onCreated={(id) => { setActiveId(id); toast('Handoff started. Add what they need to know.'); }} />
    </div>
  );
}

/** The Relay: each role is a lane, each term a leg, and the baton moves to the next holder. */
function Relay({ terms, handoffs, s, activeRole, onPick }) {
  const roles = [...new Set(terms.map((t) => t.role))];
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollLeft = ref.current.scrollWidth;
  }, [roles.length]);
  if (!roles.length) return null;
  const years = [...new Set(terms.map((t) => t.start.slice(0, 4)))].sort();
  const nextYear = String(Number(years[years.length - 1]) + 1);
  const cols = [...years, nextYear];
  return (
    <section className="relay" aria-label="Leadership relay" ref={ref}>
      <div className="relay-grid" style={{ '--cols': cols.length }}>
        <span />
        {cols.map((y) => (
          <span key={y} className="relay-year num">
            {y}–{String(Number(y) + 1).slice(2)}
          </span>
        ))}
        {roles.map((role) => {
          const h = handoffs.find((x) => x.role === role);
          const progress = h ? h.items.filter((i) => i.done).length / (h.items.length || 1) : 0;
          const next = h && memberById(s, h.toId);
          const lane = terms.filter((t) => t.role === role).sort((a, b) => a.start.localeCompare(b.start));
          return [
            <button type="button" key={`${role}-l`} className={cx('relay-role', activeRole === role && 'is-on')} onClick={() => onPick(role)} disabled={!h}>
              {role}
            </button>,
            ...cols.map((y) => {
              const t = lane.find((x) => x.start.startsWith(y));
              if (t)
                return (
                  <div key={`${role}-${y}`} className={cx('leg', t.current && 'leg-now')}>
                    <span className="leg-name">{t.name}</span>
                    {t.current && h && (
                      <span className="leg-baton" style={{ '--p': progress }} aria-label={`${pct(progress, 1)}% handed off`}>
                        <i />
                      </span>
                    )}
                  </div>
                );
              if (y === nextYear)
                return (
                  <div key={`${role}-${y}`} className={cx('leg leg-next', next && 'has-next')}>
                    <span className="leg-name">{next ? next.name : 'Not chosen'}</span>
                    {next && <span className="leg-sub">incoming</span>}
                  </div>
                );
              return <div key={`${role}-${y}`} className="leg leg-empty" />;
            }),
          ];
        })}
      </div>
    </section>
  );
}

function Workspace({ s, h, me, club, toast }) {
  const from = memberById(s, h.fromId);
  const to = memberById(s, h.toId);
  const canEdit = me.role === 'president' || me.id === h.fromId || me.id === h.toId;
  const done = h.items.filter((i) => i.done).length;
  const total = h.items.length;
  const p = total ? done / total : 0;
  const complete = h.signed.from && h.signed.to;
  return (
    <section className="ws">
      <div className="ws-head">
        <div className="ws-person">
          <Avatar name={from?.name} size={44} />
          <span>
            <span className="t-label">Outgoing</span>
            <b>{from?.name}</b>
          </span>
        </div>
        <div className="ws-baton">
          <div className="ws-baton-track">
            <i style={{ width: `${p * 100}%` }} />
            <span className="ws-baton-head" style={{ left: `${p * 100}%` }} />
          </div>
          <p className="ws-baton-label">
            <b className="num">{pct(done, total || 1)}%</b> of the {h.role.toLowerCase()} role passed on
          </p>
        </div>
        <div className="ws-person ws-person-to">
          <span>
            <span className="t-label">Incoming</span>
            <b>{to?.name || 'Former member'}</b>
          </span>
          <Avatar name={to?.name || '?'} size={44} />
        </div>
      </div>
      <div className="ws-meta">
        <span>
          <Icon name="clock" size={15} /> Due {fMDY(h.due)} · {until(h.due)}
        </span>
        <span>Term starts {h.term}</span>
        {complete && <Pill tone="lime">Handoff complete</Pill>}
      </div>

      <div className="ws-cols">
        <div className="ws-sections">
          {SECTIONS.map((sec) => (
            <Section key={sec.id} sec={sec} h={h} canEdit={canEdit} />
          ))}
        </div>
        <aside className="ws-side">
          <Notes h={h} canEdit={canEdit} />
          <SignOff h={h} me={me} from={from} to={to} done={done} total={total} toast={toast} />
        </aside>
      </div>
    </section>
  );
}

function Section({ sec, h, canEdit }) {
  const items = h.items.filter((i) => i.section === sec.id);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [editId, setEditId] = useState(null);
  const d = items.filter((i) => i.done).length;
  const add = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    actions.addHandoffItem(h.id, { section: sec.id, title: title.trim(), detail: detail.trim() });
    setTitle('');
    setDetail('');
  };
  return (
    <div className="hsec">
      <div className="hsec-head">
        <div>
          <h3 className="t-section">{sec.label}</h3>
          <p className="t-small">{sec.hint}</p>
        </div>
        <span className="hsec-count num">
          {d}/{items.length}
        </span>
      </div>
      <ul className="hitems">
        {items.map((it) =>
          editId === it.id ? (
            <li key={it.id} className="hitem-edit">
              <EditItem it={it} onDone={() => setEditId(null)} hid={h.id} />
            </li>
          ) : (
            <li key={it.id} className={cx('hitem', it.done && 'is-done')}>
              <button type="button" className="hcheck" onClick={() => canEdit && actions.toggleHandoffItem(h.id, it.id)} disabled={!canEdit} aria-pressed={it.done} aria-label={`${it.done ? 'Mark not done' : 'Mark passed on'}: ${it.title}`}>
                <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
                  <rect x="1" y="1" width="18" height="18" rx="6" className="hcheck-box" />
                  <path d="m5.5 10.5 3 3 6-6.5" className="hcheck-mark" />
                </svg>
              </button>
              <div className="hitem-text">
                <span className="hitem-title">{it.title}</span>
                {it.detail && <span className="hitem-detail">{it.detail}</span>}
                {it.done && it.doneAt && <span className="hitem-when">Passed on {fMD(it.doneAt)}</span>}
              </div>
              {canEdit && (
                <span className="hitem-actions">
                  <IconButton icon="edit" size={15} label="Edit item" onClick={() => setEditId(it.id)} />
                  <IconButton icon="trash" size={15} label="Delete item" onClick={() => actions.removeHandoffItem(h.id, it.id)} />
                </span>
              )}
            </li>
          ),
        )}
      </ul>
      {canEdit &&
        (adding ? (
          <form className="hadd" onSubmit={add}>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What needs to be passed on?" autoFocus aria-label="Item" />
            <input className="input" value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Details, where to find it (optional)" aria-label="Details" />
            <div className="hadd-actions">
              <Button size="sm" variant="primary" type="submit" disabled={!title.trim()}>
                Add
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setAdding(false)}>
                Done
              </Button>
            </div>
          </form>
        ) : (
          <button type="button" className="hadd-btn" onClick={() => setAdding(true)}>
            <Icon name="plus" size={15} /> Add to {sec.label.toLowerCase()}
          </button>
        ))}
    </div>
  );
}

function EditItem({ it, hid, onDone }) {
  const [t, setT] = useState(it.title);
  const [d, setD] = useState(it.detail);
  return (
    <form
      className="hadd"
      onSubmit={(e) => {
        e.preventDefault();
        if (!t.trim()) return;
        actions.updateHandoffItem(hid, it.id, { title: t.trim(), detail: d.trim() });
        onDone();
      }}
    >
      <input className="input" value={t} onChange={(e) => setT(e.target.value)} autoFocus aria-label="Item" />
      <input className="input" value={d} onChange={(e) => setD(e.target.value)} aria-label="Details" placeholder="Details" />
      <div className="hadd-actions">
        <Button size="sm" variant="primary" type="submit">
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Notes({ h, canEdit }) {
  const [v, setV] = useState(h.notes);
  const [state, setState] = useState('saved');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const change = (e) => {
    setV(e.target.value);
    setState('typing');
    clearTimeout(timer.current);
    const val = e.target.value;
    timer.current = setTimeout(() => {
      actions.updateHandoff(h.id, { notes: val });
      setState('saved');
    }, 700);
  };
  return (
    <div className="ws-notes">
      <div className="ws-notes-head">
        <h3 className="t-section">Letter to your successor</h3>
        <span className={cx('save-state', state === 'saved' && 'is-saved')}>{state === 'saved' ? 'Saved' : 'Saving…'}</span>
      </div>
      <textarea className="ws-notes-area" value={v} onChange={change} readOnly={!canEdit} placeholder="The things you wish someone had told you: unwritten rules, timing, people, mistakes to avoid." aria-label="Notes for your successor" />
    </div>
  );
}

function SignOff({ h, me, from, to, done, total, toast }) {
  const ready = total > 0 && done === total;
  const Side = ({ side, person }) => {
    const signed = h.signed[side];
    const mine = (side === 'from' ? h.fromId : h.toId) === me.id;
    return (
      <div className={cx('sign', signed && 'is-signed')}>
        <Avatar name={person?.name || '?'} size={30} />
        <span className="sign-text">
          <b>{person?.name?.split(' ')[0] || 'Former member'}</b>
          <span>{signed ? 'Signed off' : mine ? (ready ? 'Ready for your sign-off' : 'Finish the checklist first') : 'Waiting'}</span>
        </span>
        {mine &&
          (signed ? (
            <Button size="sm" variant="ghost" onClick={() => actions.signHandoff(h.id, side, false)}>
              Undo
            </Button>
          ) : (
            <Button
              size="sm"
              variant="accent"
              disabled={!ready}
              onClick={() => {
                actions.signHandoff(h.id, side, true);
                toast('Signed off');
              }}
            >
              Sign off
            </Button>
          ))}
        {signed && !mine && <Icon name="check" size={18} className="sign-ok" />}
      </div>
    );
  };
  return (
    <div className="ws-sign">
      <h3 className="t-section">Sign-off</h3>
      <p className="t-small">Both officers confirm the role has been handed over. {ready ? 'The checklist is complete.' : `${total - done} item${total - done === 1 ? '' : 's'} left on the checklist.`}</p>
      {Side({ side: 'from', person: from })}
      {Side({ side: 'to', person: to })}
    </div>
  );
}

function StartModal({ open, onClose, club, s, onCreated }) {
  const members = clubMembers(s, club.id).filter((m) => m.status === 'active');
  const [f, setF] = useState({ role: '', toId: '', term: '', due: '' });
  const [err, setErr] = useState({});
  useEffect(() => {
    if (open) {
      const y = new Date().getFullYear();
      setF({ role: '', toId: '', term: `Fall ${y + (new Date().getMonth() > 6 ? 1 : 0)}`, due: toDateInput(addDays(new Date(), 45)) });
      setErr({});
    }
  }, [open]);
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.role.trim()) er.role = 'Which role is being handed over?';
    if (!f.toId) er.toId = 'Choose who is taking over.';
    if (!f.due) er.due = 'Set a target date.';
    setErr(er);
    if (Object.keys(er).length) return;
    const id = actions.createHandoff(club.id, { role: f.role.trim(), toId: f.toId, term: f.term.trim(), due: toLocalISO(fromLocal(f.due, '17:00')) });
    onClose();
    onCreated(id);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Start a handoff"
      subtitle="You’ll be listed as the outgoing officer."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="start-ho">
            Start handoff
          </Button>
        </>
      }
    >
      <form id="start-ho" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Role" error={err.role} className="span-2">
          {(id) => <input id={id} className="input" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="e.g. Outreach" data-autofocus list="ho-roles" />}
        </Field>
        <datalist id="ho-roles">
          {[...new Set(members.filter((m) => m.title).map((m) => m.title))].map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Field label="Incoming officer" error={err.toId} className="span-2">
          {(id) => (
            <select id={id} className="select" value={f.toId} onChange={(e) => setF({ ...f, toId: e.target.value })}>
              <option value="">Choose a member</option>
              {members
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.role !== 'member' ? ` · ${roleLabel(m)}` : ''}
                  </option>
                ))}
            </select>
          )}
        </Field>
        <Field label="Their term starts">{(id) => <input id={id} className="input" value={f.term} onChange={(e) => setF({ ...f, term: e.target.value })} />}</Field>
        <Field label="Target date" error={err.due}>
          {(id) => <input id={id} type="date" className="input" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} />}
        </Field>
      </form>
    </Modal>
  );
}
