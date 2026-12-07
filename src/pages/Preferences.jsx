import { useEffect, useState } from 'react';
import { useStore, actions, currentUser, currentContext, can, userPrefs } from '../lib/store.js';
import { Avatar, Crest } from '../ui/Signature.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Field, Switch, Segmented, Modal, useToast } from '../ui/kit.jsx';
import { PageHead } from '../shell/Shell.jsx';
import { go, takeIntent } from '../lib/router.js';
import { CATEGORIES } from './Clubs.jsx';
import ThemeStudio from '../ui/ThemeStudio.jsx';
import { cx, copyText } from '../lib/util.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function Preferences() {
  const s = useStore();
  const user = currentUser(s);
  const { club, me } = currentContext(s);
  const [tab, setTab] = useState('profile');
  const [autorun, setAutorun] = useState(false);
  useEffect(() => {
    const i = takeIntent('preferences');
    if (i?.tab) setTab(i.tab);
    if (i?.autorun) setAutorun(true);
  }, []);
  const tabs = [
    { id: 'profile', label: 'Profile', icon: 'user' },
    can(me, 'edit-club') && { id: 'look', label: 'Club look', icon: 'spark' },
    can(me, 'edit-club') && { id: 'club', label: 'Club details', icon: 'clubs' },
    { id: 'appearance', label: 'Appearance', icon: 'spark' },
    { id: 'security', label: 'Password', icon: 'key' },
    { id: 'data', label: 'Account and data', icon: 'shield' },
  ].filter(Boolean);
  return (
    <div className="prefs">
      <PageHead title="Preferences" sub="Your account, how ClubOS looks, and the details of the club you run." />
      <div className="prefs-cols">
        <nav className="prefs-nav" aria-label="Preference sections">
          {tabs.map((t) => (
            <button key={t.id} type="button" className={cx('prefs-tab', tab === t.id && 'is-on')} onClick={() => setTab(t.id)} aria-current={tab === t.id ? 'true' : undefined}>
              <Icon name={t.icon} size={18} />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className="prefs-body" key={tab}>
          {tab === 'profile' && <Profile user={user} />}
          {tab === 'look' && (
            <Section title="Club look" sub="Describe your club and Claude designs its look: background, emblem and wording. Everyone in the club sees it.">
              <ThemeStudio key={club.id} club={club} autoRun={autorun} saveLabel="Save look" />
            </Section>
          )}
          {tab === 'club' && <ClubDetails club={club} />}
          {tab === 'appearance' && <Appearance prefs={userPrefs(s)} />}
          {tab === 'security' && <Security />}
          {tab === 'data' && <Data user={user} />}
        </div>
      </div>
    </div>
  );
}

function Section({ title, sub, children }) {
  return (
    <section className="pref-sec">
      <div className="pref-sec-head">
        <h2 className="t-section">{title}</h2>
        {sub && <p className="t-small">{sub}</p>}
      </div>
      <div className="pref-sec-body">{children}</div>
    </section>
  );
}

function Profile({ user }) {
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [err, setErr] = useState('');
  const save = (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setErr('Enter your name.');
    actions.updateUser({ name: name.trim() });
    toast('Profile saved');
  };
  return (
    <Section title="Profile" sub="Your name appears on rosters, check-ins and posts in every club you’re in.">
      <form className="pref-form" onSubmit={save}>
        <div className="pref-avatar">
          <Avatar name={name || user.name} size={56} />
          <p className="t-small">Your initials are used as your avatar.</p>
        </div>
        <Field label="Full name" error={err}>
          {(id) => <input id={id} className="input" value={name} onChange={(e) => { setName(e.target.value); setErr(''); }} />}
        </Field>
        <Field label="Email" hint="Used to sign in. Contact support to change it.">
          {(id) => <input id={id} className="input" value={user.email} readOnly />}
        </Field>
        <div className="form-actions">
          <Button variant="primary" type="submit" disabled={name.trim() === user.name}>
            Save
          </Button>
        </div>
      </form>
    </Section>
  );
}

function ClubDetails({ club }) {
  const toast = useToast();
  const [f, setF] = useState({ name: club.name, category: club.category, description: club.description, day: String(club.meets.day), time: club.meets.time, room: club.meets.room });
  useEffect(() => setF({ name: club.name, category: club.category, description: club.description, day: String(club.meets.day), time: club.meets.time, room: club.meets.room }), [club.id]); // eslint-disable-line
  const save = (e) => {
    e.preventDefault();
    if (f.name.trim().length < 3) return;
    actions.updateClub(club.id, { name: f.name.trim(), short: f.name.trim().split(/\s+/)[0], category: f.category, description: f.description.trim(), meets: { day: Number(f.day), time: f.time, room: f.room.trim() } });
    toast('Club details saved');
  };
  return (
    <Section title="Club details" sub="Members see these on their dashboard and when they join.">
      <form className="pref-form" onSubmit={save}>
        <div className="pref-avatar">
          <Crest club={club} size={56} />
          <div>
            <p className="t-section">Invite code</p>
            <button
              type="button"
              className="link"
              onClick={async () => toast((await copyText(club.invite)) ? 'Invite code copied' : `Invite code: ${club.invite}`)}
            >
              <span className="mono-code">{club.invite}</span> Copy
            </button>
          </div>
        </div>
        <div className="form-grid">
          <Field label="Club name" className="span-2">
            {(id) => <input id={id} className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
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
          <Field label="Usual location">{(id) => <input id={id} className="input" value={f.room} onChange={(e) => setF({ ...f, room: e.target.value })} />}</Field>
          <Field label="Meeting day">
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
          <Field label="Description" className="span-2">
            {(id) => <textarea id={id} className="textarea" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />}
          </Field>
        </div>
        <div className="form-actions">
          <Button variant="primary" type="submit">
            Save club details
          </Button>
        </div>
      </form>
    </Section>
  );
}

function Appearance({ prefs }) {
  return (
    <Section title="Appearance" sub="Saved to this browser for your account.">
      <div className="pref-form">
        <Field label="Theme">
          {() => (
            <Segmented
              value={prefs.theme || 'system'}
              onChange={(v) => actions.setPrefs({ theme: v })}
              label="Theme"
              options={[
                { value: 'system', label: 'Match system' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          )}
        </Field>
        <div className="theme-previews" aria-hidden="true">
          {['light', 'dark'].map((t) => (
            <div key={t} className={cx('theme-prev', `theme-prev-${t}`)}>
              <span className="tp-rail" />
              <span className="tp-main">
                <i />
                <i />
                <b />
              </span>
            </div>
          ))}
        </div>
        <Switch checked={prefs.motion === 'reduced'} onChange={(v) => actions.setPrefs({ motion: v ? 'reduced' : 'system' })} label="Reduce motion" description="Turns off page transitions and animated charts. ClubOS also follows your system setting." />
      </div>
    </Section>
  );
}

function Security() {
  const toast = useToast();
  const [f, setF] = useState({ current: '', next: '', confirm: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.next.length < 8) er.next = 'Use at least 8 characters.';
    if (f.next !== f.confirm) er.confirm = 'The passwords don’t match.';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const r = await actions.changePassword(f.current, f.next);
    setBusy(false);
    if (r.error) return setErr({ current: r.error });
    setF({ current: '', next: '', confirm: '' });
    toast('Password updated');
  };
  return (
    <Section title="Password" sub="Choose something you don’t use anywhere else.">
      <form className="pref-form" onSubmit={save} noValidate>
        <Field label="Current password" error={err.current}>
          {(id) => <input id={id} type="password" autoComplete="current-password" className="input" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} />}
        </Field>
        <Field label="New password" error={err.next} hint="At least 8 characters.">
          {(id) => <input id={id} type="password" autoComplete="new-password" className="input" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />}
        </Field>
        <Field label="Confirm new password" error={err.confirm}>
          {(id) => <input id={id} type="password" autoComplete="new-password" className="input" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />}
        </Field>
        <div className="form-actions">
          <Button variant="primary" type="submit" loading={busy} disabled={!f.current || !f.next}>
            Update password
          </Button>
        </div>
      </form>
    </Section>
  );
}

function Data({ user }) {
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  return (
    <>
      <Section title="Session" sub={`Signed in as ${user.email}.`}>
        <Button
          icon="logout"
          onClick={() => {
            actions.logout();
            go('login');
          }}
        >
          Sign out
        </Button>
      </Section>
      <Section title="Data on this device" sub="ClubOS keeps accounts and clubs in this browser. Deleting removes everything stored here, including any other accounts created on this device.">
        <Button variant="ghost" className="btn-danger-ghost" icon="trash" onClick={() => setConfirm(true)}>
          Delete all data
        </Button>
      </Section>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Delete all data?"
        subtitle="Every account, club, event and check-in stored in this browser will be removed, and you’ll be signed out. This can’t be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Keep my data
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                actions.resetAll();
                setConfirm(false);
                go('home');
              }}
            >
              Delete everything
            </Button>
          </>
        }
      />
    </>
  );
}
