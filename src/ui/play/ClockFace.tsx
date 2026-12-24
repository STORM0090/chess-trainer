import { useEffect, useRef, useState } from 'preact/hooks';
import type { Color } from '../../core/chess-helpers';
import { clockText, timeLeft, type Clocks } from '../../core/clock';
import { fmt, t } from '../../i18n';

const TICK_MS = 100;
const LOW_MS = 10_000;

interface ClockFaceProps {
  clocks: Clocks;
  side: Color;
  name: string;
  /** Called when the time of this side is up; without it the clock just stops at zero. */
  onZero?: () => void;
}

/** The clock of one side. Only this line is drawn again while it runs, not the board. */
export function ClockFace({ clocks, side, name, onZero }: ClockFaceProps) {
  const [, tick] = useState('');
  const zero = useRef(onZero);
  zero.current = onZero;
  const running = clocks.running === side;
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      const left = timeLeft(clocks, side, Date.now());
      tick(clockText(left));
      if (left > 0) return;
      clearInterval(timer);
      zero.current?.();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [clocks, side, running]);
  const left = timeLeft(clocks, side, Date.now());
  const text = clockText(left);
  return (
    <div class="clock-row">
      <span>{name}</span>
      <span
        role="timer"
        aria-label={fmt(t.play.clockOf, { who: name, time: text })}
        class={`clock${running ? ' clock-running' : ''}${left < LOW_MS ? ' clock-low' : ''}`}
      >
        {text}
      </span>
    </div>
  );
}
