import { TRIAL } from '../../build-info';
import { hasPlayed } from '../../core/daily';
import { t } from '../../i18n';
import { routeHref, type Route } from '../../router';
import { leverFound } from '../../storage/lever';
import { useStore } from '../../storage/store';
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

/** The door to the hidden mode: it is at the end until it was opened, and then at the top. */
const Shield = lazyScreen(() => import('../../chess2/lever/Shield').then((file) => file.Shield), true);

/** Everything that is not daily practice: settings, the progress file, the free board. */
export function MoreScreen() {
  const { days } = useStore().data;
  const isFound = TRIAL && leverFound();
  return (
    <div class="screen list-screen">
      <h1 class="screen-title">{t.more.title}</h1>
      {isFound && <Shield />}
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
      {TRIAL && !isFound && hasPlayed(days) && <Shield />}
    </div>
  );
}
