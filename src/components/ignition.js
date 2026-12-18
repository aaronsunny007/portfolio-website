// The ignition hand is decorative. Only the scene clock releases its cover.
export const IDLE = 0.16;
export const DIAL_LEAD_MS = 2000;
export const SWEEP_UP = .94;
export const SWEEP_DOWN = 1.13;
export const SWEEP_END = SWEEP_UP + SWEEP_DOWN;
export const MAX_WAIT_MS = 8000;

/** Needle position (0..1 of the arc) t seconds into the one bounded sweep: up to the redline, back to idle, then it stays. */
export function needleAt(t) {
  if (t <= 0) return 0;
  if (t < SWEEP_UP) return .5 - .5 * Math.cos(Math.PI * t / SWEEP_UP);
  if (t < SWEEP_END) {
    const x = (t - SWEEP_UP) / SWEEP_DOWN;
    const e = x * x * (3 - 2 * x);
    return 1 + (IDLE - 1) * e;
  }
  return IDLE;
}
