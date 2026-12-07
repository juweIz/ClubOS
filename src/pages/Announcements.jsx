import { useEffect, useRef, useState } from 'react';
import { useStore, actions, currentContext, can, isOfficer, memberById, clubMembers } from '../lib/store.js';
import { Avatar } from '../ui/Signature.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Menu, IconButton, Empty, Segmented, useToast, Pill, Switch } from '../ui/kit.jsx';
import { PageHead, roleLabel } from '../shell/Shell.jsx';
import { takeIntent } from '../lib/router.js';
import { ago, fMDY, fTime, pct, cx } from '../lib/util.js';

export default function Announcements() {
  const s = useStore();
  const toast = useToast();
  const { club, me } = currentContext(s);
  const officer = isOfficer(me);
  const canPost = can(me, 'post');
  const [filter, setFilter] = useState('all');
  const [composing, setComposing] = useState(false);
  const [focus, setFocus] = useState(null);

  useEffect(() => {
    const i = takeIntent('announcements');
    if (i?.open === 'new' && canPost) setComposing(true);
    if (i?.select) setFocus(i.select);
  }, []); // eslint-disable-line
  useEffect(() => {
    if (focus) setTimeout(() => document.getElementById(`post-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  }, [focus]);

  const total = clubMembers(s, club.id).length;
  const visible = s.posts.filter((p) => p.clubId === club.id && (officer || p.audience === 'all')).sort((a, b) => b.at.localeCompare(a.at));
  const unread = visible.filter((p) => !p.reads.includes(me.id));
  const list = filter === 'unread' ? unread : filter === 'officers' ? visible.filter((p) => p.audience === 'officers') : visible;
  const lead = filter === 'all' ? list.find((p) => p.pinned) : null;
  const rest = list.filter((p) => p !== lead);

  const remove = (p) => {
    const removed = actions.deletePost(p.id);
    toast('Announcement deleted', { action: { label: 'Undo', onClick: () => actions.restorePost(removed) } });
  };

  return (
    <div className="news">
      <PageHead title="Announcements" sub={unread.length ? `${unread.length} you haven’t read yet.` : 'You’re all caught up.'}>
        <Segmented
          value={filter}
          onChange={setFilter}
          label="Filter"
          options={[
            { value: 'all', label: 'All', count: visible.length },
            { value: 'unread', label: 'Unread', count: unread.length },
            ...(officer ? [{ value: 'officers', label: 'Officers' }] : []),
          ]}
        />
        {unread.length > 0 && (
          <Button
            variant="ghost"
            icon="check"
            onClick={() => {
              unread.forEach((p) => actions.markRead(p.id));
              toast('Marked all as read');
            }}
          >
            Mark all read
          </Button>
        )}
      </PageHead>

      <div className="news-cols">
        <div className="news-main">
          {canPost && <Composer open={composing} setOpen={setComposing} club={club} />}

          {lead && <Post p={lead} s={s} me={me} total={total} lead onDelete={remove} canPost={canPost} focus={focus === lead.id} />}

          {rest.length === 0 && !lead ? (
            <Empty title={filter === 'unread' ? 'Nothing unread' : 'No announcements yet'}>
              {filter === 'unread' ? 'New posts from your officers will land here.' : canPost ? 'Post the first one above. Members see it on their dashboard.' : 'Your officers haven’t posted anything yet.'}
            </Empty>
          ) : (
            <ol className="news-list">
              {rest.map((p) => (
                <li key={p.id}>
                  <Post p={p} s={s} me={me} total={total} onDelete={remove} canPost={canPost} focus={focus === p.id} />
                </li>
              ))}
            </ol>
          )}
        </div>
        <aside className="news-side" aria-label="Headlines">
          <p className="t-label">In this feed</p>
          <ol className="news-index">
            {visible.map((p) => (
              <li key={p.id}>
                <button type="button" className={cx('ni', !p.reads.includes(me.id) && 'is-unread')} onClick={() => { setFilter('all'); setFocus(null); setTimeout(() => setFocus(p.id), 10); }}>
                  <span className="ni-title">{p.title}</span>
                  <span className="ni-meta">
                    {p.pinned ? 'Pinned · ' : ''}
                    {ago(p.at)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="news-reach">
            <p className="t-label">Average reach</p>
            <span className="t-figure">{visible.length ? pct(visible.reduce((a, p) => a + p.reads.length, 0) / visible.length, total) : 0}%</span>
            <p className="t-small">of members open a typical announcement.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function Composer({ open, setOpen, club }) {
  const toast = useToast();
  const [f, setF] = useState({ title: '', body: '', audience: 'all', pinned: false });
  const [err, setErr] = useState('');
  const titleRef = useRef(null);
  useEffect(() => {
    if (open) setTimeout(() => titleRef.current?.focus(), 60);
  }, [open]);
  const submit = (e) => {
    e.preventDefault();
    if (!f.title.trim() || !f.body.trim()) return setErr('Add a headline and a message.');
    actions.createPost(club.id, f);
    toast(f.audience === 'officers' ? 'Posted to officers' : `Posted to everyone in ${club.short}`);
    setF({ title: '', body: '', audience: 'all', pinned: false });
    setErr('');
    setOpen(false);
  };
  if (!open)
    return (
      <button type="button" className="compose-closed" onClick={() => setOpen(true)}>
        <Icon name="edit" size={18} />
        <span>Write an announcement</span>
        <span className="compose-hint">Members see it on their dashboard</span>
      </button>
    );
  return (
    <form className="compose" onSubmit={submit}>
      <input ref={titleRef} className="compose-title" placeholder="Headline" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Headline" maxLength={120} />
      <textarea className="compose-body" placeholder="What do members need to know?" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} aria-label="Message" rows={4} />
      {err && <p className="field-error">{err}</p>}
      <div className="compose-foot">
        <Segmented
          size="sm"
          value={f.audience}
          onChange={(v) => setF({ ...f, audience: v })}
          label="Audience"
          options={[
            { value: 'all', label: 'Everyone' },
            { value: 'officers', label: 'Officers only' },
          ]}
        />
        <label className="compose-pin">
          <input type="checkbox" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} />
          <Icon name="pin" size={15} /> Pin to top
        </label>
        <span className="compose-actions">
          <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="sm" type="submit">
            Post
          </Button>
        </span>
      </div>
    </form>
  );
}

function Post({ p, s, me, total, lead, onDelete, canPost, focus }) {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(lead || focus);
  const author = memberById(s, p.authorId);
  const read = p.reads.includes(me.id);
  const long = p.body.length > 220;
  useEffect(() => {
    if (read || !ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          const t = setTimeout(() => actions.markRead(p.id), 1200);
          e.target._t = t;
        } else clearTimeout(e.target._t);
      },
      { threshold: 0.6 },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [read, p.id]);
  return (
    <article ref={ref} id={`post-${p.id}`} className={cx('post', lead && 'post-lead', !read && 'is-unread', focus && 'is-focus')}>
      <header className="post-head">
        <Avatar name={author?.name || 'Former officer'} size={lead ? 36 : 32} />
        <span className="post-by">
          <b>{author?.name || 'Former officer'}</b>
          <span>
            {author ? roleLabel(author) : ''} · <time title={`${fMDY(p.at)} ${fTime(p.at)}`}>{ago(p.at)}</time>
          </span>
        </span>
        <span className="post-tags">
          {p.pinned && (
            <Pill tone="forest">
              <Icon name="pin" size={12} /> Pinned
            </Pill>
          )}
          {p.audience === 'officers' && <Pill tone="outline">Officers only</Pill>}
          {!read && <i className="unread-dot" title="Unread" />}
        </span>
        {canPost && (
          <Menu
            align="end"
            trigger={({ toggle, props }) => <IconButton icon="more" label="Post options" onClick={toggle} {...props} />}
            items={[
              { label: p.pinned ? 'Unpin' : 'Pin to top', icon: 'pin', onSelect: () => actions.updatePost(p.id, { pinned: !p.pinned }) },
              { label: p.audience === 'all' ? 'Limit to officers' : 'Share with everyone', icon: 'members', onSelect: () => actions.updatePost(p.id, { audience: p.audience === 'all' ? 'officers' : 'all' }) },
              { divider: true },
              { label: 'Delete', icon: 'trash', danger: true, onSelect: () => onDelete(p) },
            ]}
          />
        )}
      </header>
      <h2 className="post-title">{p.title}</h2>
      <p className={cx('post-body', !expanded && long && 'is-clamped')}>{p.body}</p>
      {long && !expanded && (
        <button type="button" className="link post-more" onClick={() => { setExpanded(true); actions.markRead(p.id); }}>
          Read more <Icon name="chevDown" size={14} />
        </button>
      )}
      <footer className="post-foot">
        <span className="seen">
          <span className="seen-bar">
            <i style={{ width: `${pct(p.reads.length, total)}%` }} />
          </span>
          <span>
            Seen by <b className="num">{p.reads.length}</b> of {total}
          </span>
        </span>
      </footer>
    </article>
  );
}
