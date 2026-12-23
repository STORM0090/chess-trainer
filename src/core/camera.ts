/** Where the eye stands over the 3D board. It is part of the settings, so the next game is seen from there. */
export interface Camera {
  /** How far the player has walked around the board, in radians; 0 is their own side. */
  yaw: number;
  /** How high the eye stands: 1.57 is straight from above. */
  pitch: number;
  /** 1 shows the whole board from wherever one looks. */
  zoom: number;
  /** The place on the board that is in the middle of the picture, in squares; 0, 0 when all of it is seen. */
  x: number;
  z: number;
}
