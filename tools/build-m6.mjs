// Original coupe mesh, in metres. Run from the project root with node tools/build-m6.mjs.
// Cross sections are defined at the shoulder, allowing separate curvature of the bonnet,
// roof, rocker panels and nose. All four wheel hubs are independent animation pivots.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { writeFileSync } from 'node:fs';
const PI=Math.PI, {sin,cos,sqrt,abs,max,min,pow}=Math;
const V=(...p)=>new T.Vector3(...p);
const root=new T.Group();
root.name='Sunny_M6';
const palette=(name,color,metalness=.2,roughness=.4,other={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,side:T.DoubleSide,...other});
const paint=palette('Obsidian','#13161d',.55,.23);
const chrome=palette('Palladium','#a2adbc',.88,.21);
const alloy=palette('Graphite','#393f4b',.74,.27);
const black=palette('Carbon','#090b11',.18,.45);
const gap=palette('Vents','#020306',.08,.75);
const glass=palette('Crystal','#284657',.38,.22,{transparent:true,opacity:.24,depthWrite:false});
const lens=palette('Projectors','#142539',.68,.14);
const light=palette('Corona','#f0fcff',.1,.16,{emissive:'#c6edff',emissiveIntensity:1.9});
const red=palette('Tail','#650206',.25,.23,{emissive:'#ff100c',emissiveIntensity:1.55});
const blue=palette('Caliper','#1356bd',.4,.35);
const cyan=palette('M1','#3cd2ff'),ruby=palette('M3','#ff1630');
const soft=palette('Nappa','#201d22',.06,.67);
const rubber=palette('Rubber','#0c0d10',.03,.75);
const disk=palette('Rotor','#75737a',.76,.38);
let batches=new Map();
function add(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));
  g.translate(x,y,z);
  g.deleteAttribute('uv');
  if(!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  if(!batches.has(m)) batches.set(m,[]);
  batches.get(m).push(g);
}
function commit(group) {
  for(const [mat,gs] of batches){
    const mesh=new T.Mesh(mergeGeometries(gs),mat);
    mesh.name=group.name+'_'+mat.name;
    group.add(mesh);
  }
  batches=new Map();
}
function box(m,p,d,r=0,rx=0,ry=0,rz=0){
  add(r?new RoundedBoxGeometry(...d,1,r):new T.BoxGeometry(...d),m,...p,rx,ry,rz);
}
function pipe(m,pts,r,loop=false,steps=pts.length*2,rad=6){
  const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)),loop);
  add(new T.TubeGeometry(curve,steps,r,rad,loop),m);
}
function patch(m,n,k,point){
  const verts=[],idx=[];
  for(let i=0;i<=n;i++) for(let j=0;j<=k;j++){
    verts.push(...point(i/n,j/k));
    const a=i*(k+1)+j,b=a+k+1;
    if(i<n&&j<k) idx.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  add(g,m);
}
const clamp=t=>max(0,min(1,t));
const mix=(a,b,t)=>a+(b-a)*t;
const quad=(a,b,c,t)=>mix(mix(a,b,t),mix(b,c,t),t);
const list=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const peak=(t,w)=>Math.exp(-((t/w)**2));
const width=z=>.917+.049*peak(z+1.34,.62)+.034*peak(z-1.47,.58)-.054*peak(z-2.2,.29)-.043*peak(z+2.25,.31);
const shoulder=z=>.812-.024*z+.046*peak(z+1.32,.73)+.052*peak(z-1.5,.53)-.053*peak(z-2.21,.32);
const front=x=>2.44-.316*x*x;
const tail=x=>-2.43+.22*x*x;
const drop=z=>.84-.031*z+.017*peak(z+1.6,.52)-.060*peak(z-2.44,.48);
const zF=2.18,zB=-2.245;
const height=(z,u)=>mix(drop(z),shoulder(z),u**2)+.022*peak(u-.74,.13)+.012*peak(u-.48,.09);
function deck(z,u,s){
  const x=width(z)*u;
  const bend=clamp((z-1.55)/.63)*(front(x)-zF)*clamp((1-u)*12)+clamp((-z-1.75)/.495)*(tail(x)-zB)*clamp((1-u)*12);
  return [s*x,height(z,u),z+bend];
}
const axle=z=>abs(z-1.485)<abs(z+1.34)?1.485:-1.34;
function lower(z) {
  const d=abs(z-axle(z));
  return d<.386?.345+sqrt(max(0,.386**2-d*d)):mix(.345,.126,clamp((d-.386)/.025));
}
function side(z,y,s){
  const f=clamp((y-.13)/.7);
  const cut=abs(z-axle(z));
  const line=.695-.036*z;
  const x=width(z)-.046*(1-f)**2-.028*peak(y-.40,.135)*peak(z,1.18)+.01*peak(y-line,.022)+.017*peak(y-.184,.041)+.014*peak(Math.hypot(cut,y-.345)-.396,.067);
  return [s*x,y,z];
}
for(const s of [-1,1]){
  patch(paint,48,18,(v,u)=>deck(mix(.895,zF,v),u,s));
  patch(paint,20,18,(v,u)=>deck(mix(zB,-1.86,v),u,s));
  patch(paint,68,7,(v,u)=>deck(mix(-1.86,.895,v),.886+u*.114,s));
  patch(paint,248,26,(v,u)=>{
    const z=mix(zB,zF,v);
    return side(z,mix(lower(z),shoulder(z)+.002,u),s);
  });
  for(const zc of [-1.34,1.485]){
    const arch=t=>[zc+.389*cos(PI*t),.345+.389*sin(PI*t)];
    pipe(paint,list(36,t=>side(...arch(t),s)),.016);
    patch(gap,48,4,(u,v)=>{
      const [z,y]=arch(u);
      return [mix(width(z),.55,v)*s,y-.008,z];
    });
  }
  pipe(paint,[[-.95,.154],[-.78,.14],[.77,.14],[1.08,.17]].map(([z,y])=>side(z,y,s)),.032);
  pipe(chrome,[[-.92,.159],[-.4,.153],[.7,.153],[1.04,.184]].map(([z,y])=>[s*(abs(side(z,y,s)[0])+.033),y,z]),.006);
  for(const u of [.49,.779]) pipe(black,list(20,t=>deck(.91+t*1.26,u,s)),.003);
  const seam=[[-.75,.87],[-.745,.73],[-.7,.48],[-.625,.248],[-.55,.211],[.83,.212],[.904,.26],[.92,.63],[.87,.798]];
  pipe(gap,seam.map(([z,y])=>side(z,y,s)),.005);
  box(black,[s*.93,.715,-.548],[.024,.039,.193],.01);
  box(alloy,[s*.945,.718,-.549],[.021,.022,.164],.01);
  pipe(gap,[[1.103,.631],[.979,.619],[.992,.492],[1.018,.447],[1.065,.539]].map(([z,y])=>side(z,y,s)),.012,true);
  box(chrome,[s*.952,.61,1.035],[.018,.022,.133],.008);
  // Mirror arms and mirror caps
  pipe(black,[[s*.79,.853,.735],[s*.902,.892,.669],[s*.977,.922,.692]],.023);
  box(paint,[s*1.007,.956,.689],[.206,.10,.128],.049,0,s*.2);
  box(alloy,[s*1.006,.952,.631],[.162,.071,.015],.007,0,s*.2);
  pipe(chrome,[[s*.936,.949,.746],[s*1.018,.948,.753],[s*1.103,.958,.699]],.005);
}
box(gap,[0,.22,0],[1.28,.165,4.49],.065);

// The glazing follows the same rails as the roof. Sweep the windscreen into the A-pillars.
function cockpit(t,u,s){
  const x=abs(u);
  const w=quad(.801,.748,.647,t);
  const z=quad(.895,.526,-.035,t);
  return [s*w*x,quad(height(.895,.886*x),1.149-.05*x,1.342-.036*x*x,t),z+.041*(1-x*x)*sin(PI*t)];
}
function roof(t,u,s){
  return [s*u*quad(.647,.642,.652,t),quad(1.342,1.432,1.321,t)-.036*u*u,-.035-1.014*t];
}
function rear(t,u,s){
  return [s*u*mix(.652,.856,t),quad(1.321-.036*u*u,1.222-.04*u,height(-1.86,.886*u),t),-1.049-.811*t];
}
function glazing(t,v,s){
  const a=cockpit(t,1,s);
  const b=rear(1-t,1,s);
  const z=mix(a[2],b[2],v),y=height(z,.886);
  return [s*mix(a[0],b[0],v),mix(a[1],b[1],v)+(y-mix(height(.895,.886),height(-1.86,.886),v))*(1-t)+.096*t*v*(1-v),z];
}
for(const s of [-1,1]){
  patch(glass,14,12,(t,u)=>cockpit(t,u,s));
  patch(paint,18,14,(t,u)=>roof(t,u,s));
  patch(glass,14,10,(t,u)=>rear(t,u*.86,s));
  patch(paint,14,4,(t,u)=>rear(t,.86+.14*u,s));
  patch(glass,10,18,(t,v)=>glazing(t,v*.825,s));
  patch(paint,12,6,(t,v)=>glazing(t,.825+.175*v,s));
  pipe(paint,list(12,t=>cockpit(t,1,s)),.039);
  pipe(paint,list(10,t=>roof(t,1,s)),.028);
  pipe(paint,list(10,t=>rear(t,1,s)),.038);
  pipe(black,list(10,t=>glazing(t,.826,s)),.019);
  pipe(chrome,list(12,t=>glazing(t,0,s)).concat(list(10,t=>roof(t,.994,s)).slice(1,9),list(10,t=>glazing(1-t,.822,s)).slice(1),list(18,t=>glazing(0,(1-t)*.822,s)).slice(1,-1)),.007,true);
  pipe(black,list(10,t=>glazing(t,.64+.09*t,s)),.016);
  pipe(black,list(16,v=>glazing(0,v,s)),.019);
  pipe(black,list(10,t=>cockpit(1,t,s)),.02);
  pipe(paint,list(10,t=>rear(0,t,s)),.014);
  for (const [x,z] of [[.79,1.485],[.805,-1.34]]) box(blue,[s*(x+.081),.345,z-.186],[.036,.173,.057],.016);
  // Soft bolster buckets and headrests
  box(soft,[s*.38,.685,-.422],[.459,.61,.146],.066,-.18);
  box(soft,[s*.38,1.077,-.485],[.285,.242,.135],.061,-.12);
  box(soft,[s*.38,.361,-.171],[.45,.118,.564],.048);
  for(const k of [-1,1]){
    box(black,[s*.38+k*.196,.683,-.38],[.107,.529,.202],.049,-.19);
    pipe(chrome,list(5,t=>[s*.38+k*.179,.485+.432*t,-.229-.09*t]),.003);
  }
}
box(black,[0,.715,.651],[1.595,.198,.47],.069);
box(black,[0,.569,-1.36],[1.566,.573,.497],.09);
box(black,[0,.436,-.012],[.24,.26,.89],.044);
pipe(black,[[0,1.292,.047],[0,1.231,.068]],.014);
box(black,[0,1.212,.053],[.247,.071,.042],.018);
const wheel=t=>[.38+.17*cos(2*PI*t),.886+.157*sin(2*PI*t),.245+.065*sin(2*PI*t)];
pipe(black,list(29,wheel).slice(0,-1),.019,true,42,9);
for(const a of [0,.5,.75])pipe(alloy,[[.38,.886,.245],wheel(a)],.018);
box(black,[.38,.886,.245],[.15,.121,.077],.027);
pipe(black,[[.38,.886,.25],[.38,.72,.578]],.048);

// Wrap a continuous bumper across the nose and tail, following the deck edge.
for(const s of [-1,1]){
  for(const [z,face,dir] of [[zF,front,1],[zB,tail,-1]]){
    patch(paint,42,20,(u,v)=>{
      const [x,y,top]=deck(z,u,s);
      return [x,mix(.116,y,v),top+dir*(.003-.026*peak(v-.13,.14)-.008*peak(v-.55,.09))*clamp((1-u)*15)];
    });
    pipe(black,list(36,t=>[s*t*.892,.116,face(.892*t)+dir*.018]),.024);
  }
}
const loop=(x,y,w,h,n=3.7,tilt=0)=>list(36,t=>{
  const c=cos(t*2*PI),a=sin(t*2*PI);
  const dx=w*Math.sign(c)*pow(abs(c),2/n),dy=h*Math.sign(a)*pow(abs(a),2/n);
  return [x+dx+dy*tilt,y+dy];
}).slice(0,-1);
function inset(s,pts,m,trim,thick=.009,z=.016,back=false){
  const pos=([x,y],offset)=>[s*x,y,back?tail(x)-offset:front(x)+offset];
  const mid=pts.reduce(([a,b],[x,y])=>[a+x/pts.length,b+y/pts.length],[0,0]);
  const g=new T.BufferGeometry();
  const verts=[pos(mid,z),...pts.map(p=>pos(p,z))];
  g.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));
  g.setIndex(pts.flatMap((_,i)=>[0,i+1,(i+1)%pts.length+1]));
  g.computeVertexNormals();
  add(g,m);
  if(trim)pipe(trim,pts.map(p=>pos(p,z+.001)),thick,true,pts.length);
}
function circle(m,x,y,z,r,rx=0,ry=0){
  add(new T.CircleGeometry(r,24),m,x,y,z,rx,ry);
}
function roundel(y,z,ry){
  circle(chrome,0,y,z,.044,0,ry);
  circle(gap,0,y,z+.001*cos(ry),.039,0,ry);
  for(let i=0;i<4;i++)add(new T.CircleGeometry(.027,9,PI*i/2,PI/2),i%2?chrome:blue,0,y,z+.002*cos(ry),0,ry);
}
for(const s of [-1,1]){
  // Paired kidneys, contoured brightwork and individual twin vertical blades
  const kidney=loop(.217,.564,.194,.103,3.65,.065).map(([x,y])=>[x+.48*(y-.564)*(x-.22),y+.03*(x-.16)]);
  inset(s,kidney,gap,chrome,.011,.024);
  for(let j=0;j<8;j++){
    const x=.063+.043*j,h=.088-.015*pow(abs((x-.216)/.16),5);
    for(const dx of [-.005,.005]){
      const line=list(4,t=>[s*(x+dx+.022*(t-.5)),.564+(2*t-1)*h,front(x)+.032+.006*sin(PI*t)]);
      pipe(alloy,line,.0045,false,5,5);
    }
  }
  inset(s,[[.044,.187],[.456,.184],[.412,.354],[.374,.365],[.018,.36],[-.01,.351],[-.01,.19]],gap,black,.007,.019);
  inset(s,[[.487,.362],[.545,.386],[.787,.398],[.838,.381],[.859,.324],[.838,.194],[.735,.182],[.544,.191],[.525,.244]],gap,paint,.014,.021);
  for(let i=0;i<5;i++)for(const [a,b] of [[.016,.425-i*.009],[.549,.825]]){
    pipe(alloy,list(9,t=>{const x=mix(a,b,t);return [s*x,.212+.029*i,front(x)+.032];}),.0027,false,10,4);
  }
  pipe(paint,[[.455,.391],[.486,.356],[.531,.193],[.614,.156],[.824,.142]].map(([x,y])=>[s*x,y,front(x)+.04]),.022);
  // Recessed lamp housings, two projector lenses and clipped daylight rings per side
  const lamp=[[.419,.533],[.457,.594],[.498,.634],[.616,.674],[.748,.695],[.846,.688],[.833,.609],[.772,.553],[.682,.53],[.511,.52]];
  inset(s,lamp,lens,black,.011,.026);
  for(const x of [.556,.709]){
    const y=x<.6?.586:.609;
    const ring=loop(x,y,.060,.047,2.55);
    inset(s,ring,gap,chrome,.005,.04);
    circle(lens,s*x,y,front(x)+.047,.035,0,s*.38);
    pipe(light,ring.map(([u,v])=>[s*u,min(v,y+.029),front(u)+.051]),.005,true,32);
  }
  pipe(light,[[.454,.608],[.558,.645],[.694,.668],[.801,.682]].map(([x,y])=>[s*x,y,front(x)+.048]),.006);
  pipe(chrome,[[.439,.534],[.536,.518],[.731,.542],[.823,.595]].map(([x,y])=>[s*x,y,front(x)+.035]),.004);
  inset(s,loop(.64,.703,.236,.073,3.2,.23),black,paint,.007,.024,true);
  for(const y of [.678,.717])pipe(red,[[.427,y],[.605,y],[.747,y+.011],[.824,y+.027],[.85,y+.06]].map(([x,h])=>[s*x,h,tail(x)-.044]),.011);
  pipe(paint,list(16,t=>[s*.86*t,.912-.033*t*t,tail(t*.86)]),.022);
  for(const x of [.574,.706]){
    circle(gap,s*x,.188,tail(x)-.033,.058,0,PI);
    add(new T.TorusGeometry(.054,.007,6,24),chrome,s*x,.188,tail(x)-.038);
  }
}
roundel(.706,2.461,0);roundel(.733,-2.454,PI);
box(black,[0,.41,2.466],[.523,.116,.026],.009);
box(black,[0,.53,-2.446],[.523,.116,.026],.009);
for(const [i,m] of [cyan,blue,ruby].entries())box(m,[-.294+i*.012,.603,front(.294)+.044],[.012,.032,.007],0,0,0,-.31);
commit(root);

// Five pairs of forged spokes, dished faces, machined edges and ventilated discs.
// Share all wheel buffers between the four hubs in the exported file.
const master=new T.Group();
master.name='Hub';
function rim(m,r,t,x){
  add(new T.TorusGeometry(r,t,7,52),m,x,0,0,0,PI/2);
}
function barrel(m,r,d,x){
  add(new T.CylinderGeometry(r,r,d,52),m,x,0,0,0,0,PI/2);
}
patch(rubber,64,10,(u,v)=>{
  const profile=[[-.105,.26],[-.121,.29],[-.123,.317],[-.117,.336],[-.093,.345],[0,.345],[.093,.345],[.117,.336],[.123,.317],[.121,.29],[.105,.26]];
  const [x,r]=profile[Math.round(v*10)];
  return [x,r*sin(2*PI*u),r*cos(2*PI*u)];
});
for(const x of [-.067,-.02,.02,.067])rim(gap,.344,.002,x);
rim(alloy,.279,.012,.106);
rim(chrome,.282,.003,.119);
rim(rubber,.317,.002,.122);
barrel(gap,.274,.152,-.032);
barrel(disk,.222,.02,.052);
barrel(alloy,.091,.041,.07);

for(let j=0;j<5;j++){
  const a=2*PI*j/5;
  for(const s of [-1,1]){
    const point=(u,v,d)=>{
      const x=quad(.094,.118,.117,u)+d, angle=a+s*(.104+.099*u)+.087*u;
      const r=.05+u*.228;
      const q=v*(.019-u*.006);
      return [x,r*cos(angle)-q*sin(angle),r*sin(angle)+q*cos(angle)];
    };
    patch(alloy,6,2,(u,v)=>point(u,v*2-1,.005));
    for(const k of [-1,1])patch(black,6,1,(u,v)=>point(u,k,.005-.022*v));
    pipe(chrome,list(7,t=>point(t,s,.006)),.002,false,9,4);
  }
  circle(chrome,.111,.042*cos(a),.042*sin(a),.007,0,PI/2);
}
barrel(alloy,.062,.022,.095);
rim(chrome,.029,.003,.108);
barrel(black,.026,.006,.108);
for(let i=0;i<4;i++)add(new T.CircleGeometry(.023,6,PI*i/2,PI/2),i%2?chrome:blue,.112,0,0,0,PI/2);
commit(master);
for(const [id,s,x,z] of [['fl',-1,.79,1.485],['fr',1,.79,1.485],['rl',-1,.805,-1.34],['rr',1,.805,-1.34]]){
  const pivot=master.clone();
  pivot.name='Wheel_'+id;
  pivot.scale.x=s;
  pivot.position.set(s*x,.345,z);
  root.add(pivot);
}
globalThis.FileReader=class {
  readAsArrayBuffer(blob){blob.arrayBuffer().then(buffer=>{this.result=buffer;this.onloadend?.()});}
};
const buffer=await new GLTFExporter().parseAsync(root,{binary:true});
writeFileSync('public/models/sunny-m6.glb',Buffer.from(buffer));
console.log('Wrote sunny-m6.glb',buffer.byteLength);
