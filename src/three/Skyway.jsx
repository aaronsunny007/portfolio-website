import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ramp, route, GAP, cpU, N, newFrame, view } from './journey';

const up=new THREE.Vector3(0,1,0);
const point=(frame,side,h)=>frame.p.clone().addScaledVector(frame.lat,side).addScaledVector(frame.up,h);
function steelwork(){
  const spans=[], bulbs=[], colours=[];
  const f=newFrame();
  const beam=(a,b,width,colour,thickness=width)=>{
    const along=b.clone().sub(a);
    const g=new THREE.BoxGeometry(width,along.length(),thickness);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,along.normalize()));
    g.translate(...a.clone().lerp(b,.5).toArray());
    const tint=new THREE.Color(colour);
    const c=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<c.length;i+=3) tint.toArray(c,i);
    g.setAttribute('color',new THREE.BufferAttribute(c,3));
    spans.push(g);
  };
  const lamp=(v,c)=>{
    bulbs.push(...v.toArray());
    colours.push(...new THREE.Color(c).toArray());
  };
  // Forward-raked twin pylons, tapered banks of stays and low side lights.
  const bridge=(path,u,height,reach)=>{
    for(const side of [-1,1]){
      path.frame(u,f);
      const foot=point(f,side*1.66,-.42);
      const crown=point(f,side*2.14,height).addScaledVector(f.t,1.42);
      beam(foot,crown,.18,'#30465e',.24);
      const strip=f.lat.clone().multiplyScalar(-side*.092).addScaledVector(f.t,-.095);
      beam(foot.clone().add(strip),crown.clone().add(strip),.047,'#c7e4e8');
      lamp(crown,'#ff453d');
      for(let j=1;j<=8;j++){
        const top=crown.clone().lerp(foot,(8-j)*.065);
        for(const dir of [-1,1]){
          path.frame(u+dir*(reach/path.len)*j/8,f);
          const anchor=point(f,side*1.456,-.01);
          beam(anchor,top,.018,dir<0?'#87adbf':'#495d73');
          beam(anchor,point(f,side*1.456,.16),.082,'#8aa7b6');
        }
      }
    }
  };
  bridge(ramp,.58,5.35,15);
  bridge(route,cpU(0)+22/route.len,5.1,13);
  bridge(route,cpU(2)+21/route.len,5.8,16);
  bridge(route,cpU(4)+19/route.len,4.7,12);
  bridge(route,cpU(5)+22/route.len,5.1,15);
  for(const path of [ramp,route]){
    for(let d=0;d<path.len;d+=2.6){
      const u=d/path.len;
      if(path===route && u>GAP.u0 && u<GAP.u1) continue;
      path.frame(u,f);
      for(const s of [-1,1]){
        const anchor=point(f,s*1.372,.085);
        const tip=point(f,s*1.372,.226);
        beam(anchor,tip,.049,'#617480');
        const tone=s<0?'#ffd89e':'#97f8ff';
        beam(tip,point(f,s*1.372,.27),.067,tone);
        lamp(tip,tone);
      }
    }
  }
  const lights=new THREE.BufferGeometry();
  lights.setAttribute('position',new THREE.Float32BufferAttribute(bulbs,3));
  lights.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  const mesh=mergeGeometries(spans);
  spans.forEach(g=>g.dispose());
  return {mesh,lights};
}

// A short pulse runs along the inside of the kerb ahead of the car.
// Geometry follows the actual camber. The open jump stays completely clear.
function line(path,side){
  const sections=path===route?[[0,GAP.u0,340],[GAP.u1,1,230]]:[[0,1,120]];
  const mesh=path.sweep(sections,[[side*1.14,.026],[side*1.206,.026]]);
  const uv=mesh.attributes.uv;
  let index=0;
  for(const [a,b,n] of sections){
    for(let i=0;i<=n;i++){
      const distance=(a+(b-a)*i/n)*path.len+(path===route?ramp.len:0);
      uv.setY(index++,distance);
      uv.setY(index++,distance);
    }
  }
  return mesh;
}

function marking(i){
  const c=document.createElement('canvas');
  c.width=512;
  c.height=384;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#e8e7db';
  ctx.font='italic 900 310px Arial';
  ctx.textAlign='center';
  ctx.fillText(String(i+1).padStart(2,'0'),250,300,408);
  ctx.fillRect(67,334,368,7);
  ctx.clearRect(0,175,512,9);
  const tex=new THREE.CanvasTexture(c);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=8;
  const f=newFrame();
  route.frame(cpU(i)+4.35/route.len,f);
  const q=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.lat,f.t,f.up));
  return {tex,q,p:point(f,0,.041)};
}

export default function Skyway({glow,still}){
  const detail=useMemo(()=>steelwork(),[]);
  const markers=useMemo(()=>Array.from({length:N},(_,i)=>marking(i)),[]);
  const ribbons=useMemo(()=>[ramp,route].flatMap(p=>[-1,1].map(side=>line(p,side))),[]);
  const lead=useRef();
  const uniforms=useMemo(()=>({distanceOnRoad:{value:0},time:{value:0},strength:{value:1}}),[]);
  useEffect(()=>()=>{
    markers.forEach(m=>m.tex.dispose());
    ribbons.forEach(g=>g.dispose());
    detail.mesh.dispose();
    detail.lights.dispose();
  },[detail,ribbons,markers]);
  useFrame(({clock})=>{
    const approach=Math.max(0,Math.min(1,(view.metersOnRamp||0)/ramp.len));
    const d=ramp.len+view.driveU*route.len;
    uniforms.distanceOnRoad.value=THREE.MathUtils.lerp(approach*ramp.len,d,view.ws);
    uniforms.time.value=still?2:clock.elapsedTime;
    uniforms.strength.value=view.deckLight;
    lead.current.visible=view.deckLight>.01;
  });
  return <group ref={lead}>
    <mesh geometry={detail.mesh} renderOrder={6}>
      <meshBasicMaterial vertexColors toneMapped={false} transparent depthWrite={false} />
    </mesh>
    <points geometry={detail.lights} renderOrder={7}>
      <pointsMaterial size={.54} map={glow} vertexColors blending={THREE.AdditiveBlending} transparent opacity={.68} depthWrite={false} />
    </points>
    {ribbons.map((g,i)=><mesh key={i} geometry={g} renderOrder={6}>
      <shaderMaterial transparent depthWrite={false} side={THREE.DoubleSide} uniforms={uniforms} blending={THREE.AdditiveBlending}
        vertexShader={'varying float d; void main(){ d=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'}
        fragmentShader={`varying float d;
          uniform float time, distanceOnRoad, strength;
          void main(){
            float gap=d-distanceOnRoad;
            float pulse=pow(max(0.,1.-abs(mod(gap-time*6.+10.,20.)-10.)/3.8),2.);
            float on=(1.-smoothstep(18.,38.,gap))*smoothstep(-4.,0.,gap);
            float a=on*(.09+.91*pulse)*strength;
            gl_FragColor=vec4(.34,.92,1.,a);
          }`} />
    </mesh>)}
    {markers.map((m,i)=><mesh key={i} position={m.p} quaternion={m.q} renderOrder={6}>
      <planeGeometry args={[1.24,2.2]}/>
      <meshBasicMaterial map={m.tex} transparent opacity={.86} depthWrite={false} toneMapped={false}/>
    </mesh>)}
  </group>;
}
