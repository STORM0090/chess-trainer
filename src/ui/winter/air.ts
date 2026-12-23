// Snow in the air over one board: flakes that fall without end, and the crumbs that a piece shakes
// off. Places are parts of the board, from 0 to 1.

interface Flake {
  x: number;
  y: number;
  /** From 0, far away, small and slow, to 1. */
  near: number;
  phase: number;
}

interface Crumb {
  x: number;
  y: number;
  right: number;
  down: number;
  size: number;
  /** Seconds that it has been in the air, and how long it stays there. */
  age: number;
  life: number;
}

const FLAKES = 38;
/** Slow flakes need no more frames, and a phone stays cool. */
const FRAME_MS = 1000 / 30;
const GRAVITY = 0.62;

export interface Air {
  canvas: HTMLCanvasElement;
  /** Crumbs of snow from this place, `amount` from 0 to 1. */
  puff(x: number, y: number, amount: number): void;
  /** Lets the snow fall, or stops it where it is. */
  run(on: boolean): void;
  resize(pixels: number): void;
}

/** A soft white dot with a faint shadow, without which it would vanish over white snow. */
function drawDot(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  // It stays in the memory of the page, so it is still there when the graphics chip has lost its own.
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return canvas;
  const blot = (x: number, y: number, radius: number, rgb: string, alpha: number) => {
    const dot = context.createRadialGradient(x, y, 0, x, y, radius);
    dot.addColorStop(0, `rgb(${rgb} / ${alpha})`);
    dot.addColorStop(0.5, `rgb(${rgb} / ${alpha * 0.85})`);
    dot.addColorStop(1, `rgb(${rgb} / 0)`);
    context.fillStyle = dot;
    context.fillRect(0, 0, 32, 32);
  };
  blot(17.5, 18.5, 13, '70 100 145', 0.32);
  blot(15, 14.5, 11, '255 255 255', 1);
  return canvas;
}

export function createAir(): Air {
  const canvas = document.createElement('canvas');
  canvas.className = 'snow-air';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  const dot = drawDot();
  const flakes: Flake[] = Array.from({ length: FLAKES }, () => ({
    x: Math.random(),
    y: Math.random(),
    near: Math.random() ** 1.6,
    phase: Math.random() * 6.28,
  }));
  let crumbs: Crumb[] = [];
  let running = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let last = 0;
  let time = 0;

  const put = (x: number, y: number, size: number, alpha: number) => {
    if (!context) return;
    const across = size * canvas.width;
    context.globalAlpha = alpha;
    context.drawImage(dot, x * canvas.width - across / 2, y * canvas.height - across / 2, across, across);
  };

  const step = (now: number) => {
    // After a pause the snow goes on from where it was, without a jump.
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    time += seconds;
    context?.clearRect(0, 0, canvas.width, canvas.height);
    const wind = 0.012 * Math.sin(time * 0.23) + 0.006;
    for (const flake of flakes) {
      flake.y += (0.05 + 0.085 * flake.near) * seconds;
      flake.x += (wind + 0.02 * Math.sin(time * (0.6 + flake.near) + flake.phase)) * (0.5 + flake.near) * seconds;
      if (flake.y > 1.02) {
        flake.y = -0.02;
        flake.x = Math.random();
      }
      flake.x -= Math.floor((flake.x + 0.02) / 1.04) * 1.04;
      put(flake.x, flake.y, 0.0105 + 0.014 * flake.near, 0.5 + 0.4 * flake.near);
    }
    crumbs = crumbs.filter((crumb) => (crumb.age += seconds) < crumb.life);
    for (const crumb of crumbs) {
      crumb.down += GRAVITY * seconds;
      crumb.x += crumb.right * seconds;
      crumb.y += crumb.down * seconds;
      put(crumb.x, crumb.y, crumb.size, 0.95 * (1 - (crumb.age / crumb.life) ** 2));
    }
    next();
  };

  const next = () => {
    if (!running) return;
    // A timer first: asking for every frame of a fast screen would keep the phone awake.
    timer = setTimeout(() => (frame = requestAnimationFrame(step)), FRAME_MS - 4);
  };

  return {
    canvas,
    puff(x, y, amount) {
      if (!running) return;
      for (let i = 0; i < 4 + 14 * amount; i++) {
        const side = Math.random() * 2 - 1;
        crumbs.push({
          x: x + side * 0.03,
          y: y - Math.random() * 0.045,
          right: side * (0.05 + 0.09 * Math.random()),
          down: -0.03 - 0.12 * Math.random(),
          size: 0.012 + 0.018 * Math.random(),
          age: 0,
          life: 0.35 + 0.3 * Math.random(),
        });
      }
    },
    run(on) {
      if (on === running) return;
      running = on;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      last = performance.now();
      if (on) frame = requestAnimationFrame(step);
    },
    resize(pixels) {
      if (canvas.width === pixels) return;
      canvas.width = pixels;
      canvas.height = pixels;
    },
  };
}
