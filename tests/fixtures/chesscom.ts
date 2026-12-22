// PGN text in the shape chess.com exports it: the full block of tags, a clock comment after
// every move, black moves numbered "1... e5", the moves on one line. The names, links and
// games are made up: real games are personal data and stay out of the repository.

export interface MadeUpGame {
  white: string;
  black: string;
  /** SAN moves. */
  moves: string[];
  result?: string;
  /** Day of November 2026. */
  day?: number;
  /** More tags, or other values for the usual ones. */
  tags?: Record<string, string>;
}

/** The player (Black) misses 3...Qe7 or 3...g6 and is mated. */
export const MATED = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'];
/** White misses 5.Qxf7# and plays 5.a3. */
export const MISSED_MATE = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'g6', 'Qf3', 'Nd4', 'a3'];

export function chesscomGame({ white, black, moves, result = '1-0', day = 1, tags = {} }: MadeUpGame): string {
  const date = `2026.11.${String(day).padStart(2, '0')}`;
  const all: Record<string, string> = {
    Event: 'Live Chess',
    Site: 'Chess.com',
    Date: date,
    Round: '-',
    White: white,
    Black: black,
    Result: result,
    CurrentPosition: 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4',
    Timezone: 'UTC',
    ECO: 'C20',
    ECOUrl: 'https://www.chess.com/openings/Kings-Pawn-Opening-Wayward-Queen-Attack',
    UTCDate: date,
    UTCTime: '18:03:11',
    WhiteElo: '412',
    BlackElo: '398',
    TimeControl: '600',
    Termination: `${white} won by checkmate`,
    StartTime: '18:03:11',
    EndDate: date,
    EndTime: '18:09:40',
    Link: `https://www.chess.com/game/live/10000000${day}`,
    ...tags,
  };
  const text = moves
    .map((san, ply) => `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '...'} ${san} {[%clk 0:0${9 - Math.floor(ply / 6)}:${50 - ply}${ply % 3 === 0 ? '.3' : ''}]}`)
    .join(' ');
  return `${Object.entries(all).map(([name, value]) => `[${name} "${value}"]`).join('\n')}\n\n${text} ${result}`.replace('\n\n ', '\n\n');
}

/** A file with several games, as "download all" gives it. */
export const chesscomFile = (games: string[]): string => `${games.join('\n\n')}\n`;
