// Run with: node --test src/components/ignition.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIAL_LEAD_MS, needleAt, IDLE, SWEEP_UP, SWEEP_END } from './ignition.js';

test('the sweep goes up once, comes back to idle and stays there', () => {
  let peak = 0;
  for (let t = 0; t <= SWEEP_END; t += 0.01) peak = Math.max(peak, needleAt(t));
  assert.ok(peak > 0.99 && peak <= 1);
  assert.equal(needleAt(SWEEP_END), IDLE);
  assert.equal(needleAt(60), IDLE); // no second revolution however long loading takes
});

test('after the peak the needle only falls', () => {
  let prev = 1;
  for (let t = SWEEP_UP; t <= SWEEP_END; t += 0.01) {
    const v = needleAt(t);
    assert.ok(v <= prev + 1e-9);
    prev = v;
  }
});


test('the extra two seconds belong to the dial alone', () => {
  assert.equal(DIAL_LEAD_MS, 2000);
  assert.ok(SWEEP_END > DIAL_LEAD_MS/1000 && SWEEP_END < DIAL_LEAD_MS/1000+.205);
});
