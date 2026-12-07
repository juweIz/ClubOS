/* One big illustration per club theme, drawn in navy, cloud blue and white. */
const N = '#14284b';
const C = '#a9d4f5';
const C2 = '#6fb3e8';
const W = '#ffffff';

const sw = { stroke: N, strokeWidth: 5, strokeLinejoin: 'round', strokeLinecap: 'round' };

function Chess() {
  const sq = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) sq.push(<rect key={`${r}${c}`} x={28 + c * 36} y={112 + r * 18} width="36" height="18" fill={(r + c) % 2 ? N : W} />);
  return (
    <>
      <g transform="skewX(-14) translate(28 0)">
        {sq}
        <rect x="28" y="112" width="144" height="72" fill="none" {...sw} />
      </g>
      <path d="M78 128h56l-4-10h-6c2-26-2-48-18-64l8-16-16 5c-22 3-38 18-42 40l14 7 18-9c-2 14-12 25-16 37h-6z" fill={C} {...sw} />
      <circle cx="98" cy="62" r="4" fill={N} />
      <path d="M150 128h26l-3-8h-4l-2-26h5l-4-10h-4v-8h-6v8h-4l-4 10h5l-2 26h-4z" fill={W} {...sw} strokeWidth="4" />
    </>
  );
}
function Robotics() {
  return (
    <>
      <circle cx="160" cy="54" r="22" fill={W} {...sw} strokeDasharray="7 6" />
      <circle cx="160" cy="54" r="8" fill={C2} {...sw} />
      <path d="M100 40V22" {...sw} />
      <circle cx="100" cy="18" r="7" fill={C2} {...sw} />
      <rect x="52" y="40" width="96" height="74" rx="14" fill={C} {...sw} />
      <rect x="66" y="56" width="68" height="30" rx="8" fill={N} />
      <circle cx="84" cy="71" r="7" fill={C} />
      <circle cx="116" cy="71" r="7" fill={C} />
      <path d="M80 100h40M88 94v12M100 94v12M112 94v12" {...sw} strokeWidth="4" />
      <rect x="40" y="62" width="12" height="28" rx="5" fill={W} {...sw} />
      <rect x="148" y="62" width="12" height="28" rx="5" fill={W} {...sw} />
      <rect x="62" y="120" width="76" height="52" rx="10" fill={W} {...sw} />
      <circle cx="100" cy="146" r="12" fill={C2} {...sw} />
      <path d="M30 186h140" {...sw} />
    </>
  );
}
function Coding() {
  return (
    <>
      <rect x="22" y="34" width="156" height="120" rx="10" fill={W} {...sw} />
      <path d="M22 58h156" {...sw} />
      <circle cx="40" cy="46" r="4" fill={N} />
      <circle cx="54" cy="46" r="4" fill={C2} />
      <circle cx="68" cy="46" r="4" fill={C} stroke={N} strokeWidth="2" />
      <path d="M74 84l-22 22 22 22M126 84l22 22-22 22M110 76l-20 60" {...sw} strokeWidth="7" fill="none" />
      <rect x="60" y="164" width="80" height="14" rx="4" fill={C} {...sw} />
    </>
  );
}
function Music() {
  return (
    <>
      {[52, 70, 88, 106, 124].map((y) => (
        <path key={y} d={`M14 ${y + 40}h172`} stroke={N} strokeWidth="2.5" opacity=".35" />
      ))}
      <path d="M78 140V54l84-18v86" {...sw} fill="none" strokeWidth="7" />
      <path d="M78 54l84-18v20l-84 18z" fill={N} />
      <ellipse cx="62" cy="142" rx="20" ry="15" transform="rotate(-20 62 142)" fill={C} {...sw} />
      <ellipse cx="146" cy="124" rx="20" ry="15" transform="rotate(-20 146 124)" fill={C2} {...sw} />
    </>
  );
}
function Arts() {
  return (
    <>
      <path d="M100 30c46 0 80 30 80 66 0 22-18 26-34 22-14-4-22 6-18 18 6 18-6 34-30 34-46 0-78-32-78-70s34-70 80-70z" fill={W} {...sw} />
      <circle cx="62" cy="80" r="12" fill={N} />
      <circle cx="98" cy="60" r="12" fill={C2} {...sw} strokeWidth="3" />
      <circle cx="138" cy="72" r="12" fill={C} {...sw} strokeWidth="3" />
      <circle cx="58" cy="122" r="12" fill={C} {...sw} strokeWidth="3" />
      <path d="M122 178l52-74" {...sw} strokeWidth="9" />
      <path d="M170 98c8-12 20-12 18 2-2 10-12 14-20 10z" fill={C2} {...sw} />
    </>
  );
}
function Theater() {
  return (
    <>
      <path d="M30 40c30 10 60 10 84 0v54c0 34-20 56-42 56S30 128 30 94z" fill={W} {...sw} />
      <path d="M50 76q8-8 16 0M80 76q8-8 16 0M52 108q20 18 40 0" {...sw} fill="none" />
      <path d="M86 70c26 10 54 10 84 0v54c0 34-20 56-42 56s-42-22-42-56z" fill={C} {...sw} />
      <path d="M104 106q8 8 16 0M136 106q8 8 16 0M108 150q20-16 40 0" {...sw} fill="none" />
    </>
  );
}
function Sports() {
  return (
    <>
      <path d="M18 70h44M10 96h40M22 122h34" {...sw} opacity=".5" />
      <circle cx="118" cy="98" r="62" fill={W} {...sw} />
      <path d="M118 36c-22 22-22 102 0 124M118 36c22 22 22 102 0 124M58 80c40 12 80 12 120 0M58 116c40-12 80-12 120 0" {...sw} fill="none" strokeWidth="4" />
      <circle cx="118" cy="98" r="62" fill="none" stroke={C2} strokeWidth="10" opacity=".35" />
    </>
  );
}
function Debate() {
  return (
    <>
      <path d="M30 34h90a12 12 0 0 1 12 12v42a12 12 0 0 1-12 12H74l-22 20v-20H30a12 12 0 0 1-12-12V46a12 12 0 0 1 12-12z" fill={C} {...sw} />
      <path d="M90 86h80a12 12 0 0 1 12 12v40a12 12 0 0 1-12 12h-14v20l-22-20H90a12 12 0 0 1-12-12V98a12 12 0 0 1 12-12z" fill={W} {...sw} />
      <path d="M44 58h60M44 76h40M102 110h60M102 128h36" {...sw} strokeWidth="4" />
    </>
  );
}
function Science() {
  return (
    <>
      <ellipse cx="100" cy="100" rx="80" ry="30" fill="none" {...sw} />
      <ellipse cx="100" cy="100" rx="80" ry="30" transform="rotate(60 100 100)" fill="none" {...sw} />
      <ellipse cx="100" cy="100" rx="80" ry="30" transform="rotate(-60 100 100)" fill="none" {...sw} />
      <circle cx="100" cy="100" r="18" fill={C2} {...sw} />
      <circle cx="178" cy="96" r="8" fill={C} {...sw} strokeWidth="3" />
      <circle cx="58" cy="34" r="8" fill={W} {...sw} strokeWidth="3" />
      <circle cx="62" cy="168" r="8" fill={N} />
    </>
  );
}
function Books() {
  return (
    <>
      <path d="M100 58c-22-14-50-16-78-10v112c28-6 56-4 78 10z" fill={W} {...sw} />
      <path d="M100 58c22-14 50-16 78-10v112c-28-6-56-4-78 10z" fill={C} {...sw} />
      <path d="M100 58v112" {...sw} />
      <path d="M38 76c18-3 32-2 46 4M38 96c18-3 32-2 46 4M38 116c18-3 32-2 46 4M116 80c14-6 28-7 46-4M116 100c14-6 28-7 46-4" {...sw} strokeWidth="3" opacity=".6" />
      <path d="M140 48v40l10-8 10 8V48" fill={N} />
    </>
  );
}
function Gaming() {
  return (
    <>
      <path d="M58 64h84c26 0 40 30 44 62 4 30-18 40-32 22l-16-20H62l-16 20c-14 18-36 8-32-22 4-32 18-62 44-62z" fill={C} {...sw} />
      <path d="M66 86v32M50 102h32" {...sw} strokeWidth="9" />
      <circle cx="132" cy="92" r="8" fill={W} {...sw} strokeWidth="3" />
      <circle cx="150" cy="110" r="8" fill={N} />
      <circle cx="114" cy="110" r="8" fill={N} />
      <circle cx="132" cy="128" r="8" fill={W} {...sw} strokeWidth="3" />
      <rect x="26" y="20" width="14" height="14" fill={N} />
      <rect x="40" y="34" width="14" height="14" fill={C2} />
      <rect x="160" y="22" width="14" height="14" fill={C2} />
    </>
  );
}
function Nature() {
  return (
    <>
      <path d="M100 178V98" {...sw} strokeWidth="7" />
      <path d="M100 112C60 120 34 92 36 52c42-4 68 22 64 60z" fill={C} {...sw} />
      <path d="M100 98c4-40 32-66 70-62 0 42-28 68-70 62z" fill={W} {...sw} />
      <path d="M52 68c18 10 32 24 44 40M154 52c-18 10-34 26-46 42" {...sw} strokeWidth="3" fill="none" />
      <path d="M50 178h100" {...sw} />
    </>
  );
}
function Film() {
  return (
    <>
      <path d="M30 80l140-30 8 28-140 30z" fill={N} />
      <path d="M58 74l18 28M96 66l18 28M134 58l18 28" stroke={W} strokeWidth="8" />
      <rect x="30" y="100" width="148" height="80" rx="6" fill={C} {...sw} />
      <path d="M30 124h148" {...sw} />
      <path d="M48 146h50M48 162h30" {...sw} strokeWidth="4" />
      <circle cx="148" cy="152" r="14" fill={W} {...sw} />
    </>
  );
}
function Space() {
  return (
    <>
      <circle cx="100" cy="100" r="46" fill={C} {...sw} />
      <ellipse cx="100" cy="100" rx="84" ry="22" transform="rotate(-16 100 100)" fill="none" stroke={N} strokeWidth="6" />
      <path d="M56 86a46 46 0 0 1 88 0" fill="none" stroke={W} strokeWidth="5" opacity=".7" />
      <path d="M34 34l4 10 10 4-10 4-4 10-4-10-10-4 10-4zM166 150l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill={N} />
      <circle cx="160" cy="40" r="5" fill={C2} {...sw} strokeWidth="3" />
    </>
  );
}
function Service() {
  return (
    <>
      <path d="M100 168C46 132 22 106 22 76a36 36 0 0 1 78-18 36 36 0 0 1 78 18c0 30-24 56-78 92z" fill={C} {...sw} />
      <path d="M58 96c14 16 28 22 42 22s28-6 42-22" {...sw} fill="none" />
      <circle cx="74" cy="76" r="6" fill={N} />
      <circle cx="126" cy="76" r="6" fill={N} />
    </>
  );
}
function Business() {
  return (
    <>
      <rect x="30" y="118" width="26" height="56" fill={W} {...sw} />
      <rect x="72" y="94" width="26" height="80" fill={C} {...sw} />
      <rect x="114" y="70" width="26" height="104" fill={C2} {...sw} />
      <path d="M26 96l44-30 30 14 60-52" {...sw} fill="none" strokeWidth="6" />
      <path d="M140 26h22v22" {...sw} fill="none" strokeWidth="6" />
      <path d="M20 178h162" {...sw} />
    </>
  );
}
function General() {
  return (
    <>
      <rect x="40" y="40" width="120" height="120" rx="18" fill={N} />
      <rect x="64" y="100" width="18" height="40" rx="9" fill={C2} />
      <rect x="91" y="80" width="18" height="60" rx="9" fill={C} />
      <rect x="118" y="60" width="18" height="80" rx="9" fill={W} />
    </>
  );
}

const MAP = { chess: Chess, robotics: Robotics, coding: Coding, music: Music, arts: Arts, theater: Theater, sports: Sports, debate: Debate, science: Science, books: Books, gaming: Gaming, nature: Nature, film: Film, space: Space, service: Service, business: Business, general: General };

export function Emblem({ id, size = 160, className, title }) {
  const Art = MAP[id] || General;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 200 200" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <Art />
    </svg>
  );
}
