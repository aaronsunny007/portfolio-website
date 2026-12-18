import test from 'node:test';
import assert from 'node:assert/strict';
import { N, LEN, FLY, ROLL, approachAt, stops, SPAN, journeyAt, cpU, carAt, newFrame, RY } from './journey.js';
import { atScroll, METRES } from './launch.js';

const distance = u => {
  const { t, xo } = journeyAt(u / SPAN);
  return t * LEN + xo;
};

test('the first pixel, each bend and the entire landing travel forward without a hold', () => {
  let previous = distance(0);
  for (let i = 1; i <= 12000; i++) {
    const u = SPAN * i / 12000;
    const d = distance(u);
    assert.ok(d > previous, 'stationary car at ' + u);
    previous = d;
  }
  assert.ok(Math.abs(previous - LEN - FLY - ROLL) < 1e-7);
  assert.ok(Math.abs(carAt(previous, newFrame().p).y + RY) < 1e-7);
});

test('scrolling in either direction and using the rail land on the same photos', () => {
  assert.equal(N, 6);
  for (const i of [0,1,2,3,4,5,4,3,2,1,0]) {
    const { selected, t, ex } = journeyAt(stops[i] / SPAN);
    assert.equal(selected, i);
    assert.ok(Math.abs(t - cpU(i)) < 1e-8 && ex < 1e-8);
  }
  assert.equal(journeyAt(1).selected, 5);
  assert.ok(journeyAt(1).ex > .99999);
});

test('distance and velocity match through the bridge, every checkpoint and the last descent', () => {
  const h = 1e-6;
  for (const u of stops) {
    const left = u === 0 ? (cpU(0)-approachAt(METRES - atScroll(1-h).metres)) * LEN / h : (distance(u) - distance(u-h)) / h;
    const right = (distance(u+h) - distance(u)) / h;
    assert.ok(left > 0 && Math.abs(left-right) < .01, [u,left,right].join(', '));
  }
});

test('the car drives onto the first marker in both directions with room for both axles', () => {
  const positions = Array.from({ length: 1201 }, (_, i) =>
    approachAt(METRES - atScroll(.45 + .55 * i / 1200).metres));
  assert.ok(positions[0] * LEN >= 1.6);
  assert.equal(positions.at(-1), cpU(0));
  for (let i = positions.length - 1; i > 0; i--) assert.ok(positions[i] > positions[i - 1]);
});
