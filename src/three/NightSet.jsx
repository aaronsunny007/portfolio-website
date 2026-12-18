import { useMemo } from 'react';
import * as THREE from 'three';
import { radialTexture } from './textures';

// Two planes of depth behind the crash barrier. The city is a distant matte,
// the luminous reflectors and trusses move in parallax with the camera.
function skyline(){
  const c=document.createElement('canvas');
  c.width=2048;
  c.height=512;
  const g=c.getContext('2d');
  let seed=82725;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  const sky=g.createLinearGradient(0,0,0,512);
  sky.addColorStop(0,'#050812');
  sky.addColorStop(.75,'#162e43');
  sky.addColorStop(1,'#412135');
  g.fillStyle=sky;
  g.fillRect(0,0,2048,512);
  for(let row=0;row<2;row++){
    for(let x=0;x<2048;){
      const w=32+Math.round(rand()*78), top=20+rand()*290+row*132;
      g.fillStyle=row?'#070f1a':'#0d1a29';
      g.fillRect(x,top,w,512);
      if(rand()>.63){
        g.fillRect(x+7,top-13,21,13);
        g.fillStyle='#ff3652';
        g.fillRect(x+11,top-15,4,3);
      }
      const tint=rand();
      for(let y=top+8;y<501;y+=13)for(let col=x+5;col<x+w-8;col+=10){
        if(rand()<.63) continue;
        g.fillStyle=tint>.85?'#ffb794':tint>.5?'#6ac2de':'#eaf2fe';
        g.globalAlpha=.13+.61*rand();
        g.fillRect(col,y,6,3+rand()*4);
      }
      g.globalAlpha=1;
      x+=w+rand()*12;
    }
  }
  const blurred=document.createElement('canvas');
  blurred.width=c.width;
  blurred.height=c.height;
  const ctx=blurred.getContext('2d');
  ctx.filter='blur(2.1px)';
  ctx.drawImage(c,0,0);
  const t=new THREE.CanvasTexture(blurred);
  t.colorSpace=THREE.SRGBColorSpace;
  return t;
}

export default function NightSet(){
  const city=useMemo(()=>skyline(),[]);
  const light=useMemo(()=>radialTexture(64),[]);
  const dots=useMemo(()=>{
    const coords=[],col=[];
    for(let i=0;i<99;i++){
      const x=-29+.59*i;
      const c=new THREE.Color(i%9===0?'#ffe6b1':x<0?'#18bfea':'#ff3554');
      coords.push(x,.82+(i%3)*.01,-7.5);
      col.push(c.r,c.g,c.b);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    return g;
  },[]);
  return <>
    {/* Low flush lane studs give the eye fixed points as the tail rotates. */}
    {[-1,1].map(side=><group key={side}>
      {Array.from({length:15},(_,i)=>{
        const x=(i-7)*1.6;
        const z=-.032*x*x+(side<0?-3.6:2.24);
        return <mesh key={i} position={[x,.005,z]} rotation-x={-Math.PI/2}>
          <planeGeometry args={[.26,.046]} />
          <meshBasicMaterial color={side<0?'#506577':'#51626a'} />
        </mesh>;
      })}
    </group>)}
    <mesh position={[0,5.35,-16]}>
      <planeGeometry args={[48,12]} />
      <meshBasicMaterial map={city} color="#94aac2" toneMapped={false} fog={false} />
    </mesh>
    <mesh position={[0,.365,-7.7]}>
      <boxGeometry args={[54,.73,.24]} />
      <meshStandardMaterial color="#18202e" roughness={.43} metalness={.51}/>
    </mesh>
    <points geometry={dots}>
      <pointsMaterial vertexColors size={.39} map={light} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
    {[-1,1].map(s=><group key={s} position={[s*13,0,-7.47]}>
      <mesh position={[0,.54,0]}>
        <boxGeometry args={[25.94,.024,.04]} />
        <meshBasicMaterial color={s<0?'#5bf5ff':'#ff3542'} toneMapped={false}/>
      </mesh>
      <mesh position={[0,.31,-.08]}>
        <boxGeometry args={[25.94,.038,.07]} />
        <meshBasicMaterial color="#51677a" toneMapped={false}/>
      </mesh>
    </group>)}
    {[-12,-6,0,6,12].map((x,i)=><group position={[x,0,-10.5]} key={x}>
      <mesh position={[0,3,0]}>
        <cylinderGeometry args={[.075,.11,6,8]} />
        <meshStandardMaterial color="#2b3641" />
      </mesh>
      <mesh position={[0,5.72,1.52]}>
        <boxGeometry args={[.17,.09,3.1]} />
        <meshBasicMaterial color={i%2?'#8ff7ff':'#fff4cd'} />
      </mesh>
      <mesh position={[0,5.38,2.98]}>
        <planeGeometry args={[3.4,2.9]} />
        <meshBasicMaterial map={light} color={i%2?'#50bbf4':'#fbd4b6'} transparent opacity={.4} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>)}
  </>;
}
