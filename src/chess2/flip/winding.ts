// How far a finger has gone round. It need not go around the screw exactly: a small circle beside it,
// or a bent stroke, counts as well, and the screw may move away under the finger while the camera moves.

/** The finger has to go so far, in points, before its direction means anything. */
const STEP = 6;
/** Whoever turns back at once has not gone round. */
const SHARP = 0.3;

const short = (turns: number): number => turns - Math.round(turns);
const angle = (x: number, y: number): number => Math.atan2(y, x) / (2 * Math.PI);

/** Turns with the clock since the last call, for a finger that came down here; the middle is that of the screw now. */
export function windingOf(startX: number, startY: number): (x: number, y: number, middleX: number, middleY: number) => number {
  let [lastX, lastY] = [startX, startY];
  let way: number | undefined;
  return (x, y, middleX, middleY) => {
    const [dx, dy] = [x - lastX, y - lastY];
    if (Math.hypot(dx, dy) < STEP) return 0;
    const around = Math.hypot(x - middleX, y - middleY) > STEP && Math.hypot(lastX - middleX, lastY - middleY) > STEP ? short(angle(x - middleX, y - middleY) - angle(lastX - middleX, lastY - middleY)) : 0;
    const next = angle(dx, dy);
    const bent = way === undefined ? 0 : short(next - way);
    [lastX, lastY, way] = [x, y, next];
    const own = Math.abs(bent) < SHARP ? bent : 0;
    return Math.abs(own) > Math.abs(around) ? own : around;
  };
}
