import { useState } from 'react';
import { cx, fMD, fDay, pct } from '../lib/util.js';
import { Bust } from './People.jsx';

export const TONES = { lime: '#14284b', orange: '#2b6aa8', mint: '#6fb3e8', sand: '#a9d4f5' };
const GLYPH_INK = { sand: '#14284b', mint: '#14284b' };

/** The ClubOS mark: three rising ticks of a Pulse. */
export function Logo({ size = 32, word = false, className }) {
  return (
    <span className={cx('logo', className)}>
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="10" fill="var(--logo-bg, #14284b)" />
        <rect x="8" y="15" width="4" height="9" rx="2" fill="#6fb3e8" />
        <rect x="14" y="11" width="4" height="13" rx="2" fill="#a9d4f5" opacity=".9" />
        <rect x="20" y="7" width="4" height="17" rx="2" fill="#ffffff" />
      </svg>
      {word && (
        <span className="logo-word">
          Club<span>OS</span>
        </span>
      )}
    </span>
  );
}

/** A club's own mark, drawn from its tone and glyph. */
export function Crest({ club, size = 36, className }) {
  if (!club) return null;
  const bg = TONES[club.tone] || TONES.lime;
  const c = GLYPH_INK[club.tone] || '#ffffff';
  const g = club.glyph;
  return (
    <svg className={cx('crest', className)} width={size} height={size} viewBox="0 0 36 36" aria-hidden="true">
      <rect width="36" height="36" rx="11" fill={bg} />
      {g === 'bars' && (
        <>
          <rect x="9" y="18" width="4.5" height="9" rx="2.25" fill={c} opacity=".5" />
          <rect x="15.75" y="13" width="4.5" height="14" rx="2.25" fill={c} opacity=".75" />
          <rect x="22.5" y="9" width="4.5" height="18" rx="2.25" fill={c} />
        </>
      )}
      {g === 'ring' && (
        <>
          <circle cx="18" cy="18" r="9" fill="none" stroke={c} strokeWidth="3" />
          <circle cx="18" cy="18" r="3" fill={c} />
        </>
      )}
      {g === 'split' && (
        <>
          <path d="M9 27 27 9v14a4 4 0 0 1-4 4z" fill={c} />
          <path d="M9 23V13a4 4 0 0 1 4-4h10z" fill={c} opacity=".4" />
        </>
      )}
      {g === 'grid' && (
        <>
          <rect x="9" y="9" width="7.5" height="7.5" rx="2" fill={c} />
          <rect x="19.5" y="9" width="7.5" height="7.5" rx="2" fill={c} opacity=".45" />
          <rect x="9" y="19.5" width="7.5" height="7.5" rx="2" fill={c} opacity=".45" />
          <rect x="19.5" y="19.5" width="7.5" height="7.5" rx="2" fill={c} />
        </>
      )}
    </svg>
  );
}

/**
 * The Pulse — ClubOS's signature. Each tick is one meeting; height is turnout.
 * Hollow ticks are meetings still ahead this term.
 */
export function Pulse({ series, ahead = 0, height = 120, tone = 'paper', avg, labels = false, interactive = true, className, compact = false }) {
  const [hover, setHover] = useState(null);
  const h = hover != null ? series[hover] : null;
  return (
    <div className={cx('pulse', `pulse-${tone}`, compact && 'pulse-compact', className)} style={{ '--ph': `${height}px` }}>
      <div className="pulse-track" onMouseLeave={() => setHover(null)}>
        {avg != null && series.length > 0 && (
          <div className="pulse-avg" style={{ bottom: `${avg * 100}%` }}>
            <span>avg {pct(avg, 1)}%</span>
          </div>
        )}
        {series.map((x, i) => (
          <button
            type="button"
            key={x.id}
            className={cx('tick', i === series.length - 1 && 'tick-last', x.live && 'tick-live', hover === i && 'is-hover')}
            style={{ '--v': Math.max(0.04, x.rate), '--i': i }}
            onMouseEnter={() => interactive && setHover(i)}
            onFocus={() => interactive && setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={interactive ? 0 : -1}
            aria-label={`${x.title}, ${fMD(x.at)}: ${x.count} of ${x.eligible} attended`}
          >
            <i />
          </button>
        ))}
        {Array.from({ length: ahead }).map((_, i) => (
          <span key={`a${i}`} className="tick tick-ahead" aria-hidden="true">
            <i />
          </span>
        ))}
        {h && (
          <div className="pulse-tip" style={{ left: `calc(${((hover + 0.5) / (series.length + ahead)) * 100}% )` }}>
            <b className="num">{h.count}</b>
            <span>
              {fDay(h.at)} {fMD(h.at)} · {pct(h.count, h.eligible)}%{h.live ? ' · live' : ''}
            </span>
          </div>
        )}
      </div>
      {labels && series.length > 0 && (
        <div className="pulse-axis">
          <span>{fMD(series[0].at)}</span>
          {ahead > 0 ? <span>term ahead</span> : <span>{fMD(series[series.length - 1].at)}</span>}
        </div>
      )}
    </div>
  );
}

/** A member's personal trail: one dot per recent meeting. */
export function Trail({ trail, className }) {
  return (
    <span className={cx('trail', className)} aria-label={`Attended ${trail.filter((t) => t.present).length} of the last ${trail.filter((t) => t.eligible).length} meetings`}>
      {trail.map((t) => (
        <i key={t.id} className={cx(t.present && 'on', !t.eligible && 'na')} />
      ))}
    </span>
  );
}

export function Avatar({ name = '', size = 32, className, ring }) {
  return <Bust name={name} size={size} className={className} ring={ring} />;
}

export function AvatarStack({ names, max = 5, size = 28 }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span className="avstack">
      {shown.map((n, i) => (
        <Avatar key={n + i} name={n} size={size} ring />
      ))}
      {rest > 0 && (
        <span className="avatar avatar-more avatar-ring" style={{ '--s': `${size}px` }}>
          +{rest}
        </span>
      )}
    </span>
  );
}
