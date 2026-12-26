import { TRIAL } from '../../build-info';
import { t } from '../../i18n';
import { routeHref, type Route } from '../../router';
import { doorFound } from '../../storage/door';
import { lazyScreen } from '../lazy';

type Target = Exclude<Route, { name: 'notFound' }>;

const LINKS: { route: Target; key: 'play' | 'games' | 'pieces' | 'style' | 'board' | 'settings' | 'data' | 'diag' | 'licenses' }[] = [
  { route: { name: 'play' }, key: 'play' },
  { route: { name: 'games' }, key: 'games' },
  { route: { name: 'pieces' }, key: 'pieces' },
  { route: { name: 'style' }, key: 'style' },
  { route: { name: 'settings' }, key: 'settings' },
  { route: { name: 'data' }, key: 'data' },
  { route: { name: 'board' }, key: 'board' },
  { route: { name: 'diag' }, key: 'diag' },
  { route: { name: 'licenses' }, key: 'licenses' },
];

/** The way to the hidden mode, for those who have found it in a lost game. */
const Chess2Card = lazyScreen(() => import('../../chess2/flip/Card').then((file) => file.Card), true);

/** Everything that is not daily practice: settings, the progress file, the free board. */
export function MoreScreen() {
  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.more.title}</h1>
      {TRIAL && doorFound() && (
        <div class="more-door">
          <Chess2Card />
        </div>
      )}
      <ul class="trap-list">
        {LINKS.map(({ route, key }) => (
          <li key={key}>
            <a class="trap-card" href={routeHref(route)}>
              <span class="trap-card-text">
                <span class="trap-card-title">{t.more.links[key].title}</span>
                <span class="trap-card-meta">{t.more.links[key].help}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
