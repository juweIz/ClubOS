import { useState } from 'react';
import { actions } from '../lib/store.js';
import { Logo } from '../ui/Signature.jsx';
import { Crowd, FIGURES } from '../ui/People.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Button, Field } from '../ui/kit.jsx';
import { go } from '../lib/router.js';
import { cx } from '../lib/util.js';

function AuthArt() {
  return (
    <aside className="auth-art" aria-hidden="true">
      <div className="auth-art-inner">
        <p className="auth-art-kicker">Your club, in one place</p>
        <p className="auth-art-line">See who’s coming, who showed up, and who’s new. Hover to say hi.</p>
        <div className="auth-art-crowd">
          <Crowd names={FIGURES.slice(0, 11)} height={92} anonymous />
        </div>
        <ul className="auth-art-list">
          <li>Schedule meetings and collect RSVPs</li>
          <li>Check people in with a code that changes every 30 seconds</li>
          <li>Hand the club to next year’s officers with nothing lost</li>
        </ul>
      </div>
    </aside>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input id={id} className="input" type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete} />
      <button type="button" className="pw-toggle" onClick={() => setShow((x) => !x)} aria-label={show ? 'Hide password' : 'Show password'}>
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

export function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !pw) return setErr('Enter your email and password.');
    setBusy(true);
    const r = await actions.login(email, pw);
    setBusy(false);
    if (r.error) return setErr(r.error);
    go('dashboard');
  };
  return (
    <div className="auth">
      <div className="auth-side">
        <a href="#home" className="auth-logo">
          <Logo size={30} word />
        </a>
        <form className="auth-form" onSubmit={submit} noValidate>
          <h1 className="t-display">Welcome back.</h1>
          <p className="auth-sub">Sign in to run your club.</p>
          <Field label="Email">
            {(id) => <input id={id} className="input" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} autoFocus />}
          </Field>
          <Field label="Password">{(id) => <PasswordInput id={id} value={pw} onChange={(e) => { setPw(e.target.value); setErr(''); }} autoComplete="current-password" />}</Field>
          {err && (
            <p className="auth-err" role="alert">
              {err}
            </p>
          )}
          <Button variant="primary" size="lg" type="submit" loading={busy} className="auth-btn">
            Sign in
          </Button>
          <p className="auth-switch">
            New to ClubOS? <a href="#signup">Create an account</a>
          </p>
        </form>
        <p className="auth-foot">This copy stores accounts and club data in your browser only.</p>
      </div>
      <AuthArt />
    </div>
  );
}

export function Signup() {
  const [f, setF] = useState({ name: '', email: '', pw: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const strength = Math.min(4, (f.pw.length >= 8) + (f.pw.length >= 12) + /[0-9]/.test(f.pw) + (/[^A-Za-z0-9]/.test(f.pw) || /[A-Z]/.test(f.pw)));
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter your full name.';
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) er.email = 'Enter a valid email address.';
    if (f.pw.length < 8) er.pw = 'Use at least 8 characters.';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const r = await actions.signup({ name: f.name, email: f.email, password: f.pw });
    setBusy(false);
    if (r.error) return setErr({ email: r.error });
    go('onboarding');
  };
  return (
    <div className="auth">
      <div className="auth-side">
        <a href="#home" className="auth-logo">
          <Logo size={30} word />
        </a>
        <form className="auth-form" onSubmit={submit} noValidate>
          <h1 className="t-display">Create your account.</h1>
          <p className="auth-sub">Then start a club or join one with an invite code.</p>
          <Field label="Full name" error={err.name}>
            {(id) => <input id={id} className="input" autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus />}
          </Field>
          <Field label="School email" error={err.email}>
            {(id) => <input id={id} className="input" type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />}
          </Field>
          <Field label="Password" error={err.pw}>
            {(id) => (
              <>
                <PasswordInput id={id} value={f.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} autoComplete="new-password" />
                <div className="pw-meter" aria-hidden="true">
                  {[0, 1, 2, 3].map((i) => (
                    <i key={i} className={cx(i < strength && `on s${strength}`)} />
                  ))}
                </div>
              </>
            )}
          </Field>
          <Button variant="primary" size="lg" type="submit" loading={busy} className="auth-btn">
            Create account
          </Button>
          <p className="auth-switch">
            Already have an account? <a href="#login">Sign in</a>
          </p>
        </form>
        <p className="auth-foot">This copy stores accounts and club data in your browser only.</p>
      </div>
      <AuthArt />
    </div>
  );
}
