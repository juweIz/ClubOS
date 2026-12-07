import { useEffect, useState } from 'react';

export const PUBLIC = ['home', 'login', 'signup'];
export const APP = ['dashboard', 'clubs', 'members', 'attendance', 'events', 'announcements', 'handoff', 'reports', 'preferences', 'onboarding', 'kiosk'];

const read = () => {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace(/^#/, '');
  return [...PUBLIC, ...APP].includes(h) ? h : 'home';
};

let intent = null;
/** Navigate to a route, optionally handing the destination page a one-time intent. */
export function go(route, data = null) {
  intent = data ? { route, ...data } : null;
  if (location.hash.replace(/^#/, '') === route) {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = route;
  }
}
export function takeIntent(route) {
  if (intent && intent.route === route) {
    const i = intent;
    intent = null;
    return i;
  }
  return null;
}

export function useRoute() {
  const [r, setR] = useState(read);
  useEffect(() => {
    const h = () => {
      setR(read());
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return r;
}

export const NAV = [
  { id: 'dashboard', label: 'Home', title: 'Dashboard', icon: 'dashboard', tone: 'tomato' },
  { id: 'events', label: 'Events', icon: 'events', tone: 'sun' },
  { id: 'attendance', label: 'Check-in', title: 'Attendance', icon: 'attendance', tone: 'teal' },
  { id: 'members', label: 'Members', icon: 'members', tone: 'berry' },
  { id: 'announcements', label: 'News', title: 'Announcements', icon: 'announce', tone: 'sky' },
  { id: 'handoff', label: 'Handoff', title: 'Leadership handoff', icon: 'handoff', tone: 'tomato' },
  { id: 'reports', label: 'Reports', icon: 'reports', tone: 'teal' },
  { id: 'clubs', label: 'Clubs', title: 'My clubs', icon: 'clubs', tone: 'sun' },
];
