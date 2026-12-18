import * as THREE from 'three';
import { milestones } from '../content/profile.js';
import { travel } from './launch.js';

// The career route, in its own space: x is the direction of travel, z is sideways (right on screen), y is up.
// The night scene turns it to run away from the camera, the same way the road runs.
// It never doubles back, so the car always faces away from the viewer. It rises and falls, banks into its bends,
// jumps a gap, and ends on a launch lip a few units over the night road, which the car leaves to land on the road and drive on.
export const N = milestones.length;
export const RY = 6; // how high the route floats above the road
export const ROAD_W = 2.8;
export const U_END = 1; // the road is built to the end of the route: the launch lip over the night road
const TILE = 6; // world length of one road texture tile
const HW = ROAD_W / 2;
const UP = new THREE.Vector3(0, 1, 0);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * A track: a curve plus the frame (position, tangent, bank, curvature) at any point, and a sweep that extrudes a
 * cross-section along it. The bank follows the bend, so the road leans into its corners and the car leans with it.
 */
function createTrack(points, { bankK = 0, maxBank = 0.3, calm = null } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  curve.arcLengthDivisions = 1400;
  const len = curve.getLength();
  const S = 480;
  const h = new Float32Array(S + 1);
  const t = new THREE.Vector3();
  let prev = 0;
  for (let k = 0; k <= S; k++) {
    curve.getTangentAt(k / S, t);
    let a = Math.atan2(t.z, t.x);
    if (k) a += Math.round((prev - a) / (2 * Math.PI)) * 2 * Math.PI;
    h[k] = prev = a;
  }
  const raw = new Float32Array(S + 1);
  for (let k = 1; k < S; k++) raw[k] = (h[k + 1] - h[k - 1]) / ((2 * len) / S);
  raw[0] = raw[1];
  raw[S] = raw[S - 1];
  const kap = new Float32Array(S + 1); // curvature (heading change per unit length), smoothed; positive turns toward +z
  const bank = new Float32Array(S + 1);
  const R = 9;
  for (let k = 0; k <= S; k++) {
    let sum = 0;
    for (let j = k - R; j <= k + R; j++) sum += raw[clamp(j, 0, S)];
    kap[k] = sum / (2 * R + 1);
    const u = k / S;
    const flat = calm ? 1 - sstep(calm[0] - 0.05, calm[0] - 0.015, u) * (1 - sstep(calm[1] + 0.015, calm[1] + 0.05, u)) : 1;
    bank[k] = clamp(kap[k] * bankK, -maxBank, maxBank) * flat;
  }

  /** The frame at u: o.p position, o.t tangent, o.lat sideways (leaning with the bank), o.up the road's normal, o.k curvature, o.bank. */
  const frame = (u, o) => {
    curve.getPointAt(u, o.p);
    curve.getTangentAt(u, o.t);
    const f = clamp(u, 0, 1) * S;
    const i = Math.min(S - 1, Math.floor(f));
    const a = f - i;
    o.k = kap[i] * (1 - a) + kap[i + 1] * a;
    o.bank = bank[i] * (1 - a) + bank[i + 1] * a;
    const l = Math.hypot(o.t.x, o.t.z) || 1;
    o.n.set(-o.t.z / l, 0, o.t.x / l);
    const c = Math.cos(o.bank);
    const s = Math.sin(o.bank);
    o.lat.copy(o.n).multiplyScalar(c).addScaledVector(UP, -s);
    o.up.copy(UP).multiplyScalar(c).addScaledVector(o.n, s);
    return o;
  };

  /**
   * Extrude a cross-section along the track. ranges: [[u0, u1, segments], ...] (the gap is simply a range that is not listed).
   * profile: [[sideways, up, r, g, b?], ...], one polyline. Index order follows the track, so a draw range reveals it progressively.
   */
  const sweep = (ranges, profile, caps = false) => {
    const P = profile.length;
    const colour = profile[0].length > 2;
    const rings = ranges.reduce((a, r) => a + r[2] + 1, 0);
    const pos = new Float32Array(rings * P * 3);
    const col = colour ? new Float32Array(rings * P * 3) : null;
    const uv = new Float32Array(rings * P * 2);
    const idx = [];
    const f = { p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), lat: new THREE.Vector3(), up: new THREE.Vector3(), k: 0, bank: 0 };
    let ring = 0;
    const ends = [];
    for (const [u0, u1, segs] of ranges) {
      ends.push(ring);
      for (let k = 0; k <= segs; k++) {
        const u = u0 + ((u1 - u0) * k) / segs;
        frame(u, f);
        for (let j = 0; j < P; j++) {
          const [l, v] = profile[j];
          const o = (ring * P + j) * 3;
          pos[o] = f.p.x + f.lat.x * l + f.up.x * v;
          pos[o + 1] = f.p.y + f.lat.y * l + f.up.y * v;
          pos[o + 2] = f.p.z + f.lat.z * l + f.up.z * v;
          if (colour) col.set([profile[j][2], profile[j][3], profile[j][4]], o);
          uv.set([(l + HW) / ROAD_W, ((u - u0) * len) / TILE], (ring * P + j) * 2);
        }
        if (k) {
          const a = (ring - 1) * P;
          const b = ring * P;
          for (let j = 0; j < P - 1; j++) idx.push(a + j, a + j + 1, b + j, a + j + 1, b + j + 1, b + j);
        }
        ring++;
      }
      ends.push(ring - 1);
    }
    // closed ends, after everything else so a draw range never reaches them first
    if (caps) for (const r of ends) for (let j = 1; j < P - 1; j++) idx.push(r * P, r * P + j, r * P + j + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.userData = { ranges, per: (P - 1) * 6 };
    return g;
  };

  /** How many indices of a sweep are behind u, for a draw range that follows the car. */
  const drawCount = (g, u) => {
    let n = 0;
    for (const [u0, u1, segs] of g.userData.ranges) n += Math.floor(clamp((u - u0) / (u1 - u0), 0, 1) * segs);
    return n * g.userData.per;
  };

  return { curve, len, frame, sweep, drawCount };
}

export const newFrame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), n: new THREE.Vector3(), lat: new THREE.Vector3(), up: new THREE.Vector3(), k: 0, bank: 0 });

// x forward, y up, z sideways. Checkpoints sit at the outer edge of a bend, alternating right and left, so the road
// swings away from the panel beside it and the panels beside it alternate: the road runs between them.
const PTS = [
  [-22, -0.4, 2.8], [-14, 0.4, 3.8], [8, 1.4, 0.2], [30, 2.6, -4], [52, 3.6, -0.2], [74, 4, 4], [96, 2.8, 0.2], [118, 1.4, -4], [140, 2.4, -0.2], [162, 3.4, 3.8],
  [178, 3.8, 1.2], [192, 4.3, 0.5], [204, 4.6, 0.5], [216, 3.5, 0.5], [228, 3.4, 0.5], [244, 3.2, -1.5], [262, 2.8, -3.4], [275, 1.45, -1.95], [289, -1.22, -0.29], [300, -2.45, 0], [305, -2.45, 0],
]; // about 40 route units between checkpoints; the jump runs along a straight, so the car leaves and lands in line with the road
const CP_AT = [1, 3, 5, 7, 9, 16]; // the points that are checkpoints: the outer edge of each bend, alternating right and left
const LIP_AT = 12; // the launch lip
const LAND_AT = 13; // the landing
export const route = createTrack(PTS, { bankK: 4, maxBank: 0.24 });
export const curve = route.curve;
export const LEN = route.len;

// The slip road: it leaves the night road below and climbs into the start of the route, so the road leads into the journey.
const RAMP = [[-76, -RY + 0.03, 0], [-62, -RY + 0.03, 0.4], [-49, -RY * 0.84, 1.6], [-38, -RY * 0.46, 3], [-30, -RY * 0.14, 3.2], PTS[0]];
export const ramp = createTrack(RAMP, { bankK: 3 });

// Where things sit along the route, found from the points above (by their x, which only ever increases).
const uAtX = (x) => {
  const p = new THREE.Vector3();
  let best = 0;
  let d = Infinity;
  for (let k = 0; k <= 3000; k++) {
    route.curve.getPointAt(k / 3000, p);
    if (Math.abs(p.x - x) < d) {
      d = Math.abs(p.x - x);
      best = k / 3000;
    }
  }
  return best;
};
const CPU = CP_AT.map((k) => uAtX(PTS[k][0]));
/** Where checkpoint i sits along the route, 0..1 by distance. */
export const cpU = (i) => CPU[i];
export const FIRST_X = route.curve.getPointAt(cpU(0)).x;

// As the camera catches the car on the last few metres of the ramp, bring
// its wheels up to road speed before the first checkpoint. The derivative
// is one at the seam, so the first pixel of the next leg never stalls.
export function approachAt(metresLeft) {
  const span = cpU(0)*LEN - 1.65;
  return cpU(0) - span * Math.tanh(Math.max(0, metresLeft)/span) / LEN;
}
/** How far through the cards the car is (in cards), from its place on the route. */
export const deckAt = (u) => {
  let i = 0;
  while (i < N - 2 && u > CPU[i + 1]) i++;
  return i + (u - CPU[i]) / (CPU[i + 1] - CPU[i]);
};

// The gap: the launch lip and the landing, between the last two checkpoints.
export const GAP = { u0: uAtX(PTS[LIP_AT][0]), u1: uAtX(PTS[LAND_AT][0]) };
const AIR = 2.4; // how far above the road the arc peaks
// The car is about 3 units long. It leaves the ground once its rear wheels are past the lip, and touches down once its front and rear
// wheels are both on the landing road: the arc starts a little after the lip and ends a little after the landing edge.
export const ARC = { a: GAP.u0 + 1.6 / LEN, b: GAP.u1 + 2.8 / LEN };

/** Height above the road while airborne: a controlled arc that leaves and lands level with the road (no slope jump at either end). */
export const airAt = (u) => (u <= ARC.a || u >= ARC.b ? 0 : AIR * Math.pow(Math.sin((Math.PI * (u - ARC.a)) / (ARC.b - ARC.a)), 1.6));
/** The suspension after touchdown: it compresses, then settles (0..1 at its deepest). */
export const squashAt = (u) => {
  const x = (u - ARC.b) / 0.014;
  return x > 0 ? x * Math.exp(1 - x) : 0;
};
/** …and extends just before the lip. */
export const stretchAt = (u) => {
  const x = (ARC.a - u) / 0.012;
  return x > 0 && x < 1 ? Math.sin(Math.PI * x) * 0.5 : 0;
};

// Even the tightest corner moves on the first pixel. Give the longer
// jump its own scroll distance and match the speed on both sides of a stop.
export const CHAPTER_HEIGHT = 62;
export const EXIT = 1.42;
export const stops = CPU.map((_,i)=>i===N-1 ? i+.50 : i);
export const SPAN = stops[N-1]+EXIT;
const CORNER_SPEED = 36;
export const legAt = (i,x) => {
  const length = (CPU[i+1]-CPU[i])*LEN;
  const slope = CORNER_SPEED*(stops[i+1]-stops[i]);
  return CPU[i]+travel(x,length,slope,slope)/LEN;
};

export const LIP_X = PTS[PTS.length - 1][0];
export const FLY = 26;
export const ROLL = 20;
const LIP_DROP = RY + PTS[PTS.length - 1][1]; // how far the lip is above the night road
/** The lowering over the flight: level at the lip and level on touchdown. */
const drop = (xo) => {
  const e = clamp(xo / FLY, 0, 1);
  return LIP_DROP * e * e * (3 - 2 * e);
};
/** 0..1..0 while the car is off the lip and in the air. */
export const flightAt = (xo) => (xo <= 0 || xo >= FLY ? 0 : Math.sin((Math.PI * xo) / FLY));
/** The suspension after touchdown on the night road. */
export const landSquash = (xo) => {
  const x = (xo - FLY) / 5;
  return x > 0 ? x * Math.exp(1 - x) : 0;
};
/** Where the car is, in route space, `s` units from the start of the route (past the end: off the lip and down onto the road). */
export const carAt = (s, out) => {
  route.curve.getPointAt(clamp(s / LEN, 0, 1), out);
  if (s > LEN) {
    out.x += s - LEN;
    out.y -= drop(s - LEN);
  }
  return out;
};
/** Scroll through the exit (0..1) to the car's place: [t along the route, xo beyond it]. */
export const exitAt = ex => {
  const remaining = LEN*(1-CPU[N-1]);
  const distance = travel(ex,remaining+FLY+ROLL,CORNER_SPEED*EXIT,12*EXIT);
  return [Math.min(1,CPU[N-1]+distance/LEN), Math.max(0,distance-remaining)];
};

export function journeyAt(progress) {
  const u=clamp(progress,0,1)*SPAN;
  const ex=clamp((u-stops[N-1])/EXIT,0,1);
  let i=0;
  while(i<N-2 && u>stops[i+1]) i++;
  const phase=clamp((u-stops[i])/(stops[i+1]-stops[i]),0,1);
  const [t,xo]=ex>0 ? exitAt(ex) : [legAt(i,phase),0];
  const chapter = chapterAt(t);
  return { t, xo, ex, chapter, selected: Math.round(chapter) };
}

/** Restrained accent per kind of milestone. Red is kept for the active checkpoint. */
export const ACCENT = { Education: '#1aa7ad', Internship: '#3a8fd0', Project: '#b0287f' };

// Progress is measured along the curve, including changes in speed through bends.
// Read the last pass by the takeoff line and hold it through the jump to stop 06.
export function chapterAt(t) {
  const last = N - 2;
  if (t <= cpU(last)) return Math.max(0, deckAt(t));
  return last + clamp((t - cpU(last)) / (GAP.u0 - cpU(last)), 0, 1);
}

export const sideOf = i => i % 2 ? 1 : -1;

// Interpolate the lens shift between reading positions. Leave the centre open in transit.
export function lensShift(chapter) {
  const from = Math.floor(chapter);
  return -sideOf(from) * (1 - 2 * sstep(.16, .84, chapter - from));
}

/**
 * State shared by the page (DOM, ScrollTrigger) and the night scene. Plain mutable fields, read inside the frame loop.
 * The car, the camera and the cards are driven by scroll position only: nothing here advances on a timer.
 */
export const view = {
  deckLight: 0,
  metersOnRamp: 0,
  grid: 0, // scroll progress over the entry to the six chapters
  startZ: 0,
  approach: null, // derived directly from the scroll position
  w: 0, // 0 = windshield on the road, 1 = following the car on the route. Written by a ScrollTrigger.
  ws: 0, // w after smoothing; what the scene actually uses
  driveU: cpU(0), // includes the climb into checkpoint one
  t: cpU(0), // the car's place on the route
  xo: 0, // distance beyond the end of the route: off the lip and down onto the road
  ex: 0, // 0..1 through the way out after the last milestone (scroll)
  up: 0, // 0..1 the camera rising from the road into the route (scroll)
  cock: 0, // 0..1 the cockpit (dashboard, pillars, mirror, wipers) coming in as the hero leaves
  dashH: 0, // px, the height the dashboard takes at the foot of the screen
  dash: null, // redraws the instrument cluster (set by the dashboard)
  chapter: 0, // continuous position shared with the camera
  sel: 0, // the active checkpoint
  v: 0, // the car's speed along the route, signed, smoothed (route units per second)
  speed: 0, // 0..1, how fast the scene is moving, for the instrument cluster
  wipe: 0, // 0..1 while the wipers make one pass (set by the section shutters)
  zr: -120, // world z of the route's origin, set from where the career section sits on the page
  pe: 0.6, // page progress (0..1) at the end of the career section: where the page's travel picks up after the car has landed
  tall: false, // portrait screens: the active card docks to the bottom and the car rides high in the frame
  layer: null, // the fixed layer the cards live in
  wrap: null, // the .night wrapper
  invalidate: null, // redraw one frame (used when frames are on demand)
};

if (import.meta.env?.DEV) window.__view = view; // dev hook, like __cam

/** A point on the route, in world space (the route group is turned a quarter turn and lifted to RY). */
export const routeToWorld = (p, out) => out.set(p.z, RY + p.y, view.zr - p.x);
