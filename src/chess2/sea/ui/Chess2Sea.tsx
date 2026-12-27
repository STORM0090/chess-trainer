import { useEffect, useState } from 'preact/hooks';
import { sea } from '../../../i18n/chess2-sea.ru';
import { routeHref } from '../../../router';
import { Choice } from '../../../ui/Choice';
import { CLASSIC, isArmy, type Army } from '../army';
import { SKILLS, type Skill } from '../bot';
import { BIG } from '../field';
import { entryOf, newRecord, readRecord, type SeaChoices, type SeaEntry, type SeaRecord } from '../record';
import { loadSea, saveArmy, saveSea } from '../store';
import { ArmyCount, ArmyPick } from './ArmyPick';
import { Battle } from './Battle';
import { Journal, Rules } from './Papers';
import { useBattle } from './chess2-battle';
import './sea.css';

const names = SKILLS.map(String) as string[];
const TRUMPS = ['none', 'kraken'] as const;

/** Chess 2 on the big sea map: a single battle, next to the campaign and the duel (docs/CHESS2.md, section 11). */
export function Chess2Sea() {
  const [loaded, setLoaded] = useState(false);
  const [journal, setJournal] = useState<SeaEntry[]>([]);
  const [unreadable, setUnreadable] = useState(false);
  const [choices, setChoices] = useState<SeaChoices>({ skill: 2, beast: false, army: CLASSIC });
  const { game, unsaved, failed, ...battle } = useBattle<SeaRecord>((record, state) => {
    // A battle that has ended goes into the journal.
    const entry = state.end && entryOf(record, state, Date.now());
    if (entry) setJournal((entries) => [...entries.filter(({ id }) => id !== entry.id), entry]);
    return saveSea(record, entry);
  });

  useEffect(() => {
    let alive = true;
    loadSea().then(
      (found) => {
        if (!alive) return;
        const read = found.game === undefined ? undefined : readRecord(found.game);
        if (read) {
          battle.resume(read);
          setChoices({ skill: read.record.skill, beast: read.record.beast, army: read.record.army });
        } else if (isArmy(found.army)) setChoices((now) => ({ ...now, army: found.army as Army }));
        setUnreadable(found.game !== undefined && !read);
        setJournal(found.journal);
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

  const start = () => {
    setUnreadable(false);
    const fresh = newRecord(choices, Date.now(), Math.random);
    // For the next visit; without it the battle goes on all the same.
    saveArmy([...fresh.army]).catch(() => undefined);
    battle.begin(fresh);
  };

  return (
    <div class={`screen sea-screen${game ? ' sea-playing' : ''}`}>
      {unsaved && (
        <p class="sea-words" role="alert">
          {sea.notSaved}
        </p>
      )}
      {!loaded ? (
        <p class="hint-text" role="status">
          {sea.loading}
        </p>
      ) : game ? (
        <Battle key={game.record.id} game={game} give={battle.give} surrender={battle.surrender} failed={failed} retry={battle.retry}>
          <button type="button" class="button button-primary" onClick={battle.leave}>
            {sea.again}
          </button>
        </Battle>
      ) : (
        <div class="duel-panels">
          <h1 class="screen-title">{sea.title}</h1>
          <p class="hint-text">{unreadable ? sea.lostRecord : sea.intro}</p>
          <section class="panel">
            <h2>{sea.setup.skill}</h2>
            <Choice
              kind="duel-choice"
              label={sea.setup.skill}
              names={names}
              texts={sea.setup.skills as Record<string, string>}
              chosen={`${choices.skill}`}
              choose={(name) => setChoices({ ...choices, skill: Number(name) as Skill })}
            />
            <p class="hint-text">{sea.setup.skillHelp[choices.skill]}</p>
          </section>
          <section class="panel">
            <h2>{sea.setup.trump}</h2>
            <Choice
              kind="duel-choice sea-ready"
              label={sea.setup.trump}
              names={TRUMPS}
              texts={sea.setup.trumps}
              chosen={choices.beast ? 'kraken' : 'none'}
              choose={(name) => setChoices({ ...choices, beast: name === 'kraken' })}
            />
            <p class="hint-text">{sea.setup.trumpHelp[choices.beast ? 'kraken' : 'none']}</p>
          </section>
          <ArmyPick army={choices.army} choose={(army) => setChoices({ ...choices, army })} />
          <div class="sea-start">
            <ArmyCount army={choices.army} />
            <button type="button" class="button button-primary" disabled={!isArmy(choices.army)} onClick={start}>
              {sea.setup.start}
            </button>
          </div>
          <a class="button" href={routeHref({ name: 'chess2World' })}>
            {sea.toWorld}
          </a>
          <a class="button" href={routeHref({ name: 'chess2Duel' })}>
            {sea.toDuel}
          </a>
        </div>
      )}
      {loaded && (
        <div class="duel-panels">
          <Rules numbers={BIG.rules} />
          <Journal entries={journal} head={sea.journal.head} />
        </div>
      )}
    </div>
  );
}
