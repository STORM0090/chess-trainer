// The big map on a canvas: living water, land, fog, pieces, marks and what flies about. It draws a
// frame when something has changed; the water alone moves slowly, and only while somebody looks.

import { CELLS, HEIGHT, UNKNOWN, WIDTH, xOf, yOf } from '../map';
import { armsAt } from '../beast';
import { KING, KRAKEN, PIRATE_SHIP, SHIELD, kindOf } from '../kinds';
import { RAID_NEWS } from '../pirates';
import { DAWN, isWater, passengersOf, type Happening, type Owner, type State } from '../state';
import type { Camera, Room } from './camera';
import { Ground, shoalPicture } from './ground';
import { signPicture } from './signs';

/** What a cell is marked with: where a piece can go, whom it hits, where an ability works, where the enemy reaches. */
export type MarkKind = 'go' | 'maybe' | 'hit' | 'use' | 'foe' | 'chosen' | 'last';
export interface Marked {
  cell: number;
  kind: MarkKind;
}

export interface Scene {
  view: State;
  marks: readonly Marked[];
}

interface Flight {
  from: number;
  start: number;
}
interface Spark {
  what: 'splash' | 'burst' | 'boom' | 'smoke' | 'frost' | 'words';
  at: number;
  start: number;
  lasts: number;
  words?: string;
}

const FLIGHT_MS = 230;
const FOG_MS = 320;
/** Pictures of the sea in a second while nothing else moves. */
const CALM_FPS = 9;
/** The sea falls asleep when nobody has touched the map for so long: the phone stays cool. */
const ASLEEP_MS = 45_000;

export const TEAM: Record<Owner, string> = { 0: '#2f6fe0', 1: '#d0402c', 2: '#4a0d14' };

export class Stage {
  camera: Camera = { x: 0, y: 0, size: 44 };
  room: Room = { width: 1, height: 1, covered: 0 };
  private readonly pen: CanvasRenderingContext2D;
  private readonly ground = new Ground();
  private shoal: HTMLCanvasElement | undefined;
  private readonly waves: CanvasPattern;
  private readonly fogPicture = document.createElement('canvas');
  private readonly fogPen: CanvasRenderingContext2D;
  private readonly fogNow = new Float32Array(CELLS).fill(1);
  private readonly fogGoal = new Float32Array(CELLS).fill(1);
  private fogMoving = false;
  private scene: Scene | undefined;
  private readonly flights = new Map<number, Flight>();
  private sparks: Spark[] = [];
  private frame = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private last = 0;
  private touched = performance.now();
  private density = 1;
  private awake = false;
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly moved: (camera: Camera) => void,
  ) {
    this.pen = canvas.getContext('2d') as CanvasRenderingContext2D;
    this.fogPicture.width = WIDTH + 2;
    this.fogPicture.height = HEIGHT + 2;
    this.fogPen = this.fogPicture.getContext('2d') as CanvasRenderingContext2D;
    this.waves = this.pen.createPattern(waveTile(), 'repeat') as CanvasPattern;
  }

  resize(room: Room, density: number): void {
    this.room = room;
    this.density = Math.min(2.5, density);
    this.canvas.width = Math.round(room.width * this.density);
    this.canvas.height = Math.round(room.height * this.density);
    this.draw();
  }

  look(camera: Camera): void {
    this.camera = camera;
    this.touch();
    this.moved(camera);
    this.ask();
  }

  /** Somebody is here: the sea wakes up. */
  touch(): void {
    this.touched = performance.now();
    this.ask();
  }

  /** The canvas is on the screen, or it is not. */
  show(seen: boolean): void {
    this.awake = seen;
    if (seen) this.touch();
    else {
      cancelAnimationFrame(this.frame);
      clearTimeout(this.timer);
      this.frame = 0;
      this.timer = undefined;
    }
  }

  /** The battle has changed; `happened` is what the player may see of it. */
  put(scene: Scene, happened: readonly Happening[] = []): void {
    const now = performance.now();
    if (scene.view !== this.scene?.view) {
      this.ground.update(scene.view);
      this.shoal = shoalPicture(scene.view.terrain);
      this.fog(scene.view);
      for (const event of happened) this.play(event, now);
    }
    this.scene = scene;
    this.ask();
  }

  private fog({ known, seen, round }: State): void {
    for (let cell = 0; cell < CELLS; cell++) {
      this.fogGoal[cell] = seen[0][cell] || round >= DAWN ? 0 : known[0][cell] === UNKNOWN ? 1 : 0.52;
    }
    if (this.scene && !this.still.matches) this.fogMoving = true;
    else {
      this.fogNow.set(this.fogGoal);
      this.fogMoving = false;
    }
    this.fogPaint();
  }

  private fogPaint(): void {
    // One pixel for a cell and one around the map; the screen makes the edges soft.
    const pixels = this.fogPen.createImageData(WIDTH + 2, HEIGHT + 2);
    for (let row = 0; row < HEIGHT + 2; row++) {
      for (let column = 0; column < WIDTH + 2; column++) {
        const x = Math.min(WIDTH - 1, Math.max(0, column - 1));
        const y = Math.min(HEIGHT - 1, Math.max(0, row - 1));
        const cell = y * WIDTH + x;
        const cloud = ((x * 7 + y * 13 + ((x * y) % 5)) % 9) * 2;
        pixels.data.set([52 + cloud, 63 + cloud, 84 + cloud, 255 * (this.fogNow[cell] as number)], (row * (WIDTH + 2) + column) * 4);
      }
    }
    this.fogPen.putImageData(pixels, 0, 0);
  }

  private play(event: Happening, now: number): void {
    const { what, at, from, id, n } = event;
    const spark = (kind: Spark['what'], lasts: number, words?: string) =>
      this.sparks.push({ what: kind, at, start: now, lasts, ...(words ? { words } : {}) });
    switch (what) {
      case 'go':
      case 'board':
      case 'land':
      case 'pull':
      case 'throw':
        if (id !== undefined && from !== undefined && !this.still.matches) this.flights.set(id, { from, start: now });
        if (what === 'board' || (what === 'go' && isWater(this.scene?.view.terrain[at] ?? 0))) spark('splash', 500);
        return;
      case 'sink':
      case 'build':
      case 'melt':
      case 'dive':
      case 'raid':
        spark('splash', 900);
        return;
      case 'surface':
      case 'strike':
        // The whole sea around it boils.
        for (const cell of armsAt(at)) this.sparks.push({ what: 'splash', at: cell, start: now + (cell === at ? 0 : 120), lasts: 1100 });
        return;
      case 'hit':
      case 'block':
        spark('burst', 420);
        return;
      case 'boom':
      case 'fall':
        spark('boom', 650);
        return;
      case 'shoot':
      case 'hire':
      case 'swap':
        spark('smoke', 500);
        return;
      case 'freeze':
        spark('frost', 700);
        return;
      case 'coins':
        spark('words', 1300, `+${n ?? 0}`);
        return;
      default:
    }
  }

  private ask(): void {
    if (this.frame === 0 && this.awake) {
      clearTimeout(this.timer);
      this.timer = undefined;
      this.frame = requestAnimationFrame((time) => {
        this.frame = 0;
        this.step(time);
      });
    }
  }

  private step(time: number): void {
    const passed = Math.min(100, time - this.last);
    this.last = time;
    if (this.fogMoving) {
      this.fogMoving = false;
      for (let cell = 0; cell < CELLS; cell++) {
        const gap = (this.fogGoal[cell] as number) - (this.fogNow[cell] as number);
        if (gap === 0) continue;
        const most = passed / FOG_MS;
        this.fogNow[cell] = Math.abs(gap) <= most ? (this.fogGoal[cell] as number) : (this.fogNow[cell] as number) + Math.sign(gap) * most;
        this.fogMoving = true;
      }
      this.fogPaint();
    }
    this.draw(time);
    if (!this.awake) return;
    if (this.fogMoving || this.flights.size > 0 || this.sparks.length > 0) this.ask();
    else if (!this.still.matches && time - this.touched < ASLEEP_MS) {
      this.timer ??= setTimeout(() => {
        this.timer = undefined;
        this.ask();
      }, 1000 / CALM_FPS);
    }
  }

  private draw(time = performance.now()): void {
    const { pen, scene, camera, room, density } = this;
    if (!scene) return;
    const { view } = scene;
    const { size } = camera;
    pen.setTransform(density, 0, 0, density, 0, 0);
    // Pixels of the screen for the pictures that must not slip against each other.
    const left = -Math.round(camera.x * size * density) / density;
    const top = -Math.round(camera.y * size * density) / density;
    const wide = WIDTH * size;
    const high = HEIGHT * size;

    pen.fillStyle = '#1d6f97';
    pen.fillRect(0, 0, room.width, room.height);
    pen.imageSmoothingEnabled = true;
    if (this.shoal) pen.drawImage(this.shoal, left, top, wide, high);
    const drift = this.still.matches ? 0 : time / 1000;
    const scale = size / 44;
    for (const [speed, slow, alpha] of [[5, 2, 0.5], [-3, 3, 0.32]] as const) {
      this.waves.setTransform(new DOMMatrix([scale, 0, 0, scale, left + speed * drift, top + slow * Math.sin(drift / 2)]));
      pen.globalAlpha = alpha;
      pen.fillStyle = this.waves;
      pen.fillRect(0, 0, room.width, room.height);
    }
    pen.globalAlpha = 1;

    pen.save();
    pen.translate(left, top);
    pen.scale(size, size);
    pen.lineCap = 'round';
    const breath = 0.5 + 0.5 * Math.sin(drift * 1.4);
    pen.strokeStyle = `rgb(255 255 255 / ${0.25 + 0.15 * breath})`;
    pen.lineWidth = 0.22 + 0.1 * breath;
    pen.stroke(this.ground.shore);
    pen.strokeStyle = 'rgb(255 255 255 / 0.65)';
    pen.lineWidth = 0.09;
    pen.stroke(this.ground.shore);
    pen.restore();

    pen.drawImage(this.ground.picture, left, top, wide, high);

    pen.save();
    pen.translate(left, top);
    pen.scale(size, size);
    this.things(view, drift);
    // It never comes up far from the player's pieces, so the fog does not hide it.
    this.beast(view, drift);
    this.drawMarks(scene, true);
    this.pieces(view, time);
    pen.restore();

    // The fog lies over everything that stands on the map.
    const edge = size;
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(this.fogPicture, left - edge, top - edge, wide + 2 * edge, high + 2 * edge);
    // Nothing lies beyond the edge of the map.
    pen.fillStyle = '#2b3549';
    pen.beginPath();
    pen.rect(0, 0, room.width, room.height);
    pen.rect(left, top, wide, high);
    pen.fill('evenodd');

    pen.save();
    pen.translate(left, top);
    pen.scale(size, size);
    this.drawMarks(scene, false);
    this.dangers(view, drift);
    this.raid(view, drift);
    this.fly(time);
    pen.restore();
  }

  /** Docks, mills, lamps and mines. */
  private things(view: State, drift: number): void {
    const { pen } = this;
    for (const side of [0, 1] as const) {
      for (const dock of view.map.docks[side]) {
        if (view.terrain[dock] === UNKNOWN) continue;
        pen.save();
        pen.translate(xOf(dock), yOf(dock));
        pen.fillStyle = '#a97a45';
        pen.fillRect(0.08, 0.2, 0.84, 0.6);
        pen.fillStyle = '#8b6234';
        for (const plank of [0.36, 0.52, 0.68]) pen.fillRect(0.08, plank, 0.84, 0.03);
        pen.fillStyle = TEAM[side];
        pen.fillRect(0.08, 0.2, 0.12, 0.6);
        pen.fillRect(0.8, 0.2, 0.12, 0.6);
        pen.restore();
      }
    }
    for (const { at, owner, left } of view.mills) {
      pen.save();
      pen.translate(xOf(at) + 0.5, yOf(at) + 0.5);
      pen.fillStyle = '#f3ead6';
      pen.strokeStyle = '#5c452c';
      pen.lineWidth = 0.04;
      pen.beginPath();
      pen.moveTo(-0.2, 0.42);
      pen.lineTo(-0.13, -0.14);
      pen.lineTo(0.13, -0.14);
      pen.lineTo(0.2, 0.42);
      pen.closePath();
      pen.fill();
      pen.stroke();
      pen.fillStyle = owner === -1 ? '#9a9a9a' : TEAM[owner];
      pen.beginPath();
      pen.moveTo(-0.19, -0.12);
      pen.lineTo(0, -0.34);
      pen.lineTo(0.19, -0.12);
      pen.closePath();
      pen.fill();
      pen.stroke();
      // Its sails turn only while it has coins for somebody.
      pen.translate(0, -0.12);
      pen.rotate(owner !== -1 && left > 0 ? drift * 0.6 : 0.4);
      pen.fillStyle = 'rgb(255 255 255 / 0.9)';
      for (let sail = 0; sail < 4; sail++) {
        pen.rotate(Math.PI / 2);
        pen.fillRect(0.03, -0.05, 0.38, 0.12);
        pen.strokeRect(0.03, -0.05, 0.38, 0.12);
      }
      pen.restore();
    }
    for (const { at, owner } of view.lamps) {
      const [x, y] = [xOf(at) + 0.5, yOf(at) + 0.5];
      const glow = pen.createRadialGradient(x, y, 0.05, x, y, 0.5);
      glow.addColorStop(0, 'rgb(255 226 120 / 0.95)');
      glow.addColorStop(1, 'rgb(255 200 60 / 0)');
      pen.fillStyle = glow;
      pen.fillRect(x - 0.5, y - 0.5, 1, 1);
      pen.fillStyle = TEAM[owner];
      pen.fillRect(x - 0.05, y - 0.05, 0.1, 0.45);
      pen.fillStyle = '#ffe07a';
      pen.beginPath();
      pen.arc(x, y - 0.12, 0.13, 0, 7);
      pen.fill();
    }
    for (const { at, owner } of view.mines) {
      const [x, y] = [xOf(at) + 0.5, yOf(at) + 0.5];
      pen.fillStyle = '#2b2430';
      pen.strokeStyle = TEAM[owner];
      pen.lineWidth = 0.06;
      pen.beginPath();
      pen.arc(x, y + 0.05, 0.2, 0, 7);
      pen.fill();
      pen.stroke();
      pen.fillStyle = '#ffb52e';
      pen.fillRect(x - 0.03, y - 0.28, 0.06, 0.12);
    }
  }

  private pieces(view: State, time: number): void {
    const { pen } = this;
    const flying: (() => void)[] = [];
    for (const piece of view.pieces) {
      if (!piece || piece.ship !== 0) continue;
      let [x, y] = [xOf(piece.at), yOf(piece.at)];
      const flight = this.flights.get(piece.id);
      let above = false;
      if (flight) {
        const part = (time - flight.start) / FLIGHT_MS;
        if (part >= 1) this.flights.delete(piece.id);
        else {
          const eased = 1 - (1 - Math.max(0, part)) ** 3;
          x = xOf(flight.from) + (x - xOf(flight.from)) * eased;
          y = yOf(flight.from) + (y - yOf(flight.from)) * eased;
          above = true;
        }
      }
      const done = piece.owner === 0 && view.side === 0 && piece.done;
      const paint = () => this.piece(view, piece.id, x, y, done);
      if (above) flying.push(paint);
      else paint();
    }
    for (const id of this.flights.keys()) if (!view.pieces[id] || view.pieces[id]?.ship !== 0) this.flights.delete(id);
    flying.forEach((paint) => paint());
    pen.globalAlpha = 1;
  }

  private piece(view: State, id: number, x: number, y: number, done: boolean): void {
    const { pen } = this;
    const piece = view.pieces[id];
    if (!piece) return;
    const { kind, owner, shield, frozen, rest } = piece;
    const afloat = isWater(view.terrain[piece.at] as number);
    pen.globalAlpha = done ? 0.62 : 1;
    pen.fillStyle = 'rgb(0 0 0 / 0.25)';
    pen.beginPath();
    pen.ellipse(x + 0.5, y + 0.86, 0.36, 0.12, 0, 0, 7);
    pen.fill();
    pen.fillStyle = TEAM[owner];
    pen.strokeStyle = 'rgb(255 255 255 / 0.85)';
    pen.lineWidth = 0.035;
    pen.beginPath();
    pen.arc(x + 0.5, y + 0.5, 0.455, 0, 7);
    pen.fill();
    pen.stroke();
    const picture = signPicture(kind, owner, () => this.ask());
    if (picture && kind === KRAKEN) pen.drawImage(picture, x - 0.22, y - 0.32, 1.44, 1.44);
    else if (picture) pen.drawImage(picture, x + 0.13, y + (afloat ? 0.1 : 0.11), 0.74, 0.74);
    pen.globalAlpha = 1;
    for (let mark = 0; mark < shield && kind !== KRAKEN; mark++) {
      pen.fillStyle = '#ffd84a';
      pen.strokeStyle = '#3a2c00';
      pen.lineWidth = 0.03;
      pen.beginPath();
      pen.roundRect(x + 0.68 - mark * 0.22, y + 0.74, 0.18, 0.2, [0.02, 0.02, 0.09, 0.09]);
      pen.fill();
      pen.stroke();
    }
    const load = kindOf(kind).room > 0 ? passengersOf(view, piece) : [];
    load.forEach((passenger, place) => {
      const small = signPicture(passenger.kind, owner, () => this.ask());
      pen.fillStyle = TEAM[owner];
      pen.beginPath();
      pen.arc(x + 0.19 + place * 0.62, y + 0.17, 0.2, 0, 7);
      pen.fill();
      if (small) pen.drawImage(small, x + 0.04 + place * 0.62, y + 0.02, 0.3, 0.3);
    });
    if (rest > 0 && owner === 0) badge(pen, x + 0.84, y + 0.16, `${rest}`, '#3d4a63');
    if (frozen > 0) {
      pen.fillStyle = 'rgb(190 232 255 / 0.62)';
      pen.strokeStyle = '#6fbbe6';
      pen.lineWidth = 0.05;
      pen.beginPath();
      pen.roundRect(x + 0.04, y + 0.04, 0.92, 0.92, 0.12);
      pen.fill();
      pen.stroke();
      badge(pen, x + 0.16, y + 0.16, `${frozen}`, '#2c86b8');
    }
    if (kind === KING) {
      pen.strokeStyle = '#ffd23d';
      pen.lineWidth = 0.05;
      pen.beginPath();
      pen.arc(x + 0.5, y + 0.5, 0.45, 0, 7);
      pen.stroke();
    }
    if (kind === SHIELD && shield === 0) badge(pen, x + 0.84, y + 0.84, '0', '#6b6b6b');
  }

  private drawMarks({ marks }: Scene, below: boolean): void {
    const { pen } = this;
    for (const { cell, kind } of marks) {
      const [x, y] = [xOf(cell), yOf(cell)];
      if ((kind === 'last' || kind === 'foe' || kind === 'chosen') !== below) continue;
      switch (kind) {
        case 'last':
          pen.fillStyle = 'rgb(255 214 0 / 0.36)';
          pen.fillRect(x, y, 1, 1);
          break;
        case 'foe':
          pen.fillStyle = 'rgb(200 30 30 / 0.38)';
          pen.fillRect(x, y, 1, 1);
          break;
        case 'chosen':
          pen.fillStyle = 'rgb(255 255 255 / 0.55)';
          pen.fillRect(x, y, 1, 1);
          pen.strokeStyle = '#ffd23d';
          pen.lineWidth = 0.08;
          pen.strokeRect(x + 0.04, y + 0.04, 0.92, 0.92);
          break;
        case 'go':
        case 'use':
          pen.fillStyle = kind === 'go' ? '#1f5fd0' : '#e07a00';
          pen.strokeStyle = '#fff';
          pen.lineWidth = 0.06;
          pen.beginPath();
          pen.arc(x + 0.5, y + 0.5, 0.17, 0, 7);
          pen.fill();
          pen.stroke();
          break;
        case 'maybe':
          pen.strokeStyle = '#dbe7ff';
          pen.lineWidth = 0.07;
          pen.setLineDash([0.12, 0.1]);
          pen.beginPath();
          pen.arc(x + 0.5, y + 0.5, 0.2, 0, 7);
          pen.stroke();
          pen.setLineDash([]);
          break;
        case 'hit':
          pen.strokeStyle = '#fff';
          pen.lineWidth = 0.14;
          pen.beginPath();
          pen.arc(x + 0.5, y + 0.5, 0.44, 0, 7);
          pen.stroke();
          pen.strokeStyle = '#e01f1f';
          pen.lineWidth = 0.09;
          pen.stroke();
          break;
      }
    }
  }

  /** Shells on their way: whoever stands there sees the number and goes away. */
  private dangers(view: State, drift: number): void {
    const { pen } = this;
    for (const { at, owner, left } of view.shells) {
      const [x, y] = [xOf(at) + 0.5, yOf(at) + 0.5];
      pen.strokeStyle = TEAM[owner];
      pen.lineWidth = 0.08;
      pen.beginPath();
      pen.arc(x, y, 0.36 + 0.03 * Math.sin(drift * 5), 0, 7);
      pen.moveTo(x - 0.48, y);
      pen.lineTo(x - 0.2, y);
      pen.moveTo(x + 0.2, y);
      pen.lineTo(x + 0.48, y);
      pen.moveTo(x, y - 0.48);
      pen.lineTo(x, y - 0.2);
      pen.moveTo(x, y + 0.2);
      pen.lineTo(x, y + 0.48);
      pen.stroke();
      badge(pen, x, y, `${left}`, TEAM[owner]);
    }
  }

  /** The arms of the kraken on the cells it will strike, or its shadow under the water. */
  private beast({ beast }: State, drift: number): void {
    if (!beast) return;
    const { pen } = this;
    if (beast.marks.length === 0) {
      const [x, y] = [xOf(beast.at) + 0.5 + 0.08 * Math.sin(drift * 1.3), yOf(beast.at) + 0.5];
      pen.fillStyle = 'rgb(18 8 40 / 0.5)';
      pen.beginPath();
      pen.ellipse(x, y, 0.62, 0.4, 0, 0, 7);
      for (let arm = -2; arm <= 2; arm++) pen.ellipse(x + arm * 0.26, y + 0.5, 0.07, 0.3, 0.15 * arm + 0.2 * Math.sin(drift * 2 + arm), 0, 7);
      pen.fill();
      return;
    }
    const beat = 0.5 + 0.5 * Math.sin(drift * 5);
    for (const cell of beast.marks) {
      const [x, y] = [xOf(cell), yOf(cell)];
      pen.fillStyle = `rgb(150 20 90 / ${0.26 + 0.16 * beat})`;
      pen.fillRect(x, y, 1, 1);
      pen.strokeStyle = '#ff5aa5';
      pen.lineWidth = 0.06;
      pen.strokeRect(x + 0.05, y + 0.05, 0.9, 0.9);
      if (cell === beast.at) continue;
      // An arm that reaches out of the water, bent away from the head.
      const [dx, dy] = [Math.sign(xOf(cell) - xOf(beast.at)), Math.sign(yOf(cell) - yOf(beast.at))];
      const sway = 0.08 * Math.sin(drift * 3 + cell);
      pen.strokeStyle = '#6d1f4d';
      pen.lineWidth = 0.17;
      pen.lineCap = 'round';
      pen.beginPath();
      pen.moveTo(x + 0.5 - dx * 0.45, y + 0.5 - dy * 0.45);
      pen.quadraticCurveTo(x + 0.5 + dy * 0.3 + sway, y + 0.5 - dx * 0.3 + sway, x + 0.5 + dx * 0.28 + sway, y + 0.42 + dy * 0.2);
      pen.stroke();
      pen.lineCap = 'butt';
    }
  }

  /** Where the pirates will come from, and in how many rounds. */
  private raid({ raid, round }: State, drift: number): void {
    if (!raid || raid.out || round < raid.round - RAID_NEWS) return;
    const { pen } = this;
    const [x, y] = [xOf(raid.at), yOf(raid.at)];
    pen.fillStyle = `rgb(122 20 32 / ${0.45 + 0.2 * Math.sin(drift * 4)})`;
    pen.beginPath();
    pen.arc(x + 0.5, y + 0.5, 0.62, 0, 7);
    pen.fill();
    const picture = signPicture(PIRATE_SHIP, 2, () => this.ask());
    if (picture) pen.drawImage(picture, x + 0.1, y + 0.08, 0.8, 0.8);
    badge(pen, x + 0.5, y + 1.05, `${raid.round - round + 1}`, '#7a1420');
  }

  private fly(time: number): void {
    const { pen } = this;
    this.sparks = this.sparks.filter(({ start, lasts }) => time - start < lasts);
    for (const { what, at, start, lasts, words } of this.sparks) {
      const part = Math.max(0, (time - start) / lasts);
      const [x, y] = [xOf(at) + 0.5, yOf(at) + 0.5];
      pen.globalAlpha = 1 - part;
      switch (what) {
        case 'splash':
          pen.strokeStyle = '#fff';
          pen.lineWidth = 0.07;
          for (const ring of [0.25, 0.55]) {
            pen.beginPath();
            pen.ellipse(x, y + 0.15, 0.15 + ring + part * 0.6, (0.15 + ring + part * 0.6) * 0.6, 0, 0, 7);
            pen.stroke();
          }
          pen.fillStyle = '#e8fbff';
          for (let drop = 0; drop < 9; drop++) {
            const angle = -Math.PI * (0.08 + 0.84 * (drop / 8));
            const far = part * (0.6 + 0.35 * ((drop * 7) % 4)) * 0.8;
            pen.beginPath();
            pen.arc(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 1.3 + part * part * 1.1, 0.07, 0, 7);
            pen.fill();
          }
          break;
        case 'burst':
          pen.strokeStyle = '#fff3c4';
          pen.lineWidth = 0.1;
          pen.beginPath();
          for (let ray = 0; ray < 8; ray++) {
            const angle = (ray * Math.PI) / 4;
            pen.moveTo(x + Math.cos(angle) * (0.2 + part * 0.3), y + Math.sin(angle) * (0.2 + part * 0.3));
            pen.lineTo(x + Math.cos(angle) * (0.35 + part * 0.5), y + Math.sin(angle) * (0.35 + part * 0.5));
          }
          pen.stroke();
          break;
        case 'boom':
          pen.fillStyle = part < 0.4 ? '#ffd23d' : '#f0702a';
          pen.beginPath();
          pen.arc(x, y, 0.3 + part * 0.9, 0, 7);
          pen.fill();
          break;
        case 'smoke':
          pen.fillStyle = 'rgb(240 240 245 / 0.8)';
          for (const puff of [-0.25, 0, 0.25]) {
            pen.beginPath();
            pen.arc(x + puff, y - part * 0.5, 0.18 + part * 0.2, 0, 7);
            pen.fill();
          }
          break;
        case 'frost':
          pen.strokeStyle = '#e6f8ff';
          pen.lineWidth = 0.08;
          pen.beginPath();
          for (let ray = 0; ray < 6; ray++) {
            const angle = (ray * Math.PI) / 3;
            pen.moveTo(x, y);
            pen.lineTo(x + Math.cos(angle) * (0.2 + part * 0.6), y + Math.sin(angle) * (0.2 + part * 0.6));
          }
          pen.stroke();
          break;
        case 'words':
          pen.globalAlpha = Math.min(1, 2 - 2 * part);
          pen.fillStyle = '#ffe07a';
          pen.strokeStyle = '#4a3200';
          pen.lineWidth = 0.1;
          pen.font = '700 0.62px system-ui, sans-serif';
          pen.textAlign = 'center';
          pen.lineJoin = 'round';
          pen.strokeText(words ?? '', x, y - 0.3 - part * 0.7);
          pen.fillText(words ?? '', x, y - 0.3 - part * 0.7);
          break;
      }
    }
    pen.globalAlpha = 1;
  }

  free(): void {
    this.show(false);
  }
}

function badge(pen: CanvasRenderingContext2D, x: number, y: number, words: string, color: string): void {
  pen.fillStyle = color;
  pen.strokeStyle = '#fff';
  pen.lineWidth = 0.03;
  pen.beginPath();
  pen.arc(x, y, 0.17, 0, 7);
  pen.fill();
  pen.stroke();
  pen.fillStyle = '#fff';
  pen.font = '700 0.26px system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.fillText(words, x, y + 0.015);
  pen.textBaseline = 'alphabetic';
}

/** Small crests that repeat without a seam. */
function waveTile(): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = 176;
  tile.height = 176;
  const pen = tile.getContext('2d') as CanvasRenderingContext2D;
  pen.strokeStyle = 'rgb(214 244 255 / 0.55)';
  pen.lineWidth = 2;
  pen.lineCap = 'round';
  for (const [x, y, wide] of [[14, 22, 15], [98, 12, 11], [62, 58, 17], [136, 74, 13], [22, 104, 12], [92, 122, 16], [142, 148, 12], [40, 156, 14]] as const) {
    pen.beginPath();
    pen.moveTo(x, y);
    pen.quadraticCurveTo(x + wide / 2, y - 6, x + wide, y);
    pen.quadraticCurveTo(x + wide * 1.5, y - 6, x + wide * 2, y);
    pen.stroke();
  }
  return tile;
}

/** The small map: a pixel or four for a cell. */
export function drawSmallMap(canvas: HTMLCanvasElement, view: State, camera: Camera, room: Room): void {
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const size = canvas.width / WIDTH;
  const colors = ['#343f54', '#1d6f97', '#3a9aab', '#b7d18b', '#4c8f40', '#80869a', '#d9d2c3', '#a97a45', '#c9a24a', '#8d8577', '#8a6236', '#cfeefb', '#cfeefb'];
  for (let cell = 0; cell < CELLS; cell++) {
    pen.fillStyle = colors[view.terrain[cell] as number] ?? '#000';
    pen.fillRect(xOf(cell) * size, yOf(cell) * size, size, size);
    if (view.terrain[cell] !== UNKNOWN && !view.seen[0][cell]) {
      pen.fillStyle = 'rgb(35 45 65 / 0.45)';
      pen.fillRect(xOf(cell) * size, yOf(cell) * size, size, size);
    }
  }
  // Both castles are known from the start: everybody knows where the enemy lives.
  for (const side of [0, 1] as const) {
    const at = view.map.castles[side][4] as number;
    pen.strokeStyle = TEAM[side];
    pen.lineWidth = size * 0.6;
    pen.strokeRect((xOf(at) - 1) * size, (yOf(at) - 1) * size, 3 * size, 3 * size);
  }
  for (const piece of view.pieces) {
    if (!piece || piece.ship !== 0) continue;
    pen.fillStyle = piece.owner === 0 ? '#5aa0ff' : piece.owner === 1 ? '#ff4a35' : '#1a0508';
    pen.beginPath();
    pen.arc((xOf(piece.at) + 0.5) * size, (yOf(piece.at) + 0.5) * size, size * 0.72, 0, 7);
    pen.fill();
  }
  pen.strokeStyle = '#fff';
  pen.lineWidth = Math.max(1.5, size * 0.3);
  pen.strokeRect(camera.x * size, camera.y * size, (room.width / camera.size) * size, (room.height / camera.size) * size);
}

