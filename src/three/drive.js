import { T, clamp01 } from './timeline.js';

// A single broadside pass. The velocity is along +X while the nose points
// towards the viewer. Keep opposite lock and let the driven wheels overspin.
export const PATH_LENGTH = 23.6;
const yaw = .89;
const slip = yaw - Math.PI/2;
const speed = PATH_LENGTH / T.driftLen;
const steer = -slip * .77;
export function drivePose(t) {
  const u = clamp01((t-T.driftStart)/T.driftLen);
  const dist = u*PATH_LENGTH;
  return {u, x:dist-PATH_LENGTH/2, z:0, yaw, slip, steer, dist,
    speed:u>0 && u<1 ? speed : 0, slipSpeed: -speed*Math.sin(slip),
    frontRoll:dist*Math.cos(slip+steer), rearRoll:dist*1.46};
}

// Shift the film gate rather than panning the lens through the car. All
// points of the body move the same distance in every frame, even at the edges.
export function driftCamera(p, aspect) {
  const span = aspect < 1.16 ? 10.4 : 16.1;
  const distance = 12.4;
  const shift = (.5-p.u)*(1+6.5/span);
  return {x:p.x, y:1.54, z:distance, targetY:.73, shift, span,
    fov:2*Math.atan(span/(2*distance*aspect))*180/Math.PI};
}

// Near rear contact patch in the same off-axis projection as CameraRig.
// Account for the horizontal cropping of the portrait/landscape master.
export function rearContact(t, aspect, crop=1) {
  const p=drivePose(t);
  const rig=driftCamera(p,aspect);
  const c=Math.cos(yaw), s=Math.sin(yaw);
  const x=-.805*c-1.34*s, z=.805*s-1.34*c;
  const tilt=Math.atan2(rig.y-rig.targetY,rig.z);
  const depth=(rig.z-z)*Math.cos(tilt)+rig.y*Math.sin(tilt);
  return .5 + (x*rig.z/(rig.span*depth)-rig.shift)*crop;
}

export function paintWake(hero, t, aspect, crop=1) {
  if (!hero) return;
  const wheel = rearContact(t,aspect,crop);
  // Only let the trailing smoke thin out after the rear bumper clears.
  const clear = clamp01((t-T.driftStart-T.driftLen)/.26);
  hero.style.setProperty('--wake',(wheel + .38*clear).toFixed(5));
}
