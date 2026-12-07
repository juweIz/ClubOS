import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../ui/Icon.jsx';
import { Logo, Crest, Avatar } from '../ui/Signature.jsx';
import { Menu, Pill, Kbd, usePresence } from '../ui/kit.jsx';
import { NAV, go } from '../lib/router.js';
import { useStore, actions, currentUser, myClubs, currentContext, can, isOfficer, openSession } from '../lib/store.js';
import { cx, fMD, fTime } from '../lib/util.js';
import { createPortal } from 'react-dom';
import { clubTheme, motifVars } from '../lib/themes.js';
import { Emblem } from '../ui/Emblems.jsx';

const ROLE = { president: 'President', officer: 'Officer', member: 'Member' };
export const roleLabel = (m) => m?.title || ROLE[m?.role] || 'Member';

export function visibleNav(s, ctx) {
  const me = ctx?.me;
  const involved = ctx && s.handoffs.some((h) => h.clubId === ctx.club.id && (h.fromId === me.id || h.toId === me.id));
  return NAV.filter((n) => (n.id === 'reports' ? can(me, 'view-reports') : n.id === 'handoff' ? isOfficer(me) || involved : true));
}

function Rail({ route }) {
  const s = useStore();
  const user = currentUser(s);
  const ctx = currentContext(s);
  const nav = visibleNav(s, ctx);
  const live = ctx && openSession(s, ctx.club.id);
  const item = (n) => (
    <a key={n.id} href={`#${n.id}`} className={cx('rail-item', `t-${n.tone || 'ink'}`, route === n.id && 'is-active')} aria-current={route === n.id ? 'page' : undefined}>
      <span className="rail-icon">
        <Icon name={n.icon} size={18} />
      </span>
      <span className="rail-label">{n.title && n.id !== 'dashboard' ? n.label : n.label}</span>
      {n.id === 'attendance' && live && <i className="rail-live" title="Check-in is open" />}
    </a>
  );
  return (
    <nav className="rail" aria-label="Main">
      <a href="#dashboard" className="rail-logo" aria-label="ClubOS home">
        <Logo size={32} word />
      </a>
      <div className="rail-club">
        <ClubSwitcher />
      </div>
      <div className="rail-nav">{nav.map(item)}</div>
      <div className="rail-foot">
        {item({ id: 'preferences', label: 'Preferences', icon: 'prefs', tone: 'ink' })}
        <Menu
          className="rail-user"
          trigger={({ toggle, props }) => (
            <button type="button" className="rail-me" onClick={toggle} {...props} aria-label="Account">
              <Avatar name={user?.name} size={36} />
              <span className="rail-me-text">
                <b>{user?.name}</b>
                <span>{ctx ? roleLabel(ctx.me) : ''}</span>
              </span>
              <Icon name="more" size={18} />
            </button>
          )}
          items={[
            { heading: user?.email },
            { label: 'Preferences', icon: 'prefs', onSelect: () => go('preferences') },
            { label: 'Public site', icon: 'arrowUpRight', onSelect: () => go('home') },
            { divider: true },
            { label: 'Sign out', icon: 'logout', onSelect: () => { actions.logout(); go('login'); } },
          ]}
        />
      </div>
    </nav>
  );
}

export function ClubSwitcher({ compact }) {
  const s = useStore();
  const list = myClubs(s);
  const ctx = currentContext(s);
  if (!ctx) return null;
  return (
    <Menu
      className="switcher"
      width={300}
      trigger={({ toggle, props, open }) => (
        <button type="button" className={cx('switcher-btn', open && 'is-open')} onClick={toggle} {...props}>
          <Crest club={ctx.club} size={compact ? 28 : 30} />
          <span className="switcher-text">
            <span className="switcher-name">{ctx.club.name}</span>
            {!compact && <span className="switcher-role">{roleLabel(ctx.me)}</span>}
          </span>
          <Icon name="chevDown" size={16} className="switcher-chev" />
        </button>
      )}
      items={[
        { heading: 'Your clubs' },
        ...list.map(({ club, me }) => ({
          label: club.name,
          active: club.id === ctx.club.id,
          onSelect: () => actions.switchClub(club.id),
          render: () => (
            <>
              <Crest club={club} size={28} />
              <span className="switcher-item">
                <span className="menu-label">{club.name}</span>
                <span className="menu-hint">{roleLabel(me)}</span>
              </span>
              {club.id === ctx.club.id && <Icon name="check" size={16} className="menu-check" />}
            </>
          ),
        })),
        { divider: true },
        { label: 'Join or start a club', icon: 'plus', onSelect: () => go('clubs', { open: 'join' }) },
      ]}
    />
  );
}

function QuickCreate({ me }) {
  const items = [
    can(me, 'manage-events') && { label: 'New event', icon: 'events', hint: 'E', onSelect: () => go('events', { open: 'new' }) },
    can(me, 'post') && { label: 'New announcement', icon: 'announce', hint: 'A', onSelect: () => go('announcements', { open: 'new' }) },
    can(me, 'manage-members') && { label: 'Add member', icon: 'members', onSelect: () => go('members', { open: 'new' }) },
    can(me, 'run-attendance') && { label: 'Open check-in', icon: 'attendance', onSelect: () => go('attendance', { open: 'start' }) },
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <Menu
      align="end"
      trigger={({ toggle, props }) => (
        <button type="button" className="btn btn-primary btn-sm topbar-new" onClick={toggle} {...props}>
          <Icon name="plus" size={16} />
          <span>New</span>
        </button>
      )}
      items={items}
    />
  );
}

function Topbar({ onSearch }) {
  const s = useStore();
  const ctx = currentContext(s);
  return (
    <header className="topbar">
      <a href="#dashboard" className="topbar-logo" aria-label="ClubOS home">
        <Logo size={30} />
      </a>
      <div className="topbar-club">
        <ClubSwitcher />
      </div>
      <div className="topbar-right">
        <button type="button" className="topbar-search" onClick={onSearch}>
          <Icon name="search" size={17} />
          <span>Search</span>
          <span className="topbar-kbd">
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </span>
        </button>
        {ctx && <QuickCreate me={ctx.me} />}
      </div>
    </header>
  );
}

function MobileTabs({ route }) {
  const [more, setMore] = useState(false);
  const { mounted, phase } = usePresence(more, 260);
  const s = useStore();
  const ctx = currentContext(s);
  const live = ctx && openSession(s, ctx.club.id);
  const primary = ['dashboard', 'events', 'attendance', 'members'];
  const rest = [...visibleNav(s, ctx).filter((n) => !primary.includes(n.id)), { id: 'preferences', label: 'Preferences', icon: 'prefs' }];
  useEffect(() => setMore(false), [route]);
  return (
    <>
      <nav className="tabs" aria-label="Main">
        {primary.map((id) => {
          const n = NAV.find((x) => x.id === id);
          return (
            <a key={id} href={`#${id}`} className={cx('tab', route === id && 'is-active', id === 'attendance' && 'tab-center')} aria-current={route === id ? 'page' : undefined}>
              <span className="tab-icon">
                <Icon name={n.icon} size={21} />
                {id === 'attendance' && live && <i className="rail-live" />}
              </span>
              <span>{n.label}</span>
            </a>
          );
        })}
        <button type="button" className={cx('tab', rest.some((r) => r.id === route) && 'is-active')} onClick={() => setMore(true)} aria-haspopup="dialog">
          <span className="tab-icon">
            <Icon name="menu" size={21} />
          </span>
          <span>More</span>
        </button>
      </nav>
      {mounted &&
        createPortal(
          <div className={cx('overlay sheet-overlay', `is-${phase}`)} onMouseDown={(e) => e.target === e.currentTarget && setMore(false)}>
            <div className="sheet" role="dialog" aria-label="More pages">
              <div className="sheet-grip" />
              <div className="sheet-grid">
                {rest.map((n) => (
                  <a key={n.id} href={`#${n.id}`} className={cx('sheet-item', route === n.id && 'is-active')}>
                    <Icon name={n.icon} size={22} />
                    <span>{n.title || n.label}</span>
                  </a>
                ))}
              </div>
              <button type="button" className="btn btn-default sheet-out" onClick={() => { actions.logout(); go('login'); }}>
                <Icon name="logout" size={18} />
                <span>Sign out</span>
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

/* ---------- Command search ---------- */
function CommandPalette({ open, onClose }) {
  const s = useStore();
  const ctx = currentContext(s);
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const { mounted, phase } = usePresence(open, 200);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  useEffect(() => {
    if (open) {
      setQ('');
      setSel(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const results = useMemo(() => {
    if (!ctx) return [];
    const term = q.trim().toLowerCase();
    const cid = ctx.club.id;
    const pages = [...visibleNav(s, ctx), { id: 'preferences', label: 'Preferences', icon: 'prefs' }].map((n) => ({ group: 'Go to', icon: n.icon, label: n.title || n.label, run: () => go(n.id) }));
    const officer = isOfficer(ctx.me);
    const ms = s.members.filter((m) => m.clubId === cid).map((m) => ({ group: 'Members', avatar: m.name, label: m.name, hint: roleLabel(m), run: () => go('members', { select: m.id }) }));
    const evs = s.events
      .filter((e) => e.clubId === cid && new Date(e.end) > Date.now() - 86400000 * 30)
      .sort((a, b) => a.start.localeCompare(b.start))
      .map((e) => ({ group: 'Events', icon: 'events', label: e.title, hint: `${fMD(e.start)}, ${fTime(e.start)}`, run: () => go('events', { select: e.id }) }));
    const ps = s.posts
      .filter((p) => p.clubId === cid && (officer || p.audience === 'all'))
      .map((p) => ({ group: 'Announcements', icon: 'announce', label: p.title, hint: fMD(p.at), run: () => go('announcements', { select: p.id }) }));
    const all = term ? [...pages, ...ms, ...evs, ...ps].filter((r) => r.label.toLowerCase().includes(term)) : [...pages.slice(0, 6), ...evs.filter((e) => true).slice(0, 3)];
    return all.slice(0, 40);
  }, [q, s, ctx]);

  useEffect(() => setSel(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector('.is-sel')?.scrollIntoView({ block: 'nearest' });
  }, [sel]);

  if (!mounted) return null;
  const onKey = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSel((x) => Math.min(results.length - 1, x + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSel((x) => Math.max(0, x - 1));
    } else if (e.key === 'Enter' && results[sel]) {
      results[sel].run();
      onClose();
    } else if (e.key === 'Escape') onClose();
  };
  let lastGroup = null;
  return createPortal(
    <div className={cx('overlay cmd-overlay', `is-${phase}`)} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="cmd" role="dialog" aria-modal="true" aria-label="Search">
        <div className="cmd-input">
          <Icon name="search" size={19} />
          <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={`Search ${ctx?.club.short || ''} members, events, posts`} aria-label="Search" />
          <Kbd>esc</Kbd>
        </div>
        <div className="cmd-list" ref={listRef}>
          {results.length === 0 && <p className="cmd-empty">Nothing matches “{q}”.</p>}
          {results.map((r, i) => {
            const head = r.group !== lastGroup ? r.group : null;
            lastGroup = r.group;
            return (
              <div key={r.group + r.label + i}>
                {head && <div className="cmd-group">{head}</div>}
                <button
                  type="button"
                  className={cx('cmd-item', i === sel && 'is-sel')}
                  onMouseEnter={() => setSel(i)}
                  onClick={() => {
                    r.run();
                    onClose();
                  }}
                >
                  {r.avatar ? <Avatar name={r.avatar} size={24} /> : <Icon name={r.icon} size={18} />}
                  <span className="cmd-label">{r.label}</span>
                  {r.hint && <span className="cmd-hint">{r.hint}</span>}
                  <Icon name="arrowRight" size={15} className="cmd-go" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Masthead({ route, onSearch }) {
  const s = useStore();
  const user = currentUser(s);
  const ctx = currentContext(s);
  const nav = visibleNav(s, ctx);
  const live = ctx && openSession(s, ctx.club.id);
  const today = new Date();
  return (
    <header className="mast">
      <div className="mast-top">
        <a href="#dashboard" className="mast-logo" aria-label="ClubOS home">
          <Logo size={30} word />
        </a>
        <span className="mast-date">
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </span>
        <div className="mast-tools">
          <button type="button" className="mast-search" onClick={onSearch} aria-label="Search">
            <Icon name="search" size={17} />
            <span>Search</span>
            <span className="topbar-kbd">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </span>
          </button>
          {ctx && <QuickCreate me={ctx.me} />}
          <Menu
            align="end"
            className="mast-user"
            trigger={({ toggle, props }) => (
              <button type="button" className="mast-me" onClick={toggle} {...props} aria-label="Account">
                <Avatar name={user?.name} size={34} />
              </button>
            )}
            items={[
              { heading: user?.email },
              { label: 'Preferences', icon: 'prefs', onSelect: () => go('preferences') },
              { label: 'Public site', icon: 'arrowUpRight', onSelect: () => go('home') },
              { divider: true },
              { label: 'Sign out', icon: 'logout', onSelect: () => { actions.logout(); go('login'); } },
            ]}
          />
        </div>
      </div>
      <div className="mast-plate">
        <div className="mast-plate-main">
          <ClubSwitcher />
          {ctx && clubTheme(ctx.club).tagline && <p className="mast-tagline">{clubTheme(ctx.club).tagline}</p>}
        </div>
        {ctx && (
          <a href="#preferences" className="mast-emblem" title="Club look" onClick={(e) => { if (ctx.me.role === 'president') { e.preventDefault(); go('preferences', { tab: 'look' }); } }}>
            <Emblem id={clubTheme(ctx.club).id} size={118} />
          </a>
        )}
      </div>
      <nav className="mast-tabs" aria-label="Main">
        {nav.map((n) => (
          <a key={n.id} href={`#${n.id}`} className={cx('mtab', `t-${n.tone || 'ink'}`, route === n.id && 'is-active')} aria-current={route === n.id ? 'page' : undefined}>
            <Icon name={n.icon} size={16} />
            <span>{n.label}</span>
            {n.id === 'attendance' && live && <i className="rail-live" title="Check-in is open" />}
          </a>
        ))}
        <a href="#preferences" className={cx('mtab t-ink', route === 'preferences' && 'is-active')} aria-current={route === 'preferences' ? 'page' : undefined}>
          <Icon name="prefs" size={16} />
          <span>Prefs</span>
        </a>
      </nav>
    </header>
  );
}

const TICK_TEXT = (a, m) => `${m?.name || 'Someone'} ${a.text}`;
function Ticker() {
  const s = useStore();
  const ctx = currentContext(s);
  if (!ctx) return null;
  const items = s.activity.filter((a) => a.clubId === ctx.club.id).slice(0, 12);
  if (items.length < 2) return null;
  const line = items.map((a) => ({ id: a.id, text: TICK_TEXT(a, s.members.find((m) => m.id === a.memberId)) }));
  return (
    <div className="ticker" aria-label="Latest club activity">
      <span className="ticker-label">Latest</span>
      <div className="ticker-track">
        <div className="ticker-run" style={{ '--n': line.length }}>
          {[0, 1].map((k) => (
            <span key={k} className="ticker-set" aria-hidden={k === 1 || undefined}>
              {line.map((l) => (
                <span key={l.id + k} className="ticker-item">
                  {l.text}
                  <i>✶</i>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AppShell({ route, children }) {
  const [cmd, setCmd] = useState(false);
  const shellState = useStore();
  const shellCtx = currentContext(shellState);
  const theme = shellCtx ? clubTheme(shellCtx.club) : null;
  useEffect(() => {
    const h = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmd((c) => !c);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  return (
    <div className={cx('app app-zine desk', theme && `theme-${theme.id}`)} style={theme ? motifVars(theme.id) : undefined}>
      {theme && (
        <div className="desk-mark" key={theme.id} aria-hidden="true">
          <Emblem id={theme.id} size={460} />
        </div>
      )}
      <div className="sheet-page">
        <Masthead route={route} onSearch={() => setCmd(true)} />
        <Ticker />
        <main className="page" key={route} id="main">
          {children}
        </main>
      </div>
      <MobileTabs route={route} />
      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
    </div>
  );
}

/** Page header: title on the left, actions on the right; never a void beside the title. */
export function PageHead({ title, sub, children, eyebrow }) {
  return (
    <div className="phead">
      <div className="phead-text">
        {eyebrow && <div className="phead-eyebrow">{eyebrow}</div>}
        <h1 className="t-title">{title}</h1>
        {sub && <p className="phead-sub">{sub}</p>}
      </div>
      {children && <div className="phead-actions">{children}</div>}
    </div>
  );
}

export function NoAccess({ what }) {
  return (
    <div className="noaccess">
      <Icon name="shield" size={22} />
      <div>
        <p className="t-section">Officers only</p>
        <p className="t-small">{what} is available to club officers. Ask your president if you need access.</p>
      </div>
    </div>
  );
}

export { Pill };
