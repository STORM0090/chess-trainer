import { useEffect, useLayoutEffect, useState } from 'preact/hooks';
import { home as words } from '../i18n/chess2-home.ru';
import { routeHref, type Route } from '../router';
import { doorFound, forgetDoor } from '../storage/door';
import { lazyScreen } from '../ui/lazy';
import { signUrl } from './sea/ui/signs';
import { FRIGATE, KNIGHT, KRAKEN } from './sea/kinds';
import { showWorld } from './world-look.ts';
import './look.css';
import './home.css';

const Campaign = lazyScreen(() => import('./sea/ui/Chess2Campaign').then((file) => file.Chess2Campaign));
const Duel = lazyScreen(() => import('./ui/Chess2Screen').then((file) => file.Chess2Screen));
const Sea = lazyScreen(() => import('./sea/ui/Chess2Sea').then((file) => file.Chess2Sea));
const World = lazyScreen(() => import('./world/Chess2World').then((file) => file.WorldScreen));

export type Place = Extract<Route['name'], `chess2${string}`>;

function Home() {
  const [door, setDoor] = useState<'kept' | 'forgotten' | undefined>(() => (doorFound() ? 'kept' : undefined));
  return (
    <div class="screen list-screen home2">
      <h1 class="screen-title">{words.name}</h1>
      <p class="home2-intro">{words.intro}</p>
      <a class="home2-card home2-campaign" href={routeHref({ name: 'chess2Campaign' })}>
        <span class="home2-title">{words.campaign}</span>
        <span class="home2-help">{words.campaignHelp}</span>
        <span class="home2-signs" aria-hidden="true">
          {[KNIGHT, FRIGATE, KRAKEN].map((kind) => (
            <img key={kind} src={signUrl(kind, kind === KRAKEN ? 1 : 0)} alt="" />
          ))}
        </span>
      </a>
      <a class="home2-card home2-sea" href={routeHref({ name: 'chess2Sea' })}>
        <span class="home2-title">{words.sea}</span>
        <span class="home2-help">{words.seaHelp}</span>
      </a>
      <a class="home2-card home2-duel" href={routeHref({ name: 'chess2Duel' })}>
        <span class="home2-title">{words.duel}</span>
        <span class="home2-help">{words.duelHelp}</span>
      </a>
      <a class="button home2-back" href={routeHref({ name: 'today' })}>
        {words.back}
      </a>
      {door === 'kept' && (
        <button
          type="button"
          class="button button-quiet home2-back"
          onClick={() => {
            forgetDoor();
            setDoor('forgotten');
          }}
        >
          {words.forget}
        </button>
      )}
      {door === 'forgotten' && (
        <p class="hint-text" role="status">
          {words.forgotten}
        </p>
      )}
    </div>
  );
}

/** Everything of Chess 2 that is a page: its header, its colours, and the page that is open. */
export function Chess2({ place }: { place: Place }) {
  // Whoever comes by an address finds the same world, and leaves it on every way out.
  useLayoutEffect(() => {
    showWorld('chess2');
    return () => showWorld('trainer');
  }, []);
  useEffect(() => {
    const before = document.title;
    document.title = words.name;
    return () => {
      document.title = before;
    };
  }, []);
  return (
    <>
      <header class="header">
        <a class="header-title" href={routeHref({ name: 'chess2' })}>
          {words.name}
        </a>
        <nav class="nav">
          <a href={routeHref({ name: 'chess2Campaign' })} aria-current={place === 'chess2Campaign' ? 'page' : undefined}>
            {words.nav.campaign}
          </a>
          <a href={routeHref({ name: 'chess2Sea' })} aria-current={place === 'chess2Sea' || place === 'chess2World' ? 'page' : undefined}>
            {words.nav.sea}
          </a>
          <a href={routeHref({ name: 'chess2Duel' })} aria-current={place === 'chess2Duel' ? 'page' : undefined}>
            {words.nav.duel}
          </a>
        </nav>
      </header>
      <main class="main">{{ chess2: <Home />, chess2Campaign: <Campaign />, chess2Duel: <Duel />, chess2Sea: <Sea />, chess2World: <World /> }[place]}</main>
    </>
  );
}
