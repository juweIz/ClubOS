import { useEffect, useRef, useState } from 'react';
import { useStore, actions, currentContext, myClubs, clubMembers, can } from '../lib/store.js';
import { clubStats } from '../lib/stats.js';
import { Crest, Pulse } from '../ui/Signature.jsx';
import { Crowd } from '../ui/People.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Field, Modal, Menu, IconButton, useToast } from '../ui/kit.jsx';
import { PageHead, roleLabel } from '../shell/Shell.jsx';
import { go, takeIntent } from '../lib/router.js';
import { fTime, relDay, cx, copyText, fromLocal } from '../lib/util.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const CATEGORIES = ['Academic', 'Arts', 'Engineering', 'Sports', 'Service', 'Culture', 'Media', 'Other'];

export default function Clubs() {
  const s = useStore();
  const toast = useToast();
  const ctx = currentContext(s);
  const list = myClubs(s);
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);
  useEffect(() => {
    const i = takeIntent('clubs');
    if (i?.open === 'join') setJoining(true);
    if (i?.open === 'create') setCreating(true);
  }, []);

  return (
    <div className="clubs">
      <PageHead title="My clubs" sub={`You’re in ${list.length} club${list.length === 1 ? '' : 's'}. Switching clubs changes everything else in ClubOS to that club.`}>
        <Button icon="link" onClick={() => setJoining(true)}>
          Join with a code
        </Button>
        <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
          Start a club
        </Button>
      </PageHead>

      <ol className="strips">
        {list.map(({ club, me }) => {
          const st = clubStats(s, club.id);
          const next = s.events.filter((e) => e.clubId === club.id && new Date(e.start) > Date.now()).sort((a, b) => a.start.localeCompare(b.start))[0];
          const current = ctx?.club.id === club.id;
          return (
            <li key={club.id} className={cx('strip', current && 'is-current')}>
              <div className="strip-id">
                <Crest club={club} size={56} />
                <div>
                  <h2 className="strip-name">{club.name}</h2>
                  <p className="strip-meta">
                    {club.category} · {roleLabel(me)} · {clubMembers(s, club.id).length} members
                  </p>
                </div>
              </div>
              <p className="strip-desc">{club.description}</p>
              <div className="strip-crowd">
                <Crowd names={clubMembers(s, club.id).filter((m) => m.status === 'active').slice(0, 9).map((m) => m.name)} max={9} height={44} label={`${club.name} members`} />
              </div>
              <div className="strip-pulse">
                {st.series.length ? (
                  <>
                    <Pulse series={st.series} height={54} tone={current ? 'forest' : 'paper'} interactive={false} compact />
                    <span className="strip-pulse-l">
                      <b className="num">{Math.round(st.termAvg * 100)}%</b> avg turnout
                    </span>
                  </>
                ) : (
                  <span className="strip-pulse-l">No meetings recorded yet</span>
                )}
              </div>
              <div className="strip-next">
                <span className="t-label">Next up</span>
                {next ? (
                  <span>
                    <b>{relDay(next.start)}</b> {fTime(next.start)}
                    <br />
                    <span className="strip-sub">{next.title}</span>
                  </span>
                ) : (
                  <span className="strip-sub">Nothing scheduled</span>
                )}
              </div>
              <div className="strip-actions">
                {current ? (
                  <Button variant="accent" iconRight="arrowRight" onClick={() => go('dashboard')}>
                    Open dashboard
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      actions.switchClub(club.id);
                      toast(`Switched to ${club.name}`);
                      go('dashboard');
                    }}
                  >
                    Switch to {club.short}
                  </Button>
                )}
                <Menu
                  align="end"
                  trigger={({ toggle, props }) => <IconButton icon="more" label={`${club.name} options`} onClick={toggle} {...props} variant={current ? 'onforest' : 'ghost'} />}
                  items={[
                    can(me, 'manage-members') && {
                      label: `Copy invite code · ${club.invite}`,
                      icon: 'copy',
                      onSelect: async () => toast((await copyText(club.invite)) ? 'Invite code copied' : `Invite code: ${club.invite}`),
                    },
                    can(me, 'edit-club') && { label: 'Club details', icon: 'edit', onSelect: () => { actions.switchClub(club.id); go('preferences', { tab: 'club' }); } },
                    me.role !== 'president' && {
                      label: 'Leave club',
                      icon: 'logout',
                      danger: true,
                      onSelect: () => {
                        actions.leaveClub(club.id);
                        toast(`You left ${club.name}`);
                      },
                    },
                  ]}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <JoinModal open={joining} onClose={() => setJoining(false)} onJoined={(c) => { toast(`Welcome to ${c.name}`); go('dashboard'); }} />
      <Modal open={creating} onClose={() => setCreating(false)} title="Start a club" subtitle="You’ll be its president. You can invite members right after." size="lg">
        <ClubForm
          submitLabel="Create club"
          onCancel={() => setCreating(false)}
          onDone={(name) => {
            setCreating(false);
            toast(`${name} is ready. Now give it a look.`);
            go('preferences', { tab: 'look', autorun: true });
          }}
        />
      </Modal>
    </div>
  );
}

export function JoinModal({ open, onClose, onJoined }) {
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => {
    if (open) {
      setCode('');
      setErr('');
    }
  }, [open]);
  const submit = (e) => {
    e.preventDefault();
    const r = actions.joinClub(code);
    if (r.error) return setErr(r.error);
    onClose();
    onJoined(r.club);
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Join a club"
      subtitle="Ask an officer for the club’s invite code."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="join-form" disabled={!code.trim()}>
            Join
          </Button>
        </>
      }
    >
      <form id="join-form" onSubmit={submit}>
        <Field label="Invite code" error={err}>
          {(id) => <input id={id} className="input input-code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(''); }} placeholder="ABC-1234" data-autofocus autoComplete="off" />}
        </Field>
      </form>
    </Modal>
  );
}

export function ClubForm({ onDone, onCancel, submitLabel = 'Create club', compact }) {
  const [f, setF] = useState({ name: '', category: 'Academic', description: '', about: '', day: '3', time: '18:00', room: '', title: 'President' });
  const [err, setErr] = useState({});
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 3) er.name = 'Use at least three characters.';
    if (!f.room.trim()) er.room = 'Where do you usually meet?';
    setErr(er);
    if (Object.keys(er).length) return;
    const id = actions.createClub({ ...f, description: f.about });
    onDone(f.name.trim(), id);
  };
  return (
    <form className="form-grid club-form" onSubmit={submit} noValidate>
      <Field label="Club name" error={err.name} className="span-2">
        {(id) => <input id={id} className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Astronomy Club" data-autofocus />}
      </Field>
      <Field label="What’s your club about?" hint="In your own words. ClubOS designs your club’s look from this." className="span-2">
        {(id) => <textarea id={id} className="textarea" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} placeholder="e.g. We build robots for regional competitions and teach new members CAD" maxLength={400} rows={3} />}
      </Field>
      <Field label="Category">
        {(id) => (
          <select id={id} className="select" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Your title">{(id) => <input id={id} className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
      <Field label="Usual meeting day">
        {(id) => (
          <select id={id} className="select" value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })}>
            {DAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        )}
      </Field>
      <Field label="Time">{(id) => <input id={id} type="time" className="input" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} />}</Field>
      <Field label="Usual location" error={err.room} className="span-2">
        {(id) => <input id={id} className="input" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} placeholder="Building and room" />}
      </Field>
      <div className="span-2 form-actions">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button variant="primary" type="submit">
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export const meetLabel = (club) => `${DAYS[club.meets.day]}s at ${fTime(fromLocal('2000-01-01', club.meets.time))}`;
