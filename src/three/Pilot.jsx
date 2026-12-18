import { useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { BufferGeometry, Group, Mesh, MeshLambertMaterial, Quaternion, Vector3, Vector4 } from 'three';
import { clock, smooth } from './timeline';

const URL = window.portfolioAssets?.['models/sunny.glb'] ?? import.meta.env.BASE_URL+'models/sunny.glb';
const pos = o=>o.getWorldPosition(new Vector3());
const rot = o=>o.getWorldQuaternion(new Quaternion());
const up = new Vector3(0,1,0);

// Aim each segment in the unscaled character's frame, keeping the rig's rest twist.
function aim(joint,end,dir) {
  const from=pos(end).sub(pos(joint)).normalize();
  const delta=new Quaternion().setFromUnitVectors(from,dir.normalize());
  joint.quaternion.copy(rot(joint.parent).invert().multiply(delta).multiply(rot(joint)));
  joint.updateMatrixWorld(true);
}

function fit(source){
  const actor=clone(source);
  actor.updateMatrixWorld(true);
  const bone=name=>actor.getObjectByName(name);
  for(const s of [1,-1]){
    const side=name=>bone(name+(s===1?'_l':'_r'));
    aim(side('thigh'),side('calf'),new Vector3(.04*s,.09,.42));
    aim(side('calf'),side('foot'),new Vector3(-.02*s,-.29,.31));
    aim(side('foot'),side('ball'),new Vector3(0,.02,.14));
    const upper=side('upperarm'),lower=side('lowerarm'),hand=side('hand');
    const start=pos(upper);
    // Two-bone solve. The wrist stops just shy of the leather rim.
    const toRim=new Vector3(.178*s,1.405,.468).sub(start);
    const len=toRim.length();
    const axis=toRim.normalize();
    const a=start.distanceTo(pos(lower)),b=pos(lower).distanceTo(pos(hand));
    const along=(len*len+a*a-b*b)/(2*len);
    const pole=new Vector3(.48*s,-1,0).projectOnPlane(axis).normalize();
    const elbow=axis.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)));
    aim(upper,lower,elbow.clone());
    aim(lower,hand,axis.multiplyScalar(len).sub(elbow));
    const tip=side('middle_01');
    if(tip) aim(hand,tip,new Vector3(-.14*s,.35,1));
    for(const digit of ['index','middle','ring','pinky']){
      const base=side(digit+'_01'),mid=side(digit+'_02'),end=side(digit+'_03');
      if(base&&mid&&end){
        aim(base,mid,new Vector3(-.58*s,.21,.52));
        aim(mid,end,new Vector3(-.62*s,-.35,-.23));
      }
    }
  }
  actor.traverse(o=>{
    if(o.isMesh) o.frustumCulled=false;
  });
  const head=bone('head');
  return {actor,head,rest:head.quaternion.clone(),turn:new Quaternion(),basis:rot(head.parent)};
}

// The chase camera only sees a fixed seated pose through the tinted glass.
// Bake that pose once. Keep the animated skeleton for the close-up opening.
function seated(actor) {
  const seat = new Group();
  const v = new Vector4();
  actor.updateMatrixWorld(true);
  actor.traverse(o => {
    if (!o.isMesh) return;
    const source = o.material;
    // These parts are fully inside the closed mouth or under the dash.
    if (/teeth_base|tongue01|shoes02/.test(source.name)) return;
    const geometry = new BufferGeometry();
    geometry.setIndex(o.geometry.index);
    const {position, normal, uv} = o.geometry.attributes;
    if (uv) geometry.setAttribute('uv', uv);
    for (const [key, attr] of [['position', position], ['normal', normal]]) {
      const baked = attr.clone();
      if (o.isSkinnedMesh) {
        for (let i=0; i<attr.count; i++) {
          v.set(attr.getX(i), attr.getY(i), attr.getZ(i), key === 'position' ? 1 : 0);
          o.applyBoneTransform(i, v);
          baked.setXYZ(i, v.x, v.y, v.z);
        }
      }
      geometry.setAttribute(key, baked);
    }
    const material = new MeshLambertMaterial({
      color: source.color, map: source.map, alphaTest: source.alphaTest, side: source.side,
    });
    const mesh = new Mesh(geometry, material);
    mesh.applyMatrix4(o.matrixWorld);
    seat.add(mesh);
  });
  return seat;
}

export default function Pilot({ driving=false }){
  const {scene}=useGLTF(URL);
  const rig=useMemo(()=>{
    const fitted=fit(scene);
    return driving ? fitted : { actor: seated(fitted.actor) };
  },[scene, driving]);
  useEffect(()=>()=> {
    if (!driving) rig.actor.children.forEach(m=>{m.geometry.dispose();m.material.dispose();});
  },[rig, driving]);
  useFrame(()=>{
    if(!driving) return;
    const {head,rest,basis,turn}=rig;
    const t=clock.t;
    const yaw=.44+.13*smooth(.53,1.37,t)-.22*smooth(1.54,2.39,t);
    turn.setFromAxisAngle(up,yaw);
    head.quaternion.copy(basis).invert().multiply(turn).multiply(basis).multiply(rest);
  });
  return <group position={[.38,-.427,-.237]} scale={.948}>
    <primitive object={rig.actor} />
  </group>;
}
useGLTF.preload(URL);
