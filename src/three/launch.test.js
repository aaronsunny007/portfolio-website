import test from 'node:test';
import assert from 'node:assert/strict';
import { atScroll, transmission, METRES } from './launch.js';

test('the rise follows a short, reversible segment of normal page scroll', () => {
  let prev = atScroll(0);
  assert.deepEqual(atScroll(-1), { metres:0, rise:0 });
  for (let i=1;i<=100;i++) {
    const next=atScroll(i/100);
    assert.ok(next.metres > prev.metres && next.rise >= prev.rise);
    assert.deepEqual(atScroll((i-1)/100),prev);
    prev=next;
  }
  assert.deepEqual(atScroll(1.5), { metres:METRES, rise:1 });
});

test('scroll speed keeps the original gearing and returns to neutral', () => {
  assert.equal(transmission(0,4).gear,0);
  assert.equal(transmission(1,1).gear,6);
  assert.equal(transmission(.5,3).kmh,75);
});
