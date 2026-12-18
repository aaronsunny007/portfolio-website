import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { view } from './journey';
import { METRES } from './launch';

// Only road paint and reflective studs on the flat approach. Both edges taper
// into the width of the elevated deck just before the first suspension cables.
export default function Runway() {
  const root = useRef();
  const map = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 2048;
    const g = c.getContext('2d');
    for (const side of [-1, 1]) {
      g.save();
      g.translate(256, 0);
      g.scale(side, 1);
      g.fillStyle = side < 0 ? '#f9d395' : '#b3e4f0';
      g.globalAlpha = .72;
      g.fillRect(118,0,2.5,2048);
      g.globalAlpha = .36;
      g.fillRect(125,0,1,2048);
      for (let n=0; n<16; n++) {
        const y = n*128;
        g.globalAlpha = .97;
        g.shadowBlur = 9;
        g.shadowColor = g.fillStyle;
        g.fillRect(132,y+12,3,10);
        g.globalAlpha = .12;
        g.fillRect(131,y+22,5,36);
      }
      g.shadowBlur=0;
      g.globalAlpha=.18;
      g.fillStyle='#05070b';
      for(let k=0;k<3;k++) g.fillRect(58+k*6,0,4,2048);
      g.restore();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.y = 1;
    t.anisotropy = 8;
    return t;
  },[]);
  const bed=useMemo(()=>{
    const span = METRES-52;
    const g = new THREE.PlaneGeometry(1,span,1,32);
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const k=THREE.MathUtils.smoothstep(p.getY(i)/span+.5,.71,1);
      p.setX(i,p.getX(i)*(10-5.05*k));
    }
    g.rotateX(-Math.PI/2);
    g.translate(0,.028,-span/2);
    return g;
  },[]);
  useEffect(()=>()=>{map.dispose();bed.dispose();},[map,bed]);
  useFrame(()=>{
    root.current.position.z=view.startZ;
    root.current.visible=view.ws<.98 && view.ex<.01;
  });
  return <mesh ref={root} geometry={bed} renderOrder={1}>
    <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
  </mesh>;
}
