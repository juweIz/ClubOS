import { useState } from 'react';
import { cx } from '../lib/util.js';

/* Tiny members — every person in ClubOS is drawn from their name, so they always look the same. */
const SKIN = ['#f7d7bd', '#eebd98', '#d9a077', '#b97a52', '#8d5634', '#62391f', '#f2c9a8', '#c68b63'];
const HAIR = ['#2a1f17', '#4a2f1c', '#7a4a26', '#c98a3a', '#1c1c1c', '#a8452c', '#e3b765', '#5c3b2e'];
const SHIRT = ['#a9d4f5', '#6fb3e8', '#2b6aa8', '#14284b', '#ffffff', '#cfe6f8', '#3f86c8', '#1f4e87'];
const PANTS = ['#14284b', '#22395f', '#3a4f73', '#1f4e87', '#2b3a55'];
const BG = ['#e6f2fc', '#cfe6f8', '#eef6fd', '#dcebf9', '#f4f9fe', '#d5e8f8'];

export function traits(name = '') {
  let h = 2166136261;
  for (const c of name) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  const r = (n) => {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    return h % n;
  };
  return {
    skin: SKIN[r(SKIN.length)],
    hair: HAIR[r(HAIR.length)],
    style: r(7),
    shirt: SHIRT[r(SHIRT.length)],
    pants: PANTS[r(PANTS.length)],
    bg: BG[r(BG.length)],
    glasses: r(6) === 0,
    seed: r(1000),
  };
}

function Hair({ t, cx: x = 20, cy = 17, r = 8, back }) {
  const s = t.style;
  const c = t.hair;
  if (back) {
    if (s === 1) return <path d={`M${x - r - 1} ${cy} Q${x - r - 2} ${cy + r + 6} ${x - r + 2} ${cy + r + 7} L${x + r - 2} ${cy + r + 7} Q${x + r + 2} ${cy + r + 6} ${x + r + 1} ${cy} Z`} fill={c} />;
    if (s === 5) return <path d={`M${x + r - 2} ${cy - 2} Q${x + r + 6} ${cy + 4} ${x + r + 2} ${cy + 10}`} stroke={c} strokeWidth="3.2" fill="none" strokeLinecap="round" />;
    return null;
  }
  const cap = `M${x - r} ${cy - 0.5} C${x - r} ${cy - r - 2.5} ${x + r} ${cy - r - 2.5} ${x + r} ${cy - 0.5} C${x + r - 3} ${cy - r + 3} ${x - r + 3} ${cy - r + 3} ${x - r} ${cy - 0.5}Z`;
  switch (s) {
    case 2:
      return (
        <>
          <circle cx={x} cy={cy - r - 1.5} r={3.4} fill={c} />
          <path d={cap} fill={c} />
        </>
      );
    case 3:
      return (
        <g fill={c}>
          {[-6, -3, 0, 3, 6].map((dx, i) => (
            <circle key={i} cx={x + dx} cy={cy - r + 1 + Math.abs(dx) * 0.35} r={3.3} />
          ))}
          <circle cx={x - r + 0.5} cy={cy - 2} r={2.6} />
          <circle cx={x + r - 0.5} cy={cy - 2} r={2.6} />
        </g>
      );
    case 4:
      return <path d={cap} fill={c} opacity=".55" />;
    case 6:
      return <path d={`M${x - r} ${cy} C${x - r} ${cy - r - 3} ${x + r} ${cy - r - 3} ${x + r} ${cy - 1} C${x + 2} ${cy - r + 2} ${x - 3} ${cy - r + 4} ${x - r} ${cy}Z`} fill={c} />;
    default:
      return <path d={cap} fill={c} />;
  }
}

function Face({ t, x = 20, y = 17, s = 1, blink }) {
  return (
    <g>
      <circle cx={x - 3 * s} cy={y + 0.2} r={0.95 * s} fill="#2a1f17" className={blink ? 'tm-eye' : undefined} />
      <circle cx={x + 3 * s} cy={y + 0.2} r={0.95 * s} fill="#2a1f17" className={blink ? 'tm-eye' : undefined} />
      <path d={`M${x - 2.3 * s} ${y + 3 * s} Q${x} ${y + 4.9 * s} ${x + 2.3 * s} ${y + 3 * s}`} stroke="#2a1f17" strokeWidth={0.95 * s} fill="none" strokeLinecap="round" />
      <circle cx={x - 5 * s} cy={y + 2.6 * s} r={1.3 * s} fill="#ff8f80" opacity=".35" />
      <circle cx={x + 5 * s} cy={y + 2.6 * s} r={1.3 * s} fill="#ff8f80" opacity=".35" />
      {t.glasses && (
        <g stroke="#2a1f17" strokeWidth={0.7 * s} fill="none">
          <circle cx={x - 3 * s} cy={y + 0.2} r={2.1 * s} />
          <circle cx={x + 3 * s} cy={y + 0.2} r={2.1 * s} />
          <path d={`M${x - 0.9 * s} ${y + 0.1} H${x + 0.9 * s}`} />
        </g>
      )}
    </g>
  );
}

/** Head-and-shoulders portrait, used wherever an avatar appears. */
export function Bust({ name = '', size = 32, className, ring }) {
  const t = traits(name);
  return (
    <span className={cx('avatar tm-bust', ring && 'avatar-ring', className)} style={{ '--s': `${size}px`, background: t.bg }} aria-hidden="true">
      <svg viewBox="0 0 40 40" width={size} height={size}>
        <Hair t={t} back />
        <path d="M7 41 C7 31 13 27.5 20 27.5 C27 27.5 33 31 33 41 Z" fill={t.shirt} stroke="#14284b" strokeWidth={t.shirt === '#ffffff' ? 1 : 0} />
        <path d="M17 26 h6 v3 q-3 2 -6 0z" fill={t.skin} />
        <circle cx="20" cy="17" r="8" fill={t.skin} />
        <Hair t={t} />
        <Face t={t} />
      </svg>
    </span>
  );
}

/** A full tiny member, for crowds and rooms. */
export function Buddy({ name = '', height = 56, className, style, waving, title, onClick }) {
  const t = traits(name);
  const W = 30;
  const H = 56;
  const Tag = onClick ? 'button' : 'span';
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx('tm-buddy', waving && 'is-waving', className)} style={{ '--h': `${height}px`, '--d': `${(t.seed % 17) * 0.13}s`, ...style }} onClick={onClick} aria-label={title ?? name} title={title || undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} width={(height * W) / H} height={height} aria-hidden="true">
        <ellipse cx="15" cy="54.5" rx="9" ry="1.6" fill="#2a1f17" opacity=".12" />
        <g className="tm-body">
          <rect x="10" y="38" width="4.2" height="15" rx="2.1" fill={t.pants} />
          <rect x="15.8" y="38" width="4.2" height="15" rx="2.1" fill={t.pants} />
          <path d="M8 40 V30 Q8 23 15 23 Q22 23 22 30 V40 Z" fill={t.shirt} stroke="#14284b" strokeWidth={t.shirt === '#ffffff' ? 0.8 : 0} />
          <rect x="4.6" y="25" width="3.6" height="11" rx="1.8" fill={t.shirt} className="tm-arm-l" />
          <g className="tm-arm-r">
            <rect x="21.8" y="25" width="3.6" height="11" rx="1.8" fill={t.shirt} />
            <circle cx="23.6" cy="36.5" r="1.9" fill={t.skin} />
          </g>
          <circle cx="6.4" cy="36.5" r="1.9" fill={t.skin} />
          <g transform="translate(-5 -3.5)">
            <Hair t={t} cx={20} cy={16} r={7.5} back />
            <circle cx="20" cy="16" r="7.5" fill={t.skin} />
            <Hair t={t} cx={20} cy={16} r={7.5} />
            <Face t={t} x={20} y={16} s={0.92} blink />
          </g>
        </g>
      </svg>
    </Tag>
  );
}

/** A small gathering of members. Hover to see who; members hop when you do. */
/** Seeds for illustrations: varied characters that stand for nobody in particular. */
export const FIGURES = Array.from({ length: 16 }, (_, i) => `figure-${i * 7 + 3}`);

export function Crowd({ names, max = 12, height = 52, className, label, onPick, anonymous }) {
  const [hover, setHover] = useState(null);
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <div className={cx('crowd', className)} role={anonymous ? undefined : 'group'} aria-hidden={anonymous || undefined} aria-label={anonymous ? undefined : label || `${names.length} people`} onMouseLeave={() => setHover(null)}>
      {shown.map((n, i) => (
        <span key={n + i} className={cx('crowd-slot', hover === i && 'is-hover')} style={{ '--i': i, zIndex: hover === i ? 50 : shown.length - Math.abs(i - shown.length / 2) }} onMouseEnter={() => setHover(i)}>
          <Buddy name={n} title={anonymous ? '' : undefined} height={height * (i % 3 === 1 ? 0.92 : i % 3 === 2 ? 0.97 : 1)} waving={hover === i} onClick={onPick ? () => onPick(n, i) : undefined} />
          {hover === i && !anonymous && <span className="crowd-tip">{n.split(' ')[0]}</span>}
        </span>
      ))}
      {rest > 0 && <span className="crowd-more">+{rest}</span>}
    </div>
  );
}
