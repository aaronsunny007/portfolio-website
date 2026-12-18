import assert from 'node:assert/strict';
import test from 'node:test';
import { milestones } from '../content/profile.js';
import { projects } from '../content/projects.js';
import { ARC, chapterAt, cpU, journeyAt, lensShift, N, SPAN, stops } from '../three/journey.js';
import { passPose } from './passMotion.js';

test('each pass settles at its own checkpoint with evidence in reading order', () => {
  milestones.forEach((m, i) => {
    const { chapter, selected } = journeyAt(stops[i] / SPAN);
    assert.equal(selected, i);
    assert.ok(Math.abs(chapter - i) < 1e-8);
    assert.equal(passPose(i, chapter, false, false).scale, 1);
    assert.ok(m.photo.alt && m.subject && m.text && m.detail && m.category);
    let start = 0;
    for (const { label, slug } of m.evidence || []) {
      const index = m.detail.indexOf(label, start);
      assert.ok(index >= start);
      assert.ok(projects.some(project => project.slug === slug && project.repo));
      start = index + label.length;
    }
  });
});

test('06 stays in focus from takeoff through landing and the last marker', () => {
  for (const u of [ARC.a, (ARC.a + ARC.b) / 2, ARC.b, cpU(N - 1)]) {
    assert.equal(chapterAt(u), N - 1);
  }
});

test('the camera and passes move continuously in both directions, with no perspective in reduced motion', () => {
  for (const portrait of [true, false]) {
    for (let i = 0; i < N; i++) {
      let last = passPose(i, 0, portrait, false);
      for (let n = 1; n <= 5000; n++) {
        const chapter = n / 1000;
        const pose = passPose(i, chapter, portrait, false);
        assert.equal(passPose(i, chapter, portrait, true).angle, 0);
        for (const key of ['scale', 'x', 'y', 'opacity', 'light', 'reflection']) {
          assert.ok(Math.abs(pose[key] - last[key]) < .006);
        }
        assert.ok(Math.abs(lensShift(chapter) - lensShift(chapter - .001)) < .005);
        last = pose;
      }
    }
  }
});

test('reflections follow the route, reverse with it and go quiet at rest', () => {
  for (const portrait of [true, false]) {
    for (let i = 0; i < N; i++) {
      for (const d of [0, .1, .4, .8, 1]) {
        const approaching = passPose(i, i - d, portrait, false);
        const leaving = passPose(i, i + d, portrait, false);
        const reduced = passPose(i, i - d, portrait, true);
        assert.ok(Math.abs(approaching.reflection - leaving.reflection) < 1e-8);
        assert.ok(Math.abs(approaching.sweep + leaving.sweep) < 1e-8);
        assert.ok(approaching.lift >= -3 && approaching.lift <= 0);
        assert.equal(reduced.reflection, 0);
        assert.equal(reduced.sweep, 0);
        if (d <= .1 || d >= 1) assert.equal(approaching.reflection, 0);
        if (d === .4) assert.ok(approaching.reflection > .9);
      }
    }
  }
});

test('passes clear one another throughout the handover, even on a short phone', () => {
  // Ratios of the pass width to the screen and vertical travel to pass height.
  for (const [portrait, width, rise] of [[true, .95, .63], [false, .48, 1]]) {
    for (let step = 0; step <= 1000; step++) {
      const poses = [0, 1, 2, 3].map(i => passPose(i, 1 + step / 1000, portrait, false));
      for (const [index, a] of poses.entries()) {
        if (!a.opacity) continue;
        assert.ok(Math.abs(a.x) + a.scale * width / 2 < .5);
        for (const b of poses.slice(index + 1)) {
          if (!b.opacity) continue;
          const span = (a.scale + b.scale) / 2;
          assert.ok(Math.abs(a.x - b.x) > width * span || Math.abs(a.y - b.y) * rise > span);
        }
      }
    }
  }
});
