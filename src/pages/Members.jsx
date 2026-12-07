import { useEffect, useMemo, useState } from 'react';
import { useStore, actions, currentContext, can, clubMembers, clubSessions } from '../lib/store.js';
import { memberTrail, memberRate, lastSeen, clubStats } from '../lib/stats.js';
import { Avatar, Trail } from '../ui/Signature.jsx';
import { Crowd } from '../ui/People.jsx';
import { clubTheme } from '../lib/themes.js';
import { Icon } from '../ui/Icon.jsx';
import { Button, IconButton, Field, Modal, Drawer, Menu, Empty, Pill, useToast, Segmented } from '../ui/kit.jsx';
import { PageHead, roleLabel } from '../shell/Shell.jsx';
import { takeIntent } from '../lib/router.js';
import { ago, fMDY, fMD, pct, cx, copyText, DAY, fTime } from '../lib/util.js';

const YEARS = ['First year', 'Second year', 'Third year', 'Fourth year', 'Graduate'];

export default function Members() {
  const s = useStore();
  const toast = useToast();
  const { club, me } = currentContext(s);
  const manage = can(me, 'manage-members');
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [eng, setEng] = useState('any');
  const [year, setYear] = useState('any');
  const [sort, setSort] = useState('name');
  const [selected, setSelected] = useState(null);
  const [adding, setAdding] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const i = takeIntent('members');
    if (i?.select) setSelected(i.select);
    if (i?.open === 'new' && manage) setAdding(true);
    if (i?.filter === 'risk') setEng('risk');
  }, []); // eslint-disable-line

  const all = clubMembers(s, club.id);
  const stats = useMemo(() => clubStats(s, club.id), [s, club.id]);
  const riskIds = new Set(stats.atRisk.map((m) => m.id));
  const enriched = useMemo(
    () =>
      all.map((m) => ({
        m,
        trail: memberTrail(s, m, 10),
        rate: memberRate(s, m),
        seen: lastSeen(s, m),
        isNew: Date.now() - new Date(m.joined) < 30 * DAY,
      })),
    [s, club.id], // eslint-disable-line
  );

  const term = q.trim().toLowerCase();
  const rows = enriched
    .filter(({ m }) => (role === 'all' ? true : role === 'officers' ? m.role !== 'member' : role === 'inactive' ? m.status === 'inactive' : m.role === 'member' && m.status === 'active'))
    .filter(({ m }) => year === 'any' || m.year === year)
    .filter((r) =>
      eng === 'any' ? true : eng === 'regular' ? r.rate != null && r.rate >= 0.75 : eng === 'occasional' ? r.rate != null && r.rate >= 0.35 && r.rate < 0.75 : eng === 'risk' ? riskIds.has(r.m.id) : r.isNew,
    )
    .filter(({ m }) => !term || m.name.toLowerCase().includes(term) || m.email.toLowerCase().includes(term) || (m.major || '').toLowerCase().includes(term) || (m.title || '').toLowerCase().includes(term))
    .sort((a, b) => {
      if (sort === 'attendance') return (b.rate ?? -1) - (a.rate ?? -1);
      if (sort === 'joined') return b.m.joined.localeCompare(a.m.joined);
      if (sort === 'seen') return (b.seen || '').localeCompare(a.seen || '');
      return a.m.name.localeCompare(b.m.name);
    });

  const grouped = sort === 'name' && role === 'all' && eng === 'any' && !term;
  const officerRows = grouped ? rows.filter((r) => r.m.role !== 'member') : [];
  const memberRows = grouped ? rows.filter((r) => r.m.role === 'member') : rows;
  const roleOrder = { president: 0, officer: 1 };
  officerRows.sort((a, b) => roleOrder[a.m.role] - roleOrder[b.m.role]);

  const counts = {
    all: all.length,
    officers: all.filter((m) => m.role !== 'member').length,
    members: all.filter((m) => m.role === 'member' && m.status === 'active').length,
    inactive: all.filter((m) => m.status === 'inactive').length,
  };
  const activeFilters = (role !== 'all') + (eng !== 'any') + (year !== 'any');
  const clear = () => {
    setRole('all');
    setEng('any');
    setYear('any');
    setQ('');
  };

  const sel = selected && enriched.find((r) => r.m.id === selected);

  const row = (r) => (
    <li key={r.m.id}>
      <button type="button" className={cx('mrow', selected === r.m.id && 'is-sel')} onClick={() => setSelected(r.m.id)}>
        <span className="mrow-who">
          <Avatar name={r.m.name} size={36} />
          <span className="mrow-name">
            <span className="mrow-n">
              {r.m.name}
              {r.m.userId === me.userId && <span className="mrow-you">You</span>}
            </span>
            <span className="mrow-e">{r.m.email}</span>
          </span>
        </span>
        <span className="mrow-role">
          {r.m.role !== 'member' ? (
            <Pill tone={r.m.role === 'president' ? 'forest' : 'soft'}>{roleLabel(r.m)}</Pill>
          ) : r.m.status === 'inactive' ? (
            <Pill tone="outline">Inactive</Pill>
          ) : r.isNew ? (
            <Pill tone="lime">New</Pill>
          ) : (
            <span className="mrow-muted">Member</span>
          )}
        </span>
        <span className="mrow-year">
          <span>{r.m.year || '—'}</span>
          <span className="mrow-muted">{r.m.major}</span>
        </span>
        <span className="mrow-trail">
          <Trail trail={r.trail} />
          <span className="num mrow-rate">{r.rate == null ? '—' : `${pct(r.rate, 1)}%`}</span>
        </span>
        <span className="mrow-seen">{r.seen ? ago(r.seen) : 'Never'}</span>
        <Icon name="chevRight" size={16} className="mrow-chev" />
      </button>
    </li>
  );

  return (
    <div className="members">
      <PageHead title="Members" sub={`${all.length} ${all.length === 1 ? 'person' : 'people'} in ${club.name}. ${stats.active} came to at least one of the last four meetings.`}>
        <Button
          icon="copy"
          onClick={async () => {
            const ok = await copyText(club.invite);
            toast(ok ? `Invite code ${club.invite} copied` : `Invite code: ${club.invite}`);
          }}
        >
          Invite code <span className="mono-code">{club.invite}</span>
        </Button>
        {manage && (
          <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
            Add member
          </Button>
        )}
      </PageHead>

      <section className="club-photo" aria-label="Club photo">
        <div className="club-photo-text">
          <p className="t-label">Club photo</p>
          <p className="club-photo-line">
            <b className="num">{all.filter((m) => m.status === 'active').length}</b> active {clubTheme(club).members}, <b className="num">{counts.officers}</b> officer{counts.officers === 1 ? '' : 's'}
            {stats.newMembers.length ? (
              <>
                , <b className="num">{stats.newMembers.length}</b> new this month
              </>
            ) : null}
            .
          </p>
          <p className="t-small">Hover to say hi, click anyone to open their profile.</p>
        </div>
        <div className="club-photo-stage">
          <Crowd
            names={all.filter((m) => m.status === 'active').sort((a, b) => (a.role === 'member') - (b.role === 'member') || a.name.localeCompare(b.name)).slice(0, 26).map((m) => m.name)}
            max={26}
            height={62}
            label="Active members"
            onPick={(n) => {
              const m = all.find((x) => x.name === n);
              if (m) setSelected(m.id);
            }}
          />
        </div>
      </section>

      <div className="dir">
        <aside className={cx('dir-filters', filtersOpen && 'is-open')} aria-label="Filters">
          <div className="search">
            <Icon name="search" size={17} />
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, major" aria-label="Search members" />
            {q && <IconButton className="search-clear" icon="x" size={15} label="Clear search" onClick={() => setQ('')} />}
          </div>
          <FilterGroup label="Role">
            {[
              ['all', 'Everyone'],
              ['officers', 'Officers'],
              ['members', 'Members'],
              ['inactive', 'Inactive'],
            ].map(([v, l]) => (
              <FilterOpt key={v} active={role === v} onClick={() => setRole(v)} count={counts[v]}>
                {l}
              </FilterOpt>
            ))}
          </FilterGroup>
          <FilterGroup label="Attendance">
            {[
              ['any', 'Any', null],
              ['regular', 'Regulars · 75%+', enriched.filter((r) => r.rate >= 0.75).length],
              ['occasional', 'Occasional', enriched.filter((r) => r.rate != null && r.rate >= 0.35 && r.rate < 0.75).length],
              ['risk', 'Missed last 3', stats.atRisk.length],
              ['new', 'Joined this month', stats.newMembers.length],
            ].map(([v, l, c]) => (
              <FilterOpt key={v} active={eng === v} onClick={() => setEng(v)} count={c}>
                {l}
              </FilterOpt>
            ))}
          </FilterGroup>
          <FilterGroup label="Year">
            <select className="select" value={year} onChange={(e) => setYear(e.target.value)} aria-label="Year">
              <option value="any">Any year</option>
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          </FilterGroup>
          {activeFilters > 0 && (
            <button type="button" className="link dir-clear" onClick={clear}>
              <Icon name="x" size={14} /> Clear filters
            </button>
          )}
        </aside>

        <section className="dir-main">
          <div className="dir-bar">
            <button type="button" className="btn btn-default btn-sm dir-filter-toggle" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen}>
              <Icon name="filter" size={16} />
              <span>Filters{activeFilters ? ` · ${activeFilters}` : ''}</span>
            </button>
            <p className="dir-count">
              <b className="num">{rows.length}</b> {rows.length === 1 ? 'person' : 'people'}
              {activeFilters > 0 || term ? ' match' : ''}
            </p>
            <label className="dir-sort">
              <span className="t-label">Sort</span>
              <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="name">Name</option>
                <option value="attendance">Attendance</option>
                <option value="seen">Last seen</option>
                <option value="joined">Recently joined</option>
              </select>
            </label>
          </div>

          <div className="mtable">
            <div className="mhead" aria-hidden="true">
              <span>Name</span>
              <span>Role</span>
              <span>Year</span>
              <span>Last 10 meetings</span>
              <span>Last seen</span>
              <span />
            </div>
            {rows.length === 0 ? (
              <Empty title="No one matches" action={<Button size="sm" onClick={clear}>Clear filters</Button>}>
                Try a different name or loosen the filters.
              </Empty>
            ) : (
              <>
                {officerRows.length > 0 && (
                  <>
                    <div className="mgroup">Officers</div>
                    <ul className="mlist">
                      {officerRows.map(row)}
                    </ul>
                    <div className="mgroup">Members</div>
                  </>
                )}
                <ul className="mlist">
                  {memberRows.map(row)}
                </ul>
              </>
            )}
          </div>
        </section>
      </div>

      <Drawer open={!!sel} onClose={() => setSelected(null)} label="Member profile">
        {sel && <Profile r={sel} me={me} club={club} onClose={() => setSelected(null)} />}
      </Drawer>
      <AddMember open={adding} onClose={() => setAdding(false)} clubId={club.id} canRole={can(me, 'change-roles')} />
    </div>
  );
}

function FilterGroup({ label, children }) {
  return (
    <div className="fgroup">
      <p className="t-label">{label}</p>
      <div className="fopts">{children}</div>
    </div>
  );
}
function FilterOpt({ active, onClick, count, children }) {
  return (
    <button type="button" className={cx('fopt', active && 'is-active')} onClick={onClick} aria-pressed={active}>
      <span>{children}</span>
      {count != null && <span className="num fopt-c">{count}</span>}
    </button>
  );
}

function Profile({ r, me, club, onClose }) {
  const s = useStore();
  const toast = useToast();
  const { m } = r;
  const manage = can(me, 'manage-members');
  const roles = can(me, 'change-roles');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(m);
  useEffect(() => {
    setForm(m);
    setEditing(false);
  }, [m.id]); // eslint-disable-line
  const long = memberTrail(s, m, 20);
  const attended = long.filter((t) => t.present).length;
  const eligible = long.filter((t) => t.eligible).length;
  const recent = clubSessions(s, club.id)
    .filter((x) => x.checkins.some((c) => c.memberId === m.id))
    .slice(-5)
    .reverse()
    .map((x) => ({ x, c: x.checkins.find((c) => c.memberId === m.id), ev: s.events.find((e) => e.id === x.eventId) }));
  const isMe = m.userId && m.userId === me.userId;

  const save = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    actions.updateMember(m.id, { name: form.name.trim(), email: form.email.trim(), year: form.year, major: form.major, title: form.title });
    setEditing(false);
    toast('Profile updated');
  };
  const remove = () => {
    const removed = actions.removeMember(m.id);
    onClose();
    toast(`${m.name} removed from ${club.short}`, { action: { label: 'Undo', onClick: () => actions.restoreMember(removed) } });
  };

  return (
    <div className="profile">
      <div className="profile-top">
        <IconButton icon="x" label="Close profile" onClick={onClose} className="profile-close" />
        <Avatar name={m.name} size={64} />
        <h2 className="profile-name">{m.name}</h2>
        <p className="profile-role">
          {roleLabel(m)}
          {m.status === 'inactive' ? ' · Inactive' : ''}
        </p>
        <a className="profile-email" href={`mailto:${m.email}`}>
          <Icon name="mail" size={15} /> {m.email}
        </a>
      </div>

      <div className="profile-stats">
        <div>
          <span className="t-figure">{r.rate == null ? '—' : `${pct(r.rate, 1)}%`}</span>
          <span className="t-label">Attendance</span>
        </div>
        <div>
          <span className="t-figure">
            {attended}
            <small>/{eligible}</small>
          </span>
          <span className="t-label">Last {long.length} meetings</span>
        </div>
        <div>
          <span className="t-figure t-figure-sm">{r.seen ? fMD(r.seen) : '—'}</span>
          <span className="t-label">Last seen</span>
        </div>
      </div>

      <div className="profile-sec">
        <p className="t-label">Attendance trail</p>
        <Trail trail={long} className="profile-trail" />
      </div>

      {editing ? (
        <form className="profile-sec profile-form" onSubmit={save}>
          <Field label="Name">{(id) => <input id={id} className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />}</Field>
          <Field label="Email">{(id) => <input id={id} type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />}</Field>
          <div className="form-grid">
            <Field label="Year">
              {(id) => (
                <select id={id} className="select" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}>
                  <option value="">Not set</option>
                  {YEARS.map((y) => (
                    <option key={y}>{y}</option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Major" optional>{(id) => <input id={id} className="input" value={form.major} onChange={(e) => setForm({ ...form, major: e.target.value })} />}</Field>
          </div>
          {m.role !== 'member' && <Field label="Officer title">{(id) => <input id={id} className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />}</Field>}
          <div className="profile-actions">
            <Button variant="primary" type="submit">
              Save changes
            </Button>
            <Button variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <dl className="profile-sec profile-dl">
          <div>
            <dt>Year</dt>
            <dd>{m.year || 'Not set'}</dd>
          </div>
          <div>
            <dt>Major</dt>
            <dd>{m.major || 'Not set'}</dd>
          </div>
          <div>
            <dt>Joined</dt>
            <dd>{fMDY(m.joined)}</dd>
          </div>
        </dl>
      )}

      {recent.length > 0 && (
        <div className="profile-sec">
          <p className="t-label">Recent check-ins</p>
          <ul className="profile-recent">
            {recent.map(({ x, c, ev }) => (
              <li key={x.id}>
                <span>{ev?.title || 'Meeting'}</span>
                <span className="mrow-muted">
                  {fMD(c.at)} · {fTime(c.at)} · {c.method === 'code' ? 'Code' : 'Officer'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(manage || isMe) && !editing && (
        <div className="profile-sec profile-manage">
          <p className="t-label">Manage</p>
          <div className="profile-actions">
            <Button size="sm" icon="edit" onClick={() => setEditing(true)}>
              Edit details
            </Button>
            {roles && !isMe && (
              <Menu
                trigger={({ toggle, props }) => (
                  <Button size="sm" iconRight="chevDown" onClick={toggle} {...props}>
                    Role: {m.role === 'member' ? 'Member' : m.role === 'officer' ? 'Officer' : 'President'}
                  </Button>
                )}
                items={[
                  { label: 'Member', active: m.role === 'member', onSelect: () => { actions.updateMember(m.id, { role: 'member', title: '' }); toast(`${m.name} is now a member`); } },
                  { label: 'Officer', active: m.role === 'officer', onSelect: () => { actions.updateMember(m.id, { role: 'officer', title: m.title || 'Officer' }); toast(`${m.name} is now an officer`); } },
                ]}
              />
            )}
            {manage && !isMe && m.role === 'member' && (
              <Button
                size="sm"
                onClick={() => {
                  const next = m.status === 'active' ? 'inactive' : 'active';
                  actions.updateMember(m.id, { status: next });
                  toast(next === 'inactive' ? `${m.name} marked inactive` : `${m.name} is active again`);
                }}
              >
                Mark {m.status === 'active' ? 'inactive' : 'active'}
              </Button>
            )}
            {manage && !isMe && m.role !== 'president' && (
              <Button size="sm" variant="ghost" icon="trash" className="btn-danger-ghost" onClick={remove}>
                Remove
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function AddMember({ open, onClose, clubId, canRole }) {
  const toast = useToast();
  const blank = { name: '', email: '', year: '', major: '', role: 'member', title: '' };
  const [f, setF] = useState(blank);
  const [err, setErr] = useState({});
  useEffect(() => {
    if (open) {
      setF(blank);
      setErr({});
    }
  }, [open]); // eslint-disable-line
  const submit = (e) => {
    e.preventDefault();
    const er = {};
    if (!f.name.trim()) er.name = 'Add a name.';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) er.email = 'Enter a valid email address.';
    setErr(er);
    if (Object.keys(er).length) return;
    actions.addMember(clubId, { ...f, title: f.role === 'officer' ? f.title || 'Officer' : '' });
    toast(`${f.name.trim()} added to the roster`);
    onClose();
  };
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a member"
      subtitle="They’ll appear in the directory and on check-in right away."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="add-member">
            Add member
          </Button>
        </>
      }
    >
      <form id="add-member" className="form-grid" onSubmit={submit} noValidate>
        <Field label="Full name" error={err.name} className="span-2">
          {(id) => <input id={id} className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-autofocus />}
        </Field>
        <Field label="Email" error={err.email} className="span-2">
          {(id) => <input id={id} type="email" className="input" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="name@uni.edu" />}
        </Field>
        <Field label="Year" optional>
          {(id) => (
            <select id={id} className="select" value={f.year} onChange={(e) => setF({ ...f, year: e.target.value })}>
              <option value="">Not set</option>
              {YEARS.map((y) => (
                <option key={y}>{y}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Major" optional>
          {(id) => <input id={id} className="input" value={f.major} onChange={(e) => setF({ ...f, major: e.target.value })} />}
        </Field>
        {canRole && (
          <Field label="Role" className="span-2">
            {() => (
              <Segmented
                value={f.role}
                onChange={(v) => setF({ ...f, role: v })}
                options={[
                  { value: 'member', label: 'Member' },
                  { value: 'officer', label: 'Officer' },
                ]}
                label="Role"
              />
            )}
          </Field>
        )}
        {f.role === 'officer' && (
          <Field label="Officer title" className="span-2">
            {(id) => <input id={id} className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Treasurer" />}
          </Field>
        )}
      </form>
    </Modal>
  );
}
