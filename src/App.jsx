import { useEffect } from 'react';
import { useRoute, go, PUBLIC } from './lib/router.js';
import { useStore, currentUser, myClubs, userPrefs } from './lib/store.js';
import { ToastProvider } from './ui/kit.jsx';
import { AppShell } from './shell/Shell.jsx';
import Landing from './pages/Landing.jsx';
import { Login, Signup } from './pages/Auth.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Clubs from './pages/Clubs.jsx';
import Members from './pages/Members.jsx';
import Attendance, { Kiosk } from './pages/Attendance.jsx';
import Events from './pages/Events.jsx';
import Announcements from './pages/Announcements.jsx';
import Handoff from './pages/Handoff.jsx';
import Reports from './pages/Reports.jsx';
import Preferences from './pages/Preferences.jsx';

const PAGES = { dashboard: Dashboard, clubs: Clubs, members: Members, attendance: Attendance, events: Events, announcements: Announcements, handoff: Handoff, reports: Reports, preferences: Preferences };
const TITLES = { home: 'ClubOS', login: 'Sign in', signup: 'Create account', onboarding: 'Welcome', dashboard: 'Dashboard', clubs: 'My clubs', members: 'Members', attendance: 'Attendance', events: 'Events', announcements: 'Announcements', handoff: 'Leadership handoff', reports: 'Reports', preferences: 'Preferences', kiosk: 'Check-in' };

export default function App() {
  const route = useRoute();
  const s = useStore();
  const user = currentUser(s);
  const prefs = userPrefs(s);
  const hasClubs = myClubs(s).length > 0;

  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'light' || prefs.theme === 'dark') root.dataset.theme = prefs.theme;
    else if (root.dataset.themeOwner === 'clubos') delete root.dataset.theme;
    if (prefs.theme === 'light' || prefs.theme === 'dark') root.dataset.themeOwner = 'clubos';
    if (prefs.motion === 'reduced') root.dataset.motion = 'reduced';
    else delete root.dataset.motion;
  }, [prefs.theme, prefs.motion]);

  useEffect(() => {
    document.title = route === 'home' ? 'ClubOS' : `${TITLES[route] || 'ClubOS'} · ClubOS`;
    window.scrollTo({ top: 0 });
  }, [route]);

  // Guards
  let target = route;
  if (!PUBLIC.includes(route) && !user) target = 'login';
  else if (user && (route === 'login' || route === 'signup')) target = 'dashboard';
  if (user && !PUBLIC.includes(target) && target !== 'onboarding' && (!user.onboarded || !hasClubs)) target = 'onboarding';
  if (user && target === 'onboarding' && user.onboarded && hasClubs) target = 'dashboard';

  useEffect(() => {
    if (target !== route) go(target);
  }, [target, route]);

  let view;
  if (target === 'home') view = <Landing />;
  else if (target === 'login') view = <Login />;
  else if (target === 'signup') view = <Signup />;
  else if (target === 'onboarding') view = <Onboarding />;
  else if (target === 'kiosk') view = <Kiosk />;
  else {
    const Page = PAGES[target] || Dashboard;
    view = (
      <AppShell route={target}>
        <Page />
      </AppShell>
    );
  }
  return <ToastProvider>{view}</ToastProvider>;
}
