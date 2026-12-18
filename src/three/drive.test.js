import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { driftCamera, drivePose, PATH_LENGTH, rearContact } from './drive.js';
import { T, revealAt } from './timeline.js';

test('the car crosses the lens continuously and the axles roll independently', () => {
  let prev = drivePose(0);
  assert.ok(prev.x < -10);
  for (let i = 1; i <= 468; ++i) {
    const p = drivePose(i / 120);
    assert.ok(p.x >= prev.x && p.dist >= prev.dist);
    assert.ok(p.frontRoll >= prev.frontRoll && p.rearRoll >= prev.rearRoll);
    assert.ok(Math.abs(p.yaw - prev.yaw) < 0.06);
    assert.ok(Math.abs(p.steer) <= .6);
    prev = p;
  }
  assert.equal(prev.dist, PATH_LENGTH);
  assert.ok(prev.x > 10 && prev.rearRoll > prev.frontRoll);
});

test('the M6 stays sideways at constant speed while the homepage opens', () => {
  const start=drivePose(.45);
  for(let t=.38;t<T.driftStart+T.driftLen-.03;t+=.01) {
    const p=drivePose(t);
    assert.equal(p.speed,start.speed);
    assert.equal(p.yaw,start.yaw);
    assert.equal(p.steer,start.steer);
    assert.ok(p.slip<-.60 && p.steer>.42 && p.slipSpeed>2);
  }
  assert.ok(revealAt(1.25)>0 && revealAt(1.25)<1);
  assert.ok(rearContact(1.25,16/9)>.5);
  assert.equal(revealAt(T.end),1);
});

test('the pose is deterministic when the film is replayed or scrubbed', () => {
  const p = drivePose(1.72);
  drivePose(2.4);
  drivePose(.25);
  assert.deepEqual(drivePose(1.72), p);
});

// Use the actual lens and a box slightly larger than the body. The previous
// path had enough physical slip, but the camera made the exit look straight.
const up = new Vector3(0,1,0);
for (const aspect of [16/9,9/17]) {
  test('the slide reads sideways across both edges at aspect '+aspect, () => {
    const camera = new PerspectiveCamera(30, aspect, .1, 80);
    const point = new Vector3();
    let last=-Infinity;
    let fullyInside=false;
    for (let i=0; i<=216; i++) {
      const p = drivePose(T.driftStart+i/120);
      const rig = driftCamera(p,aspect);
      camera.fov=rig.fov;
      camera.setViewOffset(aspect,1,rig.shift*aspect,0,aspect,1);
      camera.position.set(rig.x, rig.y, rig.z);
      camera.lookAt(rig.x,rig.targetY,p.z);
      camera.updateMatrixWorld();
      const middle = point.set(p.x,.65,p.z).project(camera).x;
      assert.ok(middle>last,'no pause or reverse pan');
      last=middle;
      const projected=[];
      for(const x of [-1.04,1.04]) for(const y of [0,1.46]) for(const z of [-2.5,2.5]) {
        point.set(x,y,z).applyAxisAngle(up,p.yaw);
        point.x+=p.x;
        point.z+=p.z;
        projected.push(point.project(camera).x);
      }
      const left=Math.min(...projected), right=Math.max(...projected);
      if (i===0) assert.ok(right < -1, 'nose starts entirely outside the frame');
      if (i===216) assert.ok(left > 1,'rear clears the right edge');
      if (left>-1 && right<1) fullyInside=true;
      assert.ok((right-left)/2 < (aspect>1 ? .36 : .55),'compact intro silhouette');
      point.set(-.805,0,-1.34).applyAxisAngle(up,p.yaw);
      point.x+=p.x;
      point.z+=p.z;
      const x=(point.project(camera).x+1)/2;
      const t=T.driftStart+i/120;
      assert.ok(Math.abs(rearContact(t,aspect)-x)<1e-6,'wake follows the near tyre');
      assert.ok(Math.abs(rearContact(t,aspect,1.38)-(.5+(x-.5)*1.38))<1e-6,'cropped master');
    }
    assert.ok(fullyInside,'the complete silhouette is visible mid-drift');
  });
}
