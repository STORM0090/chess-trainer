import { useEffect, useMemo, useState } from 'preact/hooks';
import { fmt } from '../../../i18n';
import { campaign as words } from '../../../i18n/chess2-campaign.ru';
import { sea } from '../../../i18n/chess2-sea.ru';
import { CLASSIC, type Army } from '../army';
import { isOpen, lastArmy, mayBeEasier, mayGo, openVariations, progressOf, type Progress } from '../campaign';
import { KRAKEN } from '../kinds';
import { ALL_LEVELS, LEVELS, levelOf, type Level } from '../levels';
import { FREE_VARIATIONS, levelEntryOf, newLevelRecord, readLevelRecord, type LevelEntry, type LevelRecord } from '../record';
import { loadCampaign, saveSea } from '../store';
import { ArmyPick } from './ArmyPick';
import { Battle } from './Battle';
import { Journal, Rules } from './Papers';
import { signUrl } from './signs';
import { useBattle } from './chess2-battle';
import { pieceName } from './words';
import './sea.css';
import './chess2-campaign.css';

const numbers = Array.from({ length: ALL_LEVELS }, (_, i) => i + 1);

const stateOf = (progress: Progress, number: number) =>
  progress.medals.has(number) ? 'medal' : progress.won.has(number) ? 'won' : !levelOf(number) ? 'building' : isOpen(progress, number) ? 'open' : 'locked';

interface StartProps {
  progress: Progress;
  level: Level;
  go: (easy: boolean) => void;
  text: string;
}

/** The button that starts a level, and after two defeats in a row another one beside it. */
function Start({ progress, level, go, text }: StartProps) {
  const canBeEasier = mayBeEasier(progress, level.number);
  return (
    <>
      {canBeEasier && <p class="hint-text">{words.easierHelp}</p>}
      <div class="sea-buttons">
        <button type="button" class="button button-primary" onClick={() => go(false)}>
          {text}
        </button>
        {canBeEasier && (
          <button type="button" class="button" onClick={() => go(true)}>
            {words.easier}
          </button>
        )}
      </div>
    </>
  );
}

interface CardProps {
  progress: Progress;
  level: Level;
  army: Army;
  choose: (army: Army) => void;
  go: (easy: boolean) => void;
}

/** What waits on a level, before the battle. */
function Card({ progress, level, army, choose, go }: CardProps) {
  const { number, rules, reward } = level;
  const { danger, advice, medal } = words.levels[number] ?? {};
  const open = openVariations(progress);
  const lines = [
    [words.goal, fmt(words.goalText, { last: rules.last, dawn: rules.dawn })],
    [words.danger, danger],
    [words.advice, advice],
    [words.medal, medal && `${medal}.`],
    [words.reward, fmt(words.rewardText, { name: pieceName(reward) })],
  ];
  return (
    <div class="level-card">
      <img class="level-trump" src={signUrl(KRAKEN, 1)} alt="" width={72} height={72} />
      <dl>
        {lines.map(([name, text]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      {open.length > 0 && <ArmyPick army={army} choose={choose} open={open} most={FREE_VARIATIONS} help={words.army} full={words.full} />}
      <Start progress={progress} level={level} go={go} text={words.start} />
    </div>
  );
}

interface ResultProps {
  entry: LevelEntry;
  /** Was the task of the medal done, whoever has won? */
  isDone: boolean;
  before: Progress;
  progress: Progress;
  level: Level;
  go: (easy: boolean) => void;
  leave: () => void;
}

/** What a battle has brought. */
function Result({ entry, isDone, before, progress, level, go, leave }: ResultProps) {
  const { number, reward } = level;
  const task = (words.levels[number]?.medal ?? '').toLowerCase();
  const next = words.levels[number + 1];
  const isFirst = entry.won && !before.won.has(number);
  return (
    <>
      {entry.won && <p class={entry.medal ? 'level-gift' : undefined}>{fmt(entry.medal ? words.result.medal : words.result.noMedal, { task })}</p>}
      {!entry.won && isDone && <p>{words.result.late}</p>}
      {isFirst && (
        <p>
          <strong>{fmt(words.result.reward, { name: pieceName(reward) })}</strong>{' '}
          {next && fmt(levelOf(number + 1) ? words.result.next : words.result.nextLater, { n: number + 1, name: next.name })}
        </p>
      )}
      <Start progress={progress} level={level} go={go} text={entry.won ? words.once : words.again} />
      <button type="button" class="button" onClick={leave}>
        {words.toList}
      </button>
    </>
  );
}

/** The seven levels one after the other (docs/CHESS2-LEVELS.md). */
export function Chess2Campaign() {
  const [loaded, setLoaded] = useState(false);
  const [journal, setJournal] = useState<LevelEntry[]>([]);
  const [unreadable, setUnreadable] = useState(false);
  const [chosen, setChosen] = useState<number>();
  const [picked, setPicked] = useState<Army>();
  const { game, unsaved, failed, ...battle } = useBattle<LevelRecord>((record, state) => {
    const entry = state.end && levelEntryOf(record, state, Date.now());
    if (entry) setJournal((entries) => [...entries.filter(({ id }) => id !== entry.id), entry]);
    return saveSea(record, entry);
  });

  useEffect(() => {
    let alive = true;
    loadCampaign().then(
      (found) => {
        if (!alive) return;
        const read = found.game === undefined ? undefined : readLevelRecord(found.game);
        // What a battle has brought was shown when it ended: now the levels are shown.
        if (read && !read.state.end) battle.resume(read);
        setUnreadable(found.game !== undefined && !read);
        setJournal(found.journal);
        const { won } = progressOf(found.journal);
        setChosen(LEVELS.find(({ number }) => !won.has(number))?.number);
        setLoaded(true);
      },
      () => {
        if (!alive) return;
        battle.noStorage();
        setLoaded(true);
      },
    );
    return () => {
      alive = false;
    };
  }, []);

  const progress = useMemo(() => progressOf(journal), [journal]);
  const army = picked && mayGo(progress, picked) ? picked : lastArmy(progress, journal);

  const start = (level: Level, easy: boolean) => {
    setUnreadable(false);
    battle.begin(newLevelRecord(level, mayGo(progress, army) ? army : CLASSIC, easy, Date.now(), Math.random));
    window.scrollTo(0, 0);
  };

  const played = game && levelOf(game.record.level);
  const entry = game && journal.find(({ id }) => id === game.record.id);

  return (
    <div class={`screen sea-screen${game ? ' sea-playing' : ''}`}>
      {unsaved && (
        <p class="sea-words" role="alert">
          {sea.notSaved}
        </p>
      )}
      {!loaded ? (
        <p class="hint-text" role="status">
          {words.loading}
        </p>
      ) : game && played ? (
        <Battle key={game.record.id} game={game} give={battle.give} surrender={battle.surrender} failed={failed} retry={battle.retry}>
          {entry && (
            <Result
              entry={entry}
              isDone={played.medal(game.state)}
              before={progressOf(journal.filter(({ id }) => id !== entry.id))}
              progress={progress}
              level={played}
              go={(easy) => start(played, easy)}
              leave={battle.leave}
            />
          )}
        </Battle>
      ) : (
        <div class="duel-panels">
          <h1 class="screen-title">{words.title}</h1>
          <p class="hint-text">{unreadable ? words.lostRecord : words.intro}</p>
          <ol class="level-list">
            {numbers.map((number) => {
              const state = stateOf(progress, number);
              const level = isOpen(progress, number) ? levelOf(number) : undefined;
              const isChosen = level !== undefined && chosen === number;
              return (
                <li key={number} class={`panel level level-${state}`}>
                  <button type="button" class="level-head" disabled={!level} aria-expanded={level ? isChosen : undefined} onClick={() => setChosen(isChosen ? undefined : number)}>
                    <span class="level-number" aria-hidden="true">
                      {number}
                    </span>
                    <span class="level-name">
                      <strong>{words.levels[number]?.name}</strong>
                      <small>{words.levels[number]?.fresh}</small>
                    </span>
                    <span class="level-state">{words.state[state]}</span>
                  </button>
                  {isChosen && <Card progress={progress} level={level} army={army} choose={setPicked} go={(easy) => start(level, easy)} />}
                </li>
              );
            })}
          </ol>
        </div>
      )}
      {loaded && (
        <div class="duel-panels">
          <Rules numbers={(played ?? (LEVELS[0] as Level)).rules} isCampaign />
          <Journal entries={journal} head={words.journal.head} />
        </div>
      )}
    </div>
  );
}
