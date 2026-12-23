import type { Square } from 'chess.js';
import type { ComponentChildren } from 'preact';
import type { Badge, Side } from '../../core/review';

// Drawn for this app. Shape and sign tell the badges apart, not only the colour: good moves are
// round, the three kinds of mistake have the shapes of road signs, missed chances are shields.

const WHITE = { fill: 'none', stroke: '#fff', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
const EDGE = { stroke: '#fff', 'stroke-width': 1.6, 'stroke-linejoin': 'round' } as const;

const Shape = ({ d, fill }: { d: string; fill: string }) => <path class="badge-rim" d={d} fill={fill} {...EDGE} />;
const Tile = ({ fill }: { fill: string }) => <rect class="badge-rim" x="2.5" y="2.5" width="27" height="27" rx="9" fill={fill} {...EDGE} />;
const Sign = ({ y, size, children }: { y: number; size: number; children: string }) => (
  <text x="16" y={y} font-size={size} font-weight="800" text-anchor="middle" fill="#fff" font-family="system-ui, sans-serif">
    {children}
  </text>
);

/** A star with nine points. */
const STAR = `M${Array.from({ length: 18 }, (_, index) => {
  const angle = (Math.PI * index) / 9 - Math.PI / 2;
  const radius = index % 2 === 0 ? 15 : 11.6;
  return `${(16 + radius * Math.cos(angle)).toFixed(1)} ${(16 + radius * Math.sin(angle)).toFixed(1)}`;
}).join('L')}Z`;
const SHIELD = 'M3 5h26v11c0 7-5 11.5-13 14C8 27.5 3 23 3 16Z';

const DRAWINGS: Record<Badge, ComponentChildren> = {
  brilliant: (
    <>
      <Shape d={STAR} fill="#7c3aed" />
      <Sign y={21.5} size={14}>
        !!
      </Sign>
    </>
  ),
  only: (
    <>
      <Shape d="M16 1.8 29 9v14L16 30.2 3 23V9Z" fill="#4338ca" />
      <Sign y={22} size={17}>
        !
      </Sign>
    </>
  ),
  best: (
    <>
      <Tile fill="#0f766e" />
      <circle cx="16" cy="16" r="8" {...WHITE} stroke-width="2.4" />
      <circle cx="16" cy="16" r="3" fill="#fff" />
    </>
  ),
  excellent: (
    <>
      <Tile fill="#15803d" />
      <path d="M9.5 15.5 16 9.5l6.5 6M9.5 22.5 16 16.5l6.5 6" {...WHITE} />
    </>
  ),
  good: (
    <>
      <Tile fill="#4d7c0f" />
      <path d="M9.5 19 16 12.8 22.5 19" {...WHITE} />
    </>
  ),
  book: (
    <>
      <Tile fill="#64748b" />
      <path d="M11.5 8h9v16.2L16 20.4l-4.5 3.8Z" fill="#fff" />
    </>
  ),
  inaccuracy: (
    <>
      <Shape d="M16 1.6 30.4 16 16 30.4 1.6 16Z" fill="#a16207" />
      <Sign y={20.8} size={13}>
        ?!
      </Sign>
    </>
  ),
  mistake: (
    <>
      <Shape d="M16 2.4 30.4 28.4H1.6Z" fill="#c2410c" />
      <Sign y={25.6} size={16}>
        ?
      </Sign>
    </>
  ),
  blunder: (
    <>
      <Shape d="M10.2 2h11.6L30 10.2v11.6L21.8 30H10.2L2 21.8V10.2Z" fill="#b91c1c" />
      <Sign y={21.2} size={14}>
        ??
      </Sign>
    </>
  ),
  missedMate: (
    <>
      <Shape d={SHIELD} fill="#9d174d" />
      <Sign y={20.5} size={15}>
        #
      </Sign>
    </>
  ),
  missedWin: (
    <>
      <Shape d={SHIELD} fill="#475569" />
      <path d="M16 9v11.5M10.8 15.8 16 21l5.2-5.2" {...WHITE} />
    </>
  ),
};

/** The size comes from the style of the place it stands in. The name always stands next to it or in a label. */
export function BadgeIcon({ badge }: { badge: Badge }) {
  return (
    <svg class="badge-icon" viewBox="0 0 32 32" aria-hidden="true" data-badge={badge}>
      {DRAWINGS[badge]}
    </svg>
  );
}

/** The top right corner of a square, kept inside the board. */
function cornerOf(square: Square, orientation: Side): { left: string; top: string } {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
  const rank = Number(square[1]) - 1;
  const column = orientation === 'white' ? file : 7 - file;
  const row = orientation === 'white' ? 7 - rank : rank;
  return { left: `${Math.min(column * 12.5 + 9.5, 93.5)}%`, top: `${Math.max(row * 12.5 - 3, 0)}%` };
}

/** The badge of a move, on the board: at the corner of the square where the move ended. */
export function BoardBadge({ badge, square, orientation }: { badge: Badge; square: Square; orientation: Side }) {
  return (
    <span class="report-mark" style={cornerOf(square, orientation)}>
      <BadgeIcon badge={badge} />
    </span>
  );
}
