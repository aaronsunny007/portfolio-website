import test from 'node:test';
import assert from 'node:assert/strict';
import { scroller } from './scroller.js';

function click(id, fields = {}) {
  const target = { id };
  return {
    button: 0, defaultPrevented: false,
    currentTarget: {
      hash: '#' + id,
      ownerDocument: { getElementById: key => key === id ? target : null },
    },
    preventDefault() { this.defaultPrevented = true; },
    ...fields,
  };
}

test('the Track link and the bridge use the same scroll clock as checkpoints', t => {
  const calls = [];
  t.after(() => { scroller.lenis = null; });
  scroller.lenis = {
    resize() { calls.push('measure'); },
    scrollTo(target, options) { calls.push([target.id, options]); },
  };
  const follow = scroller.followTrack;
  for (const id of ['track', 'career']) {
    const event = click(id);
    follow(event);
    assert.equal(event.defaultPrevented, true);
    assert.equal(calls.shift(), 'measure');
    const [actual, { duration, easing }] = calls.shift();
    assert.equal(actual, id);
    assert.ok(duration > 0);
    assert.equal(easing(0), 0);
    assert.equal(easing(1), 1);
    assert.ok(easing(.25) < .25 && easing(.75) > .75);
  }
  assert.equal(calls.length, 0);
});

test('links stay native without Lenis or when opening a new tab', t => {
  const native = click('track');
  scroller.followTrack(native);
  assert.equal(native.defaultPrevented, false);
  t.after(() => { scroller.lenis = null; });
  scroller.lenis = { resize: () => assert.fail('unexpected scroll') };
  for (const fields of [{button: 1}, {ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {altKey: true}]) {
    const event = click('track', fields);
    scroller.followTrack(event);
    assert.equal(event.defaultPrevented, false);
  }
});
