// A short approach onto the existing banked road. No timer or synthetic speed.
export const METRES = 77;
const unit = x => Math.min(1,Math.max(0,x));
const smooth = x => x*x*(3-2*x);

// Cubic Hermite distance with non-zero velocities at the seams. All lengths
// are measured along the road. v0 and v1 are distances per unit of progress.
export function travel(x, length, v0, v1) {
  const t=unit(x), r=1-t;
  return length*smooth(t) + t*r*(r*v0-t*v1);
}

export function atScroll(progress) {
  const p=unit(progress);
  return {
    metres: travel(p,METRES,14,36),
    rise: smooth(unit((p-.37)/.63)),
  };
}

const SHIFTS = [0.02, 0.17, 0.33, 0.5, 0.68, 0.86, 1.01];
export function transmission(sp, gear) {
  // Preserve the original 150 km/h scale, shift points and hysteresis.
  if (sp < 0.012) gear = 0;
  else {
    if (!gear) gear = 1;
    while (gear < 6 && sp > SHIFTS[gear] + 0.015) gear++;
    while (gear > 1 && sp < SHIFTS[gear - 1] - 0.015) gear--;
  }
  const lo = gear ? SHIFTS[gear - 1] : 0;
  const hi = gear ? SHIFTS[gear] : 1;
  const target = gear ? 0.3 + 0.62 * Math.min(1, Math.max(0, (sp - lo) / (hi - lo))) : 0.16;
  return { gear, target, kmh: Math.round(sp * 150) };
}
