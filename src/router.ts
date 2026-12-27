import { isEnding, type Ending } from '../shared/endings.ts';
import { isPuzzleTheme, type PuzzleTheme } from '../shared/puzzle-types.ts';

/** Hash-based routes. GitHub Pages has no SPA fallback, so the path never changes. */
export type Route =
  | { name: 'today' }
  | { name: 'session' }
  | { name: 'more' }
  | { name: 'settings' }
  | { name: 'licenses' }
  | { name: 'traps' }
  | { name: 'trap'; id: string }
  | { name: 'learn'; id: string }
  | { name: 'chain'; id: string }
  | { name: 'review'; id: string }
  | { name: 'games' }
  | { name: 'gamesPractice' }
  | { name: 'report' }
  | { name: 'reportMoves' }
  | { name: 'play' }
  | { name: 'playTrap'; id: string }
  | { name: 'puzzles' }
  | { name: 'puzzleTest' }
  | { name: 'puzzleTheme'; theme: PuzzleTheme }
  | { name: 'endings' }
  | { name: 'ending'; ending: Ending }
  | { name: 'board' }
  | { name: 'pieces' }
  | { name: 'style' }
  | { name: 'data' }
  | { name: 'diag' }
  | { name: 'chess2' }
  | { name: 'chess2Campaign' }
  | { name: 'chess2Duel' }
  | { name: 'chess2Sea' }
  | { name: 'chess2World' }
  | { name: 'intro' }
  | { name: 'notFound'; path: string };

const TRAP = /^trap\/([a-z0-9-]+)$/;
const MODE = /^trap\/([a-z0-9-]+)\/(learn|chain|review)$/;
const THEME = /^puzzles\/theme\/([A-Za-z0-9]+)$/;
const ENDING = /^endings\/([a-z]+)$/;
const PLAY_TRAP = /^play\/trap\/([a-z0-9-]+)$/;

/** Turns `location.hash` (for example "#/trap/legal-mate") into a route. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/^\/+|\/+$/g, '');
  if (path === '') return { name: 'today' };
  if (path === 'traps') return { name: 'traps' };
  if (path === 'session') return { name: 'session' };
  if (path === 'more') return { name: 'more' };
  if (path === 'settings') return { name: 'settings' };
  if (path === 'licenses') return { name: 'licenses' };
  if (path === 'games') return { name: 'games' };
  if (path === 'games/practice') return { name: 'gamesPractice' };
  if (path === 'report') return { name: 'report' };
  if (path === 'report/moves') return { name: 'reportMoves' };
  if (path === 'play') return { name: 'play' };
  const playTrap = PLAY_TRAP.exec(path)?.[1];
  if (playTrap) return { name: 'playTrap', id: playTrap };
  if (path === 'puzzles') return { name: 'puzzles' };
  if (path === 'puzzles/test') return { name: 'puzzleTest' };
  const theme = THEME.exec(path)?.[1];
  if (isPuzzleTheme(theme)) return { name: 'puzzleTheme', theme };
  if (path === 'endings') return { name: 'endings' };
  const ending = ENDING.exec(path)?.[1];
  if (isEnding(ending)) return { name: 'ending', ending };
  if (path === 'board') return { name: 'board' };
  if (path === 'pieces') return { name: 'pieces' };
  if (path === 'style') return { name: 'style' };
  if (path === 'data') return { name: 'data' };
  if (path === 'diag') return { name: 'diag' };
  if (path === 'chess2') return { name: 'chess2' };
  if (path === 'chess2/campaign') return { name: 'chess2Campaign' };
  if (path === 'chess2/duel') return { name: 'chess2Duel' };
  if (path === 'chess2/sea') return { name: 'chess2Sea' };
  if (path === 'chess2/3d') return { name: 'chess2World' };
  if (path === 'intro') return { name: 'intro' };
  const trap = TRAP.exec(path)?.[1];
  if (trap) return { name: 'trap', id: trap };
  const mode = MODE.exec(path);
  if (mode?.[1] && mode[2]) return { name: mode[2] as 'learn' | 'chain' | 'review', id: mode[1] };
  return { name: 'notFound', path };
}

export function routeHref(route: Exclude<Route, { name: 'notFound' }>): string {
  switch (route.name) {
    case 'today':
      return '#/';
    case 'trap':
      return `#/trap/${route.id}`;
    case 'learn':
    case 'chain':
    case 'review':
      return `#/trap/${route.id}/${route.name}`;
    case 'puzzleTest':
      return '#/puzzles/test';
    case 'gamesPractice':
      return '#/games/practice';
    case 'reportMoves':
      return '#/report/moves';
    case 'chess2Campaign':
      return '#/chess2/campaign';
    case 'chess2Duel':
      return '#/chess2/duel';
    case 'chess2Sea':
      return '#/chess2/sea';
    case 'chess2World':
      return '#/chess2/3d';
    case 'playTrap':
      return `#/play/trap/${route.id}`;
    case 'puzzleTheme':
      return `#/puzzles/theme/${route.theme}`;
    case 'ending':
      return `#/endings/${route.ending}`;
    case 'endings':
    case 'games':
    case 'report':
    case 'play':
    case 'traps':
    case 'session':
    case 'more':
    case 'settings':
    case 'licenses':
    case 'puzzles':
    case 'board':
    case 'pieces':
    case 'style':
    case 'data':
    case 'diag':
    case 'chess2':
    case 'intro':
      return `#/${route.name}`;
  }
}
