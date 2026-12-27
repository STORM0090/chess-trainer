import { useEffect, useState } from 'preact/hooks';
import { t } from './i18n';
import { TRIAL } from './build-info';
import { applyUpdate, dismissPwaNotice, getPwaState, subscribePwa } from './pwa';
import { parseRoute, routeHref, type Route } from './router';
import { useStore } from './storage/store';
import { ChainScreen } from './ui/screens/ChainScreen';
import { LearnScreen } from './ui/screens/LearnScreen';
import { MoreScreen } from './ui/screens/MoreScreen';
import { SessionScreen } from './ui/screens/SessionScreen';
import { TodayScreen } from './ui/screens/TodayScreen';
import { PuzzlesScreen } from './ui/screens/PuzzlesScreen';
import { PuzzleThemeScreen } from './ui/screens/PuzzleThemeScreen';
import { ReviewScreen } from './ui/screens/ReviewScreen';
import { TrapListScreen } from './ui/screens/TrapListScreen';
import { TrapScreen } from './ui/screens/TrapScreen';
import { lazyScreen } from './ui/lazy';

// Loaded when opened: the daily session needs none of these.
const PlayScreen = lazyScreen(() => import('./ui/screens/PlayScreen').then((file) => file.PlayScreen));
const PlayTrapScreen = lazyScreen(() => import('./ui/screens/PlayScreen').then((file) => file.PlayTrapScreen));
const GamesScreen = lazyScreen(() => import('./ui/screens/GamesScreen').then((file) => file.GamesScreen));
const GamesPracticeScreen = lazyScreen(() => import('./ui/screens/GamesScreen').then((file) => file.GamesPracticeScreen));
const ReportScreen = lazyScreen(() => import('./ui/report/ReportScreen').then((file) => file.ReportScreen));
const ReportMovesScreen = lazyScreen(() => import('./ui/report/ReportMovesScreen').then((file) => file.ReportMovesScreen));
const BoardScreen = lazyScreen(() => import('./ui/screens/BoardScreen').then((file) => file.BoardScreen));
const PiecesScreen = lazyScreen(() => import('./ui/screens/PiecesScreen').then((file) => file.PiecesScreen));
const StyleScreen = lazyScreen(() => import('./ui/screens/StyleScreen').then((file) => file.StyleScreen));
const DataScreen = lazyScreen(() => import('./ui/screens/DataScreen').then((file) => file.DataScreen));
const DiagScreen = lazyScreen(() => import('./ui/screens/DiagScreen').then((file) => file.DiagScreen));
const LicensesScreen = lazyScreen(() => import('./ui/screens/LicensesScreen').then((file) => file.LicensesScreen));
const SettingsScreen = lazyScreen(() => import('./ui/screens/SettingsScreen').then((file) => file.SettingsScreen));
const EndingsScreen = lazyScreen(() => import('./ui/screens/EndingScreen').then((file) => file.EndingsScreen));
const EndingScreen = lazyScreen(() => import('./ui/screens/EndingScreen').then((file) => file.EndingScreen));
/** The hidden mode: only previews and test builds have it. */
const Chess2 = lazyScreen(() => import('./chess2/Chess2').then((file) => file.Chess2));
const Intro = lazyScreen(() => import('./intro/Intro').then((file) => file.Intro));
const PuzzleTestScreen = lazyScreen(() => import('./ui/screens/PuzzleTestScreen').then((file) => file.PuzzleTestScreen));

function useRoute(): Route {
  const [first] = useState(location.hash);
  const [route, setRoute] = useState(() => parseRoute(first));
  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(location.hash));
    window.addEventListener('hashchange', onHashChange);
    // The address may have changed between the first render and this effect.
    if (location.hash !== first) onHashChange();
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);
  return route;
}

function PwaNotice() {
  const [state, setState] = useState(getPwaState);
  useEffect(() => subscribePwa(setState), []);

  if (!state.updateAvailable && !state.offlineReady) return null;
  return (
    <div class="notice" role="status">
      <span>{state.updateAvailable ? t.pwa.updateAvailable : t.pwa.offlineReady}</span>
      {state.updateAvailable ? (
        <button type="button" class="button button-primary" onClick={applyUpdate}>
          {t.pwa.update}
        </button>
      ) : (
        <button type="button" class="button" onClick={dismissPwaNotice}>
          {t.pwa.dismiss}
        </button>
      )}
    </div>
  );
}

/** Says so when progress cannot be saved, instead of losing it silently. */
function StorageNotice() {
  const { storage } = useStore();
  if (storage === 'saved') return null;
  return (
    <div class="notice notice-warning" role="alert">
      <span>{t.storage[storage]}</span>
      {storage === 'newer' && (
        <a class="button" href={routeHref({ name: 'data' })}>
          {t.storage.saveFile}
        </a>
      )}
    </div>
  );
}

function NotFound() {
  return (
    <div class="screen">
      <h1 class="screen-title">{t.notFound.title}</h1>
      <a class="button button-primary" href={routeHref({ name: 'today' })}>
        {t.notFound.back}
      </a>
    </div>
  );
}

function Screen({ route }: { route: Route }) {
  switch (route.name) {
    case 'today':
      return <TodayScreen />;
    case 'session':
      return <SessionScreen />;
    case 'more':
      return <MoreScreen />;
    case 'games':
      return <GamesScreen />;
    case 'gamesPractice':
      return <GamesPracticeScreen />;
    case 'report':
      return <ReportScreen />;
    case 'reportMoves':
      return <ReportMovesScreen />;
    case 'play':
      return <PlayScreen />;
    case 'playTrap':
      return <PlayTrapScreen key={route.id} id={route.id} />;
    case 'settings':
      return <SettingsScreen />;
    case 'licenses':
      return <LicensesScreen />;
    case 'traps':
      return <TrapListScreen />;
    case 'trap':
      return <TrapScreen id={route.id} />;
    case 'learn':
      return <LearnScreen id={route.id} />;
    case 'chain':
      return <ChainScreen id={route.id} />;
    case 'review':
      return <ReviewScreen id={route.id} />;
    case 'puzzles':
      return <PuzzlesScreen />;
    case 'puzzleTest':
      return <PuzzleTestScreen />;
    case 'puzzleTheme':
      return <PuzzleThemeScreen theme={route.theme} />;
    case 'endings':
      return <EndingsScreen />;
    case 'ending':
      return <EndingScreen key={route.ending} ending={route.ending} />;
    case 'board':
      return <BoardScreen />;
    case 'pieces':
      return <PiecesScreen />;
    case 'style':
      return <StyleScreen />;
    case 'data':
      return <DataScreen />;
    case 'diag':
      return <DiagScreen />;
    default:
      return <NotFound />;
  }
}

export function App() {
  const route = useRoute();
  const inTraps = ['traps', 'trap', 'learn', 'chain', 'review', 'playTrap'].includes(route.name);
  const inPuzzles = ['puzzles', 'puzzleTest', 'puzzleTheme', 'endings', 'ending'].includes(route.name);
  const inToday = route.name === 'today' || route.name === 'session';
  const inMore = ['more', 'settings', 'data', 'diag', 'board', 'pieces', 'style', 'play', 'licenses', 'games', 'gamesPractice', 'report', 'reportMoves'].includes(route.name);
  // A new screen starts at the top; without this the page keeps the scroll of the previous one.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, 'id' in route ? route.id : '', 'theme' in route ? route.theme : '', 'ending' in route ? route.ending : '']);
  if (TRIAL && (route.name === 'chess2' || route.name === 'chess2Campaign' || route.name === 'chess2Duel' || route.name === 'chess2Sea' || route.name === 'chess2World')) {
    return (
      <>
        <PwaNotice />
        <Chess2 place={route.name} />
      </>
    );
  }
  // The launch intro is not finished either: it is only looked at in previews.
  if (TRIAL && route.name === 'intro') {
    return (
      <>
        <PwaNotice />
        <Intro />
      </>
    );
  }
  return (
    <>
      <header class="header">
        <span class="header-title">{t.appTitle}</span>
        <nav class="nav">
          <a href={routeHref({ name: 'today' })} aria-current={inToday ? 'page' : undefined}>
            {t.nav.today}
          </a>
          <a href={routeHref({ name: 'traps' })} aria-current={inTraps ? 'page' : undefined}>
            {t.nav.traps}
          </a>
          <a href={routeHref({ name: 'puzzles' })} aria-current={inPuzzles ? 'page' : undefined}>
            {t.nav.puzzles}
          </a>
          <a href={routeHref({ name: 'more' })} aria-current={inMore ? 'page' : undefined}>
            {t.nav.more}
          </a>
        </nav>
      </header>
      <PwaNotice />
      <StorageNotice />
      <main class="main">
        <Screen route={route} />
      </main>
    </>
  );
}
