/*
  Club themes: every club gets a visual world based on what it is about.
  Claude reads the club's own description and picks a theme from this library,
  then writes the club's wording. Without AI, a keyword matcher picks the theme.
  All themes stay inside the ClubOS palette: cloud blue, navy and white.
*/

const NAVY = '#14284b';
const CLOUD = '#a9d4f5';
const CLOUD3 = '#cfe6f8';

const svg = (w, h, body) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

/** Tileable background patterns. `ink` is the line colour, `fill` the soft fill. */
function pattern(id, ink, fill, o = 1) {
  const s = `stroke='${ink}' stroke-opacity='${0.5 * o}' fill='none' stroke-width='1.5' stroke-linecap='round'`;
  switch (id) {
    case 'chess':
      return svg(96, 96, `<rect width='48' height='48' fill='${fill}' fill-opacity='${0.9 * o}'/><rect x='48' y='48' width='48' height='48' fill='${fill}' fill-opacity='${0.9 * o}'/>`);
    case 'robotics':
      return svg(120, 120, `<g ${s}><path d='M0 30h40l10 10h30M60 0v20l10 10M120 90H90l-10-10H50l-10 10v30M20 120V80l-10-10'/><circle cx='80' cy='40' r='4'/><circle cx='50' cy='80' r='4'/><circle cx='10' cy='70' r='3'/><circle cx='70' cy='30' r='3'/></g>`);
    case 'coding':
      return svg(110, 80, `<g ${s}><path d='M18 20l-10 10 10 10M38 20l10 10-10 10M70 52l-6 20'/><path d='M80 58h22M80 66h14'/></g>`);
    case 'music':
      return svg(160, 90, `<g ${s}><path d='M0 20h160M0 30h160M0 40h160M0 50h160M0 60h160'/></g><g fill='${ink}' fill-opacity='${0.35 * o}'><ellipse cx='40' cy='50' rx='6' ry='4.5' transform='rotate(-20 40 50)'/><ellipse cx='110' cy='35' rx='6' ry='4.5' transform='rotate(-20 110 35)'/></g><g ${s}><path d='M45.5 48V18M115.5 33V6l14 6'/></g>`);
    case 'arts':
      return svg(140, 140, `<g fill='${fill}' fill-opacity='${0.95 * o}'><circle cx='30' cy='30' r='14'/><circle cx='100' cy='70' r='20'/><circle cx='40' cy='110' r='9'/></g><g ${s}><path d='M60 20c20 10 30 0 50 10M10 70c15-10 25 10 40 0M80 120c10-8 30-4 40-14'/></g>`);
    case 'theater':
      return svg(60, 120, `<path d='M0 0h30c-6 30-6 90 0 120H0z' fill='${fill}' fill-opacity='${0.9 * o}'/><g ${s}><path d='M30 0c-6 30-6 90 0 120M45 0c-4 30-4 90 0 120'/></g>`);
    case 'sports':
      return svg(120, 120, `<g ${s}><circle cx='60' cy='60' r='22'/><path d='M60 0v120M0 60h18M102 60h18'/></g><rect x='0' y='0' width='120' height='120' fill='none' stroke='${ink}' stroke-opacity='${0.25 * o}' stroke-width='2'/>`);
    case 'debate':
      return svg(130, 110, `<g ${s}><path d='M14 16h44a6 6 0 0 1 6 6v20a6 6 0 0 1-6 6H34l-10 9v-9H14a6 6 0 0 1-6-6V22a6 6 0 0 1 6-6z'/><path d='M76 62h40a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6h-8v8l-9-8H76a6 6 0 0 1-6-6V68a6 6 0 0 1 6-6z'/></g>`);
    case 'science':
      return svg(104, 90, `<g ${s}><path d='M26 0l26 15v30L26 60 0 45V15zM78 45l26 15v30M52 45l26-15 26 15M26 60v30'/></g><circle cx='26' cy='30' r='4' fill='${ink}' fill-opacity='${0.3 * o}'/>`);
    case 'books':
      return svg(120, 36, `<g ${s}><path d='M0 34h120'/></g><path d='M24 0v36' stroke='${ink}' stroke-opacity='${0.3 * o}' stroke-width='1.5'/>`);
    case 'gaming':
      return svg(96, 96, `<g fill='${fill}' fill-opacity='${0.95 * o}'><rect x='8' y='8' width='16' height='16'/><rect x='24' y='24' width='16' height='16'/><rect x='64' y='56' width='16' height='16'/><rect x='48' y='72' width='16' height='16'/></g><g ${s}><rect x='64' y='8' width='16' height='16'/></g>`);
    case 'nature':
      return svg(120, 120, `<g ${s}><path d='M30 50c0-22 18-32 34-32 0 22-14 34-34 32zM30 50l22-20'/><path d='M84 102c-14-4-20-18-16-30 14 2 22 16 16 30zM84 102l-10-22'/></g>`);
    case 'film':
      return svg(80, 120, `<rect x='0' y='0' width='80' height='120' fill='none'/><g fill='${fill}' fill-opacity='${0.95 * o}'><rect x='6' y='8' width='10' height='14' rx='2'/><rect x='6' y='38' width='10' height='14' rx='2'/><rect x='6' y='68' width='10' height='14' rx='2'/><rect x='6' y='98' width='10' height='14' rx='2'/></g><path d='M22 0v120' stroke='${ink}' stroke-opacity='${0.35 * o}' stroke-width='1.5'/>`);
    case 'space':
      return svg(140, 140, `<g fill='${ink}' fill-opacity='${0.45 * o}'><circle cx='20' cy='24' r='1.6'/><circle cx='90' cy='14' r='1.2'/><circle cx='120' cy='70' r='1.8'/><circle cx='50' cy='96' r='1.3'/><circle cx='12' cy='126' r='1.1'/></g><g ${s}><path d='M70 54v12M64 60h12M108 116v8M104 120h8'/><path d='M20 24l70-10M90 14l30 56' stroke-dasharray='3 5'/></g>`);
    case 'service':
      return svg(110, 100, `<g ${s}><path d='M30 70c-14-10-22-18-22-28a11 11 0 0 1 22-3 11 11 0 0 1 22 3c0 10-8 18-22 28z'/><path d='M70 30h28M84 16v28'/></g>`);
    case 'business':
      return svg(140, 100, `<g ${s}><path d='M0 80l30-20 26 12 34-34 24 10 26-20'/><path d='M0 98h140' stroke-opacity='${0.25 * o}'/></g>`);
    default:
      return svg(28, 28, `<circle cx='3' cy='3' r='1.6' fill='${ink}' fill-opacity='${0.35 * o}'/>`);
  }
}

export const THEMES = [
  { id: 'chess', name: 'Chess', blurb: 'Board games, strategy, tournaments', keys: ['chess', 'board game', 'go club', 'checkers', 'strategy game', 'scrabble'], meeting: 'Match night', members: 'players', member: 'player', tagline: 'Every move counts.' },
  { id: 'robotics', name: 'Robotics', blurb: 'Building robots, engineering, competitions', keys: ['robot', 'engineering', 'first tech', 'vex', 'drone', 'mechatronic', 'maker', 'hardware', 'electronics', 'arduino'], meeting: 'Build session', members: 'builders', member: 'builder', tagline: 'Built by us, bolt by bolt.' },
  { id: 'coding', name: 'Coding', blurb: 'Programming, hackathons, computer science, AI', keys: ['coding', 'code', 'programming', 'computer science', 'hack', 'developer', 'software', 'cyber', 'app dev', 'web dev', 'ai club', 'machine learning'], meeting: 'Hack night', members: 'devs', member: 'dev', tagline: 'Ship something every week.' },
  { id: 'music', name: 'Music', blurb: 'Bands, choir, orchestra, music production', keys: ['music', 'band', 'choir', 'orchestra', 'a cappella', 'acapella', 'jazz', 'guitar', 'piano', 'singing', 'dj', 'producer'], meeting: 'Rehearsal', members: 'musicians', member: 'musician', tagline: 'Play it loud, play it together.' },
  { id: 'arts', name: 'Art & Design', blurb: 'Drawing, painting, crafts, design', keys: ['art', 'paint', 'draw', 'design', 'craft', 'illustration', 'sketch', 'ceramic', 'pottery', 'anime', 'comic', 'fashion'], meeting: 'Studio session', members: 'artists', member: 'artist', tagline: 'Make a mess, make it good.' },
  { id: 'theater', name: 'Theatre', blurb: 'Drama, musicals, improv, performance', keys: ['theater', 'theatre', 'drama', 'improv', 'acting', 'musical', 'stage', 'play', 'comedy', 'performing'], meeting: 'Rehearsal', members: 'cast', member: 'cast member', tagline: 'Places, everyone.' },
  { id: 'sports', name: 'Sports', blurb: 'Teams, fitness, outdoor and intramural sports', keys: ['sport', 'soccer', 'football', 'basketball', 'volleyball', 'tennis', 'running', 'track', 'swim', 'climb', 'hiking', 'fitness', 'frisbee', 'baseball', 'rugby', 'cycling', 'martial', 'esports'], meeting: 'Practice', members: 'teammates', member: 'teammate', tagline: 'Show up, play hard.' },
  { id: 'debate', name: 'Debate & Speech', blurb: 'Debate, Model UN, public speaking, politics', keys: ['debate', 'model un', 'mun', 'speech', 'public speaking', 'forensics', 'mock trial', 'politic', 'law', 'toastmaster'], meeting: 'Practice round', members: 'debaters', member: 'debater', tagline: 'Make your case.' },
  { id: 'science', name: 'Science', blurb: 'Science, medicine, chemistry, biology, research', keys: ['science', 'chem', 'biology', 'physics', 'research', 'stem', 'medical', 'pre-med', 'premed', 'lab', 'neuro', 'health'], meeting: 'Lab meeting', members: 'scientists', member: 'scientist', tagline: 'Curious on purpose.' },
  { id: 'books', name: 'Books & Writing', blurb: 'Book clubs, writing, poetry, journalism', keys: ['book', 'read', 'writing', 'poetry', 'literature', 'journal', 'newspaper', 'magazine', 'zine', 'creative writing', 'library'], meeting: 'Reading circle', members: 'readers', member: 'reader', tagline: 'One more chapter.' },
  { id: 'gaming', name: 'Gaming', blurb: 'Video games, esports, tabletop RPGs', keys: ['gaming', 'video game', 'game dev', 'smash', 'minecraft', 'dungeons', 'd&d', 'tabletop', 'rpg', 'nintendo', 'league'], meeting: 'Game night', members: 'players', member: 'player', tagline: 'Press start.' },
  { id: 'nature', name: 'Nature & Environment', blurb: 'Environment, gardening, sustainability, outdoors', keys: ['environment', 'garden', 'sustainab', 'climate', 'green', 'nature', 'eco', 'plant', 'outdoor', 'animal', 'wildlife', 'farm'], meeting: 'Meetup', members: 'members', member: 'member', tagline: 'Leave it better than we found it.' },
  { id: 'film', name: 'Film & Media', blurb: 'Film, photography, video, podcasts, broadcasting', keys: ['film', 'movie', 'cinema', 'photo', 'video', 'podcast', 'media', 'broadcast', 'radio', 'animation', 'youtube'], meeting: 'Screening', members: 'crew', member: 'crew member', tagline: 'Rolling in three, two, one.' },
  { id: 'space', name: 'Space & Astronomy', blurb: 'Astronomy, aerospace, rocketry', keys: ['astronomy', 'space', 'rocket', 'aerospace', 'star', 'planet', 'telescope', 'nasa', 'astro'], meeting: 'Stargazing night', members: 'members', member: 'member', tagline: 'Look up.' },
  { id: 'service', name: 'Service & Community', blurb: 'Volunteering, charity, culture, community', keys: ['volunteer', 'service', 'charity', 'community', 'key club', 'red cross', 'habitat', 'culture', 'cultural', 'heritage', 'faith', 'awareness', 'mentor'], meeting: 'Meeting', members: 'members', member: 'member', tagline: 'Better together.' },
  { id: 'business', name: 'Business', blurb: 'Business, entrepreneurship, finance, marketing', keys: ['business', 'entrepreneur', 'finance', 'invest', 'econ', 'marketing', 'startup', 'deca', 'fbla', 'stock', 'consulting'], meeting: 'Meeting', members: 'members', member: 'member', tagline: 'Big ideas, real plans.' },
  { id: 'general', name: 'Classic', blurb: 'Anything else: the classic ClubOS look', keys: [], meeting: 'Meeting', members: 'members', member: 'member', tagline: '' },
];

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[THEMES.length - 1];

/** Keyword fallback when AI isn't available. */
export function guessTheme(text = '') {
  const t = ` ${text.toLowerCase()} `;
  let best = null;
  let score = 0;
  for (const th of THEMES) {
    const s = th.keys.reduce((n, k) => n + (t.includes(k) ? k.length : 0), 0);
    if (s > score) {
      score = s;
      best = th;
    }
  }
  return best || themeById('general');
}

export function defaultClubTheme(text, source = 'auto') {
  const th = guessTheme(text);
  return { id: th.id, tagline: th.tagline, meeting: th.meeting, members: th.members, member: th.member, source };
}

/** The resolved theme for a club, with wording filled in. */
export function clubTheme(club) {
  const base = club?.theme?.id ? themeById(club.theme.id) : guessTheme(`${club?.name || ''} ${club?.category || ''} ${club?.description || ''}`);
  const t = club?.theme || {};
  return {
    ...base,
    tagline: t.tagline ?? base.tagline,
    meeting: t.meeting || base.meeting,
    members: t.members || base.members,
    member: t.member || base.member,
    source: t.source || 'auto',
  };
}

export function motifVars(id) {
  return {
    '--motif': pattern(id, NAVY, CLOUD3, 1),
    '--motif-strong': pattern(id, NAVY, CLOUD, 1.4),
    '--motif-dark': pattern(id, '#ffffff', 'rgba(169,212,245,0.16)', 0.55),
  };
}

const clean = (v, max) => String(v || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);

/** Ask Claude to design the club. Returns null if AI isn't available here. */
export async function designWithAI({ name, about }) {
  let sample = null;
  try {
    if (typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function') {
      sample = await window.claude.use('sample');
    }
  } catch {
    sample = null;
  }
  if (!sample) return null;
  const catalog = THEMES.map((t) => `- ${t.id}: ${t.blurb}`).join('\n');
  const prompt = `You design the look of a student club's page in an app called ClubOS.
Pick the ONE theme from the catalog that best fits the club, then write short wording for it.

Club name: ${clean(name, 80)}
What the club is about, in the founder's words: ${clean(about, 400)}

Theme catalog (id: what it suits):
${catalog}

Reply with JSON only, no prose, exactly these keys:
{"theme": "<one id from the catalog>", "meeting": "<what this club calls a regular meeting, 1-3 words, Title Case, e.g. Match Night>", "members": "<plural word for members, lowercase, e.g. players>", "member": "<singular of that word>", "tagline": "<a short, warm, non-cheesy tagline for this specific club, max 8 words, no emoji>", "reason": "<one short sentence on why this theme fits>"}`;
  try {
    const out = await sample.json(prompt, { modelTier: 'quick' });
    const v = typeof out === 'string' ? JSON.parse(out) : out;
    if (!v || typeof v !== 'object') throw new Error('bad');
    const th = themeById(String(v.theme || '').toLowerCase());
    return {
      id: th.id,
      meeting: clean(v.meeting, 28) || th.meeting,
      members: clean(v.members, 20).toLowerCase() || th.members,
      member: clean(v.member, 20).toLowerCase() || th.member,
      tagline: clean(v.tagline, 70) || th.tagline,
      reason: clean(v.reason, 160),
      source: 'ai',
    };
  } catch (e) {
    const err = new Error(e?.code === 'not_granted' ? 'AI isn’t allowed on this page right now.' : e?.code === 'rate_limited' ? 'AI is busy. Try again in a minute.' : 'AI couldn’t design this one. A theme was picked from your description instead.');
    err.code = e?.code || 'failed';
    throw err;
  }
}
