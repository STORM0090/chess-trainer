import { useLayoutEffect, useRef } from 'preact/hooks';
import { moveFeedback } from '../../ui/feedback';
import { createGrip } from './grip.ts';
import type { Point } from './king.ts';
import { ballAt, leverPicture, VIEW } from './picture.ts';
import { leverSound } from './sounds.ts';
import './chess2-lever.css';

/** A finger that moved less than this only tapped. */
const TAP_PX = 6;

/** A lever on its plate. It is pulled with a finger, or moved with Enter; a tap only shakes it. `down`: it stands at the lower end. */
export function Lever({ down = false, label, gives }: { down?: boolean; label: string; gives: (at: Point) => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const latest = useRef(gives);
  latest.current = gives;
  const start = useRef<() => void>(undefined);

  // Before the first picture: whoever sees the lever, or hears its name, can move it at once.
  useLayoutEffect(() => {
    const element = button.current;
    if (!element) return;
    const picture = leverPicture(true);
    element.append(picture.element);
    const closing = new AbortController();
    const { signal } = closing;
    const grip = createGrip(() => {
      moveFeedback({ sound: 'capture', capture: true }, true);
      leverSound('clunk');
      const box = picture.element.getBoundingClientRect();
      latest.current({ x: box.left + (-VIEW.left / VIEW.width) * box.width, y: box.top + (-VIEW.top / VIEW.height) * box.height });
    });
    let frame = 0;
    const show = (at: number): void => picture.pose(down ? 1 - at : at);
    const tick = (now: number): void => {
      show(grip.step(now));
      frame = grip.still ? 0 : requestAnimationFrame(tick);
    };
    const wake = (): void => {
      if (frame === 0) frame = requestAnimationFrame(tick);
    };
    show(0);

    let from: number | undefined;
    const listen = <Name extends keyof HTMLElementEventMap>(name: Name, react: (event: HTMLElementEventMap[Name]) => void): void =>
      element.addEventListener(name, react as EventListener, { signal });
    listen('pointerdown', (event) => {
      if (event.button !== 0 || from !== undefined) return;
      element.setPointerCapture(event.pointerId);
      from = event.clientY;
      grip.hold(true);
      wake();
    });
    listen('pointermove', (event) => {
      if (from === undefined) return;
      const unit = picture.element.clientWidth / VIEW.width;
      const way = (ballAt(1).y - ballAt(0).y) * unit * (down ? -1 : 1);
      grip.pull((event.clientY - from) / way);
      wake();
    });
    const release = (event: PointerEvent): void => {
      if (from === undefined) return;
      if (Math.abs(event.clientY - from) < TAP_PX) grip.nudge();
      from = undefined;
      grip.hold(false);
      wake();
    };
    listen('pointerup', release);
    listen('pointercancel', release);
    start.current = () => {
      grip.pull(1);
      wake();
    };
    return () => {
      closing.abort();
      cancelAnimationFrame(frame);
      picture.element.remove();
    };
  }, [down]);

  return (
    <button
      type="button"
      class="lever"
      aria-label={label}
      ref={button}
      // A finger has done its work already; a key and a screen reader have no finger.
      onClick={(event) => event.detail === 0 && start.current?.()}
    />
  );
}
