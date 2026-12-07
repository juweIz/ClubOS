import { useState } from 'react';
import { useStore, actions, currentUser, myClubs } from '../lib/store.js';
import { Logo, Crest } from '../ui/Signature.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Field } from '../ui/kit.jsx';
import { ClubForm, meetLabel } from './Clubs.jsx';
import ThemeStudio from '../ui/ThemeStudio.jsx';
import { clubTheme, motifVars } from '../lib/themes.js';
import { go } from '../lib/router.js';
import { cx } from '../lib/util.js';

const STEPS = ['Your path', 'Your club', 'Its look', 'Ready'];

export default function Onboarding() {
  const s = useStore();
  const user = currentUser(s);
  const clubs = myClubs(s);
  const [step, setStep] = useState(clubs.length ? 3 : 0);
  const [path, setPath] = useState(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');

  const join = (e) => {
    e.preventDefault();
    const r = actions.joinClub(code);
    if (r.error) return setErr(r.error);
    setStep(3);
  };
  const finish = () => {
    actions.completeOnboarding();
    go('dashboard');
  };
  const latest = clubs[clubs.length - 1];

  return (
    <div className="onb">
      <aside className="onb-side">
        <Logo size={34} word className="onb-logo" />
        <ol className="onb-steps">
          {STEPS.map((label, i) => (
            <li key={label} className={cx(i < step && 'is-done', i === step && 'is-on')}>
              <span className="onb-tick" />
              <span>{label}</span>
            </li>
          ))}
        </ol>
        <p className="onb-note">Signed in as {user.email}</p>
      </aside>
      <main className={cx('onb-main', step === 2 && latest && `onb-themed theme-${clubTheme(latest.club).id}`)} style={step === 2 && latest ? motifVars(clubTheme(latest.club).id) : undefined}>
        <div className={step === 2 ? 'onb-panel onb-panel-wide' : 'onb-panel'} key={step}>
          {step === 0 && (
            <>
              <p className="onb-kicker">Welcome, {user.name.split(' ')[0]}</p>
              <h1 className="t-display">How are you using ClubOS?</h1>
              <div className="onb-paths">
                <button type="button" className={cx('onb-path', path === 'create' && 'is-on')} onClick={() => setPath('create')} aria-pressed={path === 'create'}>
                  <span className="onb-path-icon">
                    <Icon name="clubs" size={24} />
                  </span>
                  <span className="onb-path-title">I run a club</span>
                  <span className="onb-path-sub">Set up your club, then invite members, schedule meetings and take attendance.</span>
                </button>
                <button type="button" className={cx('onb-path', path === 'join' && 'is-on')} onClick={() => setPath('join')} aria-pressed={path === 'join'}>
                  <span className="onb-path-icon">
                    <Icon name="link" size={24} />
                  </span>
                  <span className="onb-path-title">I’m joining a club</span>
                  <span className="onb-path-sub">Use the invite code an officer gave you. You’ll see events, news and your attendance.</span>
                </button>
              </div>
              <div className="onb-actions">
                <Button variant="primary" size="lg" iconRight="arrowRight" disabled={!path} onClick={() => setStep(1)}>
                  Continue
                </Button>
              </div>
            </>
          )}
          {step === 1 && path === 'create' && (
            <>
              <button type="button" className="link onb-back" onClick={() => setStep(0)}>
                <Icon name="chevLeft" size={15} /> Back
              </button>
              <h1 className="t-display">Tell us about your club.</h1>
              <p className="onb-sub">You can change any of this later in Preferences.</p>
              <ClubForm submitLabel="Create club" compact onDone={() => setStep(2)} />
            </>
          )}
          {step === 1 && path === 'join' && (
            <>
              <button type="button" className="link onb-back" onClick={() => setStep(0)}>
                <Icon name="chevLeft" size={15} /> Back
              </button>
              <h1 className="t-display">Enter your invite code.</h1>
              <p className="onb-sub">It looks like ABC-1234. Your club’s officers can find it on their Members page.</p>
              <form className="onb-join" onSubmit={join}>
                <Field label="Invite code" error={err}>
                  {(id) => <input id={id} className="input input-code" value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(''); }} placeholder="ABC-1234" autoFocus autoComplete="off" />}
                </Field>
                <Button variant="primary" size="lg" type="submit" disabled={!code.trim()}>
                  Join club
                </Button>
              </form>
            </>
          )}
          {step === 2 && latest && (
            <>
              <p className="onb-kicker">Its look</p>
              <h1 className="t-display">Let’s design {latest.club.name}.</h1>
              <p className="onb-sub">Claude reads what your club is about and picks a design: its background, emblem and wording. Change anything you like.</p>
              <ThemeStudio club={latest.club} autoRun saveLabel="Use this look" onSaved={() => setStep(3)} />
              <button type="button" className="link onb-skip" onClick={() => setStep(3)}>
                Skip for now
              </button>
            </>
          )}
          {step === 3 && latest && (
            <>
              <div className="onb-done">
                <Crest club={latest.club} size={64} />
              </div>
              <h1 className="t-display">{latest.me.role === 'president' ? `${latest.club.name} is ready.` : `You’re in ${latest.club.name}.`}</h1>
              <p className="onb-sub">
                {latest.me.role === 'president'
                  ? `Share invite code ${latest.club.invite} with your members. Your first meeting will be ${meetLabel(latest.club)}.`
                  : `They meet ${meetLabel(latest.club)} in ${latest.club.meets.room}. Check in with the code shown at each meeting.`}
              </p>
              <div className="onb-actions">
                <Button variant="primary" size="lg" iconRight="arrowRight" onClick={finish}>
                  Go to your dashboard
                </Button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
