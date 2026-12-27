// What is said about the battle: the news of a turn, the card of a piece, the lines of the journal.

import { fmt, plural } from '../../../i18n';
import { sea } from '../../../i18n/chess2-sea.ru';
import { CASTLE, UNKNOWN, nameOf, xOf, yOf } from '../map';
import { BASTION, KING, KRAKEN, MOCKINGBIRD, PAWN, isVariation, priceOf } from '../kinds';
import { canDo, isShielded, marchFrom, modelsOf } from '../moves';
import { RAID_NEWS } from '../pirates';
import { SIEGE, passengersOf, pieceAt, type Happening, type Piece, type Side, type State } from '../state';
import { isOfLevel, type AnyEntry } from '../record';
import { campaign } from '../../../i18n/chess2-campaign.ru';

const news = sea.news;
export const pieceName = (kind: number): string => sea.pieces[kind] ?? '';
const small = (kind: number): string => pieceName(kind).toLowerCase();
/** Whose it is, when the name alone does not say it. */
const ofWhom = ({ kind, owner }: Piece): string => (owner === 1 && kind !== KRAKEN ? sea.ofBot : '');

/** The news of one order, for the eyes of the player. `view` is what is seen after it. */
export function newsOf(happened: readonly Happening[], view: State): string[] {
  const words: string[] = [];
  const add = (template: string, values: Record<string, string | number> = {}) => words.push(fmt(template, values));
  const go = happened.find(({ what }) => what === 'go');
  // Whoever came into sight is named by `sightedText`, all of them at once.
  const halt = happened.find(({ what }) => what === 'halt');
  if (halt) add(news.halt, { cell: nameOf(halt.at) });
  for (const { what, at, kind = 0, owner, n = 0, id } of happened) {
    const name = small(kind);
    const cell = nameOf(at);
    switch (what) {
      case 'hit':
      case 'sink': {
        if (owner !== 0) add(what === 'hit' ? news.taken : news.sunk, { name, n: priceOf(kind) });
        else if (what === 'sink') add(news.sunkOwn, { name });
        else {
          const taker = go?.owner !== 0 && go?.id !== undefined && go.id !== id ? view.pieces[go.id] : undefined;
          if (taker) add(news.lostTo, { name, by: small(taker.kind), cell: nameOf(taker.at) });
          else add(news.lost, { name });
        }
        break;
      }
      case 'block':
        add(news.blocked);
        break;
      case 'refused': {
        const foe = view.open[0].map((one) => view.pieces[one]).find(Boolean);
        if (n !== 0) add(news.refusedMet);
        else if (foe) add(news.refused, { name: small(foe.kind), cell: nameOf(foe.at) });
        else add(news.refusedPlain);
        break;
      }
      case 'fall':
        add(news.fall, { cell });
        break;
      case 'shoot':
        if (owner === 1) add(news.shoot, { cell });
        break;
      case 'freeze':
        if (id !== undefined && view.pieces[id]?.owner === 0) add(news.frozen, { name, cell });
        break;
      case 'pull':
        if (owner === 0) add(news.pulled, { name, cell });
        break;
      case 'promote':
        add(owner === 0 ? news.promoted : news.promotedFoe, { name, cell });
        break;
      case 'chest':
        add(owner === 0 ? news.chest : news.chestFoe, { name, cell });
        break;
      case 'raid':
        add(news.raid, { cell });
        break;
      case 'land':
        if (owner === 2) add(news.ashore, { cell });
        break;
      case 'ship':
        if (owner === 0) add(news.ship, { cell });
        break;
      case 'surface':
        add(news.surface, { cell });
        break;
      case 'strike':
        add(news.strike, { cell });
        break;
      case 'dive':
        add(n < view.rules.lives ? news.dive : view.rules.lives === 1 ? news.gone : news.dead, { n: view.rules.lives - n });
        break;
      case 'dawn':
        add(sea.dawn);
        break;
      default:
    }
  }
  return words;
}

/** Enemies who came into sight between two views. */
export function sightedText(before: State, after: State): string | undefined {
  const names = after.pieces.flatMap((piece) =>
    piece && piece.owner !== 0 && piece.kind !== KRAKEN && !before.pieces[piece.id] ? [`${small(piece.kind)}${ofWhom(piece)} ${nameOf(piece.at)}`] : [],
  );
  return names.length > 0 ? fmt(news.seen, { names: names.slice(0, 3).join(', ') }) : undefined;
}

/** Where the pirates are, as long as it matters. */
export function raidText({ raid, round }: State): string | undefined {
  if (!raid || (!raid.out && round < raid.round - RAID_NEWS)) return undefined;
  const who = sea.raid.who[raid.target] as string;
  if (raid.out) return fmt(sea.raid.out, { who });
  return fmt(sea.raid.soon, { who, n: raid.round, side: xOf(raid.at) === 0 ? sea.raid.west : sea.raid.east });
}

const inARow = (n: number): string => fmt(n === 1 ? sea.siege.one : plural(n, sea.siege.row as [string, string, string]), { n });

/** For how many turns in a row a side has held the castle of the other, and how many are left. Turns, not pieces. */
export const siegeText = (side: Side, held: number): string => fmt(side === 0 ? sea.siege.own : sea.siege.foe, { held: inARow(held), left: inARow(SIEGE - held) });

/** Blows on its head the kraken still survives, and one more. */
export const livesOf = ({ beast, rules }: State): number => rules.lives - (beast?.hits ?? 0);

/** The player's pieces in its arms, by name. */
export function caughtText(view: State): string {
  const names = (view.beast?.marks ?? []).flatMap((cell) => {
    const piece = pieceAt(view, cell);
    return piece && piece.owner === 0 && piece.kind !== KING && piece.frozen === 0 ? [piece, ...passengersOf(view, piece)].map(({ kind }) => small(kind)) : [];
  });
  return names.length > 0 ? fmt(sea.kraken.caught, { names: names.join(', ') }) : sea.kraken.nobody;
}

export interface Card {
  title: string;
  words: string;
}

/** What is known about a piece the player has touched. */
export function cardOf(view: State, piece: Piece): Card {
  const { kind, owner, frozen, rest, done } = piece;
  if (kind === KRAKEN) return { title: `${pieceName(kind)}.`, words: view.rules.lives === 1 ? sea.kraken.cardLast : fmt(sea.kraken.card, { n: livesOf(view) }) };
  const price = priceOf(kind);
  const words = [sea.help[kind] ?? ''];
  if (owner === 0 && done && view.side === 0) words.push(sea.acted);
  if (frozen > 0) words.push(fmt(sea.iced, { n: frozen }));
  const hasShield = kind === BASTION;
  if (rest > 0 && owner !== 2) words.push(fmt(hasShield ? sea.shieldBack : sea.resting, { n: rest }));
  else if (hasShield || isShielded(view, piece)) words.push(isShielded(view, piece) ? sea.shieldWhole : sea.shieldDown);
  else if (isVariation(kind) && canDo(view, piece, kind) && kind !== MOCKINGBIRD) words.push(sea.ready);
  const load = passengersOf(view, piece);
  if (load.length > 0) words.push(fmt(sea.onBoard, { names: load.map((one) => small(one.kind)).join(', ') }));
  if (kind === MOCKINGBIRD) {
    const models = modelsOf(view, piece).map((model) => `${small(model.kind)} ${nameOf(model.at)}`);
    words.push(models.length > 0 ? fmt(sea.copies, { names: models.join(', ') }) : sea.copiesNobody);
  }
  if (kind === PAWN && owner !== 2 && marchFrom(view.terrain, piece.at, owner).some((to) => yOf(to) === yOf(piece.at))) words.push(sea.stuck);
  return { title: `${pieceName(kind)}${ofWhom(piece)}${price > 0 ? `, ${fmt(sea.price, { n: price })}` : ''}.`, words: words.join(' ') };
}

/** What is known about a cell where nobody stands. */
export function groundText(view: State, cell: number): string {
  const ground = view.terrain[cell] as number;
  if (ground === UNKNOWN) return sea.fog;
  if (view.beast?.at === cell) return sea.kraken.shadow;
  for (const side of [0, 1] as const) if (view.map.docks[side].includes(cell)) return sea.dock[side] as string;
  if (ground === CASTLE || pieceAt(view, cell)) return '';
  return sea.grounds[ground] ?? '';
}

// --- The journal ----------------------------------------------------------------------------------

const journal = sea.journal;

const dateText = (at: number) =>
  new Date(at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', '');

/** "бастион, сирена 2" */
export function armyText(army: readonly number[]): string {
  return [...new Set(army)]
    .sort((a, b) => a - b)
    .map((kind) => {
      const count = army.filter((other) => other === kind).length;
      return count > 1 ? `${small(kind)} ${count}` : small(kind);
    })
    .join(', ');
}

/** Of a chess set only the variations are named. Battles of the older rules had armies of all kinds. */
const partyText = (army: readonly number[], isOld: boolean): string => armyText(isOld ? army : army.filter(isVariation)) || journal.plain;

export function lineText(entry: AnyEntry, n: number): string {
  const isOld = entry.rules === undefined;
  const own: Record<string, string | number> = isOfLevel(entry)
    ? { level: entry.level, easy: entry.easy ? campaign.journal.easy : '', medal: entry.medal ? campaign.journal.medal : '' }
    : { bot: sea.setup.skills[entry.skill], beast: entry.beast ? journal.beast : '' };
  return fmt(isOfLevel(entry) ? campaign.journal.line : isOld ? journal.oldLine : journal.line, {
    ...own,
    n,
    date: dateText(entry.at),
    result: entry.won ? journal.won : journal.lost,
    end: journal.ends[entry.end],
    round: entry.round,
    own: entry.spoils[0],
    theirs: entry.spoils[1],
    minutes: Math.max(1, Math.round(entry.spent / 60_000)),
    army: partyText(entry.army, isOld),
    foe: partyText(entry.foe, isOld),
  });
}

export function totalText(entries: readonly AnyEntry[]): string {
  const ends = (Object.keys(journal.ends) as AnyEntry['end'][])
    .map((end) => [journal.ends[end], entries.filter((entry) => entry.end === end).length] as const)
    .filter(([, count]) => count > 0)
    .map(([name, count]) => `${name} ${count}`)
    .join(', ');
  return fmt(journal.total, {
    won: entries.filter(({ won }) => won).length,
    n: entries.length,
    ends,
    round: Math.round(entries.reduce((sum, { round }) => sum + round, 0) / Math.max(1, entries.length)),
  });
}

/** The whole journal, the oldest battle first. */
export const journalText = (entries: readonly AnyEntry[], head: string, build: string): string =>
  [fmt(head, { build, n: entries.length }), ...entries.map((entry, index) => lineText(entry, index + 1)), totalText(entries)].join('\n');
