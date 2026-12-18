import { sideOf } from '../three/journey.js';

function ease(a, b, value) {
  const x = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return x * x * (3 - 2 * x);
}

// Sample directly, including on reverse. Never start a tween at a selection boundary.
export function passPose(index, chapter, portrait, still) {
  const delta = index - chapter;
  const d = Math.abs(delta);
  const ahead = delta > 0;
  const side = portrait ? Math.sign(delta) : sideOf(index);
  const away = portrait ? ease(.12, .69, d) : ease(.17, .83, d);
  const far = ease(.93, 1.42, d);
  const small = portrait ? .195 : ahead ? .355 : .225;
  const scale = 1 - (1 - small) * away - small * .42 * far;
  // The road and card share chapterAt(t). A wide reflection crosses the
  // laminate on the way in and out, with a quiet zone at reading distance.
  const reflection = still ? 0 : ease(.17, .43, d) * (1 - ease(.43, .86, d));
  return {
    reflection,
    sweep: still ? 0 : sideOf(index) * (ease(-.8, .8, delta) - .5) * 100,
    lift: -3 * reflection,
    scale,
    x: side * (portrait ? .46 * (1 - scale) : .236 + .126 * away - .056 * far),
    y: portrait ? -ease(.41, .72, d) : (ahead ? -.225 : .30) * away,
    angle: still ? 0 : -side * (away * 11 + 5 * far),
    opacity: (1 - (ahead ? .21 : .54) * away) * (1 - far),
    light: 1 - ease(.11, .74, d),
  };
}
