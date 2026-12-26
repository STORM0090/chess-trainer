// The lever as a drawing, for everything that is flat: the usual board, the screen «Ещё» and Chess 2
// itself. The 3D board has a real one, see deep.ts. It is seen from above at an angle, so on its way to
// the player the shaft gets shorter, longer again, and the ball comes nearer.

/** The shaft is so long in units of the drawing. Its joint is at 0, 0. */
export const LONG = 100;
/** The angles of the two ends, away from the player and towards them, in radians. */
export const FAR = -0.5;
export const NEAR = 1.05;
/** How high the eye stands. */
const [COS, SIN] = [Math.cos(0.87), Math.sin(0.87)];

export const angleOf = (lever: number): number => FAR + (NEAR - FAR) * lever;

/** Where the ball is seen, and how much nearer it is than the joint. */
export function ballAt(lever: number): { y: number; near: number } {
  const [up, ahead] = [Math.cos(angleOf(lever)), Math.sin(angleOf(lever))];
  return { y: -LONG * (up * COS - ahead * SIN), near: 1 + 0.2 * (up * SIN + ahead * COS) };
}

/** Several drawings may be on one page: each has names of its own for its colours. */
let drawings = 0;

const DEFS = (id: string): string => `
<linearGradient id="${id}s"><stop offset="0" stop-color="#3b4048"/><stop offset=".18" stop-color="#aeb6c0"/><stop offset=".36" stop-color="#fbfdff"/><stop offset=".52" stop-color="#8d96a2"/><stop offset=".8" stop-color="#4b525c"/><stop offset="1" stop-color="#8a93a0"/></linearGradient>
<linearGradient id="${id}b" x2="0" y2="1"><stop offset="0" stop-color="#f3d596"/><stop offset=".45" stop-color="#c08f3f"/><stop offset="1" stop-color="#7a5220"/></linearGradient>
<linearGradient id="${id}c"><stop offset="0" stop-color="#6d4716"/><stop offset=".3" stop-color="#ffe9b4"/><stop offset=".55" stop-color="#c79443"/><stop offset="1" stop-color="#5c3a10"/></linearGradient>
<radialGradient id="${id}k" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#d9c2ff"/><stop offset=".28" stop-color="#8e55f5"/><stop offset=".68" stop-color="#4f1fb4"/><stop offset="1" stop-color="#1d0a4a"/></radialGradient>
<linearGradient id="${id}h" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity=".05"/></linearGradient>
<linearGradient id="${id}o" x2="0" y2="1"><stop offset="0" stop-color="#050506"/><stop offset="1" stop-color="#26242b"/></linearGradient>`;

const screw = (x: number, y: number, turn: number): string =>
  `<g transform="translate(${x} ${y})"><circle r="4.4" fill="#4c3110" opacity=".7"/><circle r="3.6" fill="#e9c880"/><path d="M-2.6 0H2.6" stroke="#5a3a12" stroke-width="1.3" transform="rotate(${turn})"/></g>`;

/** The brass plate with the slot; one line for the trainer at the far end, two for Chess 2 at the near end. */
const plate = (id: string): string => `
<rect x="-46" y="-42" width="92" height="92" rx="13" fill="#3a230a"/>
<rect x="-46" y="-44" width="92" height="92" rx="13" fill="url(#${id}b)"/>
<rect x="-42.5" y="-40.5" width="85" height="85" rx="10" fill="none" stroke="#ffeec4" stroke-opacity=".55" stroke-width="1.2"/>
${screw(-35, -33, 25)}${screw(35, -33, 100)}${screw(-35, 37, 160)}${screw(35, 37, 60)}
<g stroke="#4c3110" stroke-width="2.6" stroke-linecap="round"><path d="M26-22v13"/><path d="M23.4 14v13M29 14v13"/></g>
<rect x="-10.5" y="-31" width="21" height="66" rx="10.5" fill="#59391a"/>
<rect x="-8.5" y="-29" width="17" height="62" rx="8.5" fill="url(#${id}o)"/>
<path d="M-8.5-20.5a8.5 8.5 0 0 1 17 0" fill="none" stroke="#000" stroke-width="2"/>`;

export interface LeverPicture {
  element: SVGSVGElement;
  /** `rise` lets it come out of the slot. */
  pose(lever: number, rise?: number): void;
}

/** The part of the drawing that is seen, in its own units. */
export const VIEW = { left: -62, top: -128, width: 124, height: 192 };

const drawn = (markup: string): SVGSVGElement => {
  const holder = document.createElement('div');
  holder.innerHTML = markup;
  return holder.firstElementChild as SVGSVGElement;
};

/** Only the plate, for the opening in the board. */
export function platePicture(): SVGSVGElement {
  const id = `lever${++drawings}`;
  return drawn(`<svg class="lever-plate" viewBox="-50 -48 100 100" aria-hidden="true"><defs>${DEFS(id)}</defs>${plate(id)}</svg>`);
}

/** `stout` is how thick the shaft is. */
export function leverPicture(withPlate: boolean, stout = 1): LeverPicture {
  const id = `lever${++drawings}`;
  const element = drawn(`<svg class="lever-picture" viewBox="${Object.values(VIEW).join(' ')}" aria-hidden="true">
<defs>${DEFS(id)}<clipPath id="${id}u"><path d="M-99-300H99V6H-99z"/></clipPath></defs>
${withPlate ? plate(id) : ''}
<g class="lever-shade" opacity=".3"><path data-part="shade" fill="none" stroke="#000" stroke-width="9" stroke-linecap="round"/><circle data-part="round" r="17"/></g>
<g clip-path="url(#${id}u)" data-part="out"><g data-part="all">
<path data-part="shaft" fill="url(#${id}s)" stroke="#23272d" stroke-width=".8" stroke-linejoin="round"/>
<path data-part="collar" fill="url(#${id}c)" stroke="#3d260a" stroke-width=".7"/>
<g data-part="ball"><circle r="19.5" fill="#12062e"/><circle r="19" fill="url(#${id}k)"/><path d="M-12.5-7.5C-9-15.5 5-17 10.5-10.5 5-12-6-10.5-12.5-7.5z" fill="url(#${id}h)"/><path d="M-9 14C-3 17.5 6 17 11.5 12" fill="none" stroke="#c9a8ff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></g>
</g></g></svg>`);
  const part = (name: string): SVGElement => element.querySelector(`[data-part=${name}]`) as SVGElement;
  const [shade, round, all, out, shaft, collar, ball] = ['shade', 'round', 'all', 'out', 'shaft', 'collar', 'ball'].map(part) as [SVGElement, SVGElement, SVGElement, SVGElement, SVGElement, SVGElement, SVGElement];
  const number = (value: number): string => value.toFixed(2);
  return {
    element,
    pose(lever, rise = 1) {
      const { y, near } = ballAt(lever);
      const [low, high] = [6.4 * stout, 5 * near * stout];
      const way = Math.sign(y) || -1;
      shaft.setAttribute('d', `M${-low} 2A${low} 3 0 0 0 ${low} 2L${number(high)} ${number(y)}L${number(-high)} ${number(y)}z`);
      const [from, to] = [y * 0.76, y * 0.9];
      const [narrow, broad] = [high * 1.32, high * 1.5];
      collar.setAttribute('d', `M${number(-narrow)} ${number(from)}Q0 ${number(from + way * -2)} ${number(narrow)} ${number(from)}L${number(broad)} ${number(to)}L${number(-broad)} ${number(to)}z`);
      ball.setAttribute('transform', `translate(0 ${number(y)}) scale(${number(near)})`);
      all.setAttribute('transform', `translate(0 ${number((1 - rise) * (LONG + 34))})`);
      // Once it is out, a lever that leans to the player covers the lower edge of the slot.
      if (rise < 1) out.setAttribute('clip-path', `url(#${id}u)`);
      else out.removeAttribute('clip-path');
      const [up, ahead] = [Math.cos(angleOf(lever)), Math.sin(angleOf(lever))];
      // The light comes from the left, from behind the lever: the higher the ball, the farther its shadow.
      const [right, down] = [LONG * 0.46 * up * rise, LONG * (ahead * SIN + 0.12 * up) * rise];
      shade.setAttribute('d', `M2 2L${number(right)} ${number(down)}`);
      round.setAttribute('transform', `translate(${number(right)} ${number(down)}) scale(${number(rise)} ${number(rise * 0.85)})`);
    },
  };
}
