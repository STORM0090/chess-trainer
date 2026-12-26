// Which of the two worlds the page looks like. The colours and forms of Chess 2 are in look.css.

export type World = 'trainer' | 'chess2';

/** The colour around the page on a phone, as in index.html; that of Chess 2 is the one of its header. */
const FRAME: Record<World, string> = { trainer: '#1f2937', chess2: '#2c1d57' };

export function showWorld(world: World): void {
  const root = document.documentElement;
  if (world === 'chess2') root.dataset.world = world;
  else delete root.dataset.world;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', FRAME[world]);
}
