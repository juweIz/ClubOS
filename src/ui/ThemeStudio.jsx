import { useEffect, useRef, useState } from 'react';
import { THEMES, themeById, clubTheme, defaultClubTheme, designWithAI, motifVars } from '../lib/themes.js';
import { actions } from '../lib/store.js';
import { Emblem } from './Emblems.jsx';
import { Icon } from './Icon.jsx';
import { Button, Field, useToast, Loader } from './kit.jsx';
import { cx } from '../lib/util.js';

/** Live preview of how a club looks in a theme. */
export function ThemePreview({ club, theme, compact }) {
  const th = themeById(theme.id);
  return (
    <div className={cx('tprev', `theme-${th.id}`, compact && 'tprev-compact')} style={motifVars(th.id)}>
      <div className="tprev-plate">
        <div className="tprev-text">
          <span className="tprev-kind">{th.name}</span>
          <span className="tprev-name">{club.name}</span>
          {theme.tagline && <span className="tprev-tag">{theme.tagline}</span>}
        </div>
        <Emblem id={th.id} size={compact ? 92 : 132} className="tprev-emblem" />
      </div>
      <div className="tprev-hero">
        <span className="tprev-kicker">Next {theme.meeting.toLowerCase()}</span>
        <span className="tprev-when">Thursday, 6:30 pm</span>
        <span className="tprev-who">Who’s coming: your {theme.members}</span>
      </div>
    </div>
  );
}

export default function ThemeStudio({ club, autoRun = false, onSaved, saveLabel = 'Use this look' }) {
  const toast = useToast();
  const [about, setAbout] = useState(club.about || club.description || '');
  const [draft, setDraft] = useState(() => {
    const t = clubTheme(club);
    return { id: t.id, meeting: t.meeting, members: t.members, member: t.member, tagline: t.tagline, source: t.source };
  });
  const [status, setStatus] = useState('idle');
  const [note, setNote] = useState('');
  const ran = useRef(false);

  // Apply a look to the club right away, so the whole page changes as you pick.
  const apply = (next, quiet) => {
    setDraft(next);
    actions.updateClub(club.id, { theme: next, about: about.trim() });
    if (!quiet) toast(`Look changed to ${themeById(next.id).name}`);
  };

  const design = async () => {
    const text = about.trim() || club.name;
    setStatus('thinking');
    setNote('');
    try {
      const r = await designWithAI({ name: club.name, about: text });
      if (!r) {
        const d = defaultClubTheme(`${club.name} ${text}`);
        apply(d, true);
        setStatus('done');
        setNote(`Matched from your description: ${themeById(d.id).name}. AI design is available when ClubOS is opened in Claude.`);
        return;
      }
      apply(r, true);
      setStatus('done');
      setNote(r.reason || `Claude picked ${themeById(r.id).name}.`);
    } catch (e) {
      const d = defaultClubTheme(`${club.name} ${text}`);
      apply(d, true);
      setStatus('error');
      setNote(e.message);
    }
  };

  useEffect(() => {
    if (autoRun && !ran.current) {
      ran.current = true;
      design();
    }
  }, []); // eslint-disable-line

  const pick = (id) => {
    const th = themeById(id);
    apply({ id, meeting: th.meeting, members: th.members, member: th.member, tagline: th.tagline, source: 'manual' });
    setNote(`${th.name} applied. The whole club page now uses it.`);
    setStatus('idle');
  };

  const save = () => {
    actions.updateClub(club.id, { theme: { ...draft, meeting: draft.meeting.trim() || 'Meeting', members: draft.members.trim() || 'members', member: draft.member.trim() || 'member' }, about: about.trim() });
    toast('Saved');
    onSaved?.();
  };

  return (
    <div className="studio">
      <div className="studio-preview">
        <ThemePreview club={club} theme={draft} />
        <p className={cx('studio-note', status === 'error' && 'is-error')} role="status" aria-live="polite">
          {status === 'thinking' ? (
            <span className="studio-thinking">
              <Loader label="Designing" /> Claude is reading about your club and designing its look…
            </span>
          ) : (
            note && (
              <>
                {draft.source === 'ai' && <Icon name="spark" size={15} />} {note}
              </>
            )
          )}
        </p>
      </div>
      <div className="studio-controls">
        <Field label="What’s your club about?" hint="A sentence or two in your own words. Claude uses it to pick a design and write your club’s wording.">
          {(id) => <textarea id={id} className="textarea studio-about" value={about} onChange={(e) => setAbout(e.target.value)} placeholder="e.g. Weekly chess for all levels, we play in tournaments twice a term" maxLength={400} />}
        </Field>
        <Button variant="accent" icon="spark" onClick={design} loading={status === 'thinking'}>
          {status === 'done' || status === 'error' ? 'Design it again' : 'Design my club with AI'}
        </Button>

        <div className="studio-themes">
          <p className="t-label">Or pick a look</p>
          <div className="studio-grid" role="radiogroup" aria-label="Club look">
            {THEMES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={draft.id === t.id} className={cx('studio-opt', draft.id === t.id && 'is-on')} onClick={() => pick(t.id)} title={t.blurb}>
                <Emblem id={t.id} size={40} />
                <span>{t.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid">
          <Field label="A meeting is called">{(id) => <input id={id} className="input" value={draft.meeting} maxLength={28} onChange={(e) => setDraft({ ...draft, meeting: e.target.value })} />}</Field>
          <Field label="Members are called">{(id) => <input id={id} className="input" value={draft.members} maxLength={20} onChange={(e) => setDraft({ ...draft, members: e.target.value })} />}</Field>
          <Field label="Tagline" optional className="span-2">
            {(id) => <input id={id} className="input" value={draft.tagline} maxLength={70} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} />}
          </Field>
        </div>
        <div className="form-actions">
          <Button variant="primary" onClick={save} disabled={status === 'thinking'}>
            {saveLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
