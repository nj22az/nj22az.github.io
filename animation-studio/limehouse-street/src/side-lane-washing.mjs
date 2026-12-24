import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const WASH_CAM={x:-3.67,z:-8.05,yaw:3.12,pitch:.43};
const anchor=[[-5.032,4.14,-11.92],[-1.458,4.10,-12.39]];
const fittings=new T.MeshStandardMaterial({color:0x53463c,roughness:.8,metalness:.34});
const ropeMat=new T.MeshStandardMaterial({color:0x71624e,roughness:.96});
const pegs=new T.MeshStandardMaterial({color:0x886b47,roughness:.89});
const pieces=[
 {name:'ecru linen sheet',t:.185,width:.87,drop:.99,color:0xb8ab92,weave:0,depth:.078,billow:.12,roughness:.91},
 {name:'blue cotton work shirt',t:.425,width:.77,drop:.71,color:0x647384,weave:1,depth:.061,billow:.105,roughness:.93},
 {name:'checked wool towel',t:.647,width:.64,drop:.69,color:0x948481,weave:2,depth:.054,billow:.069,roughness:1},
 {name:'worn unbleached apron',t:.833,width:.63,drop:.91,color:0xa79776,weave:3,depth:.074,billow:.114,roughness:.96},
];
function weave(mode){
 const c=document.createElement('canvas');c.width=c.height=128;
 const g=c.getContext('2d'),im=g.createImageData(128,128);
 let seed=4351+13*mode;const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const i=(y*128+x)*4;
  const threads=(x%4===0?-8:3)+(y%3===0?-9:4)+(rng()-.5)*9;
  const stripe=((x+8)%39<4?-18:0)+((y+6)%35<4?-15:0)+((x+4)%39<1?8:0);
  const border=(x<3||x>124||y<3||y>124)?-14:0;
  const bib=mode===3&&x>31&&x<97&&y>65&&y<91&&(x<33||x>94||y===66||y===90)?-16:0;
  const seam=mode===1&&Math.abs(x-66)<2?-12:0;
  const c0=221+threads+(mode===2?stripe:0)+border+bib+seam;
  im.data[i]=c0;im.data[i+1]=c0+(mode===2?3:0);im.data[i+2]=c0+(mode===2?5:0);im.data[i+3]=255;
 }
 g.putImageData(im,0,0);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
function cloth(p){
 const W=14,H=18,g=new T.PlaneGeometry(1,1,W,H);
 const pos=g.attributes.position;
 for(let j=0;j<=H;j++)for(let i=0;i<=W;i++){
  const u=i/W,v=j/H, x=u-.5, free=Math.pow(v,.85);
  const pin=.34, span=Math.min(Math.abs(x-pin),Math.abs(x+pin));
  const scallop=.038*(1-v)*Math.min(1,span*4)+.034*free*Math.sin(u*6.28+.5);
  let edge=1+.026*Math.sin(v*8.9+p.t);
  if(p.weave===1)edge=v<.16? .56+.44*Math.sin(v/.16*1.571) : v<.42?1.00:.63+.07*v;
  if(p.weave===3)edge=.52+.48*Math.sin(v*1.57);
  const folds=p.depth*(.19+.81*free)*(
    .62*Math.sin(x*28+v*1.8+p.t*4)+.31*Math.sin(x*49-v*1.4)+.14*Math.sin(x*77+v*2));
  pos.setXYZ(j*(W+1)+i,p.width*x*edge+.045*free*free*Math.sin(p.t*12),-.018-p.drop*v-scallop,
    folds+p.billow*Math.sin(v*2.35)*(.87-.9*x*x));
 }
 pos.needsUpdate=true;g.computeVertexNormals();return g;
}
export function buildResidentialWashing(worldGroup, {lowfx=false}={}){
 const group=new T.Group();group.name='Residential side lane · washing';
 const A=new T.Vector3(...anchor[0]),B=new T.Vector3(...anchor[1]);
 const at=t=>A.clone().lerp(B,t).add(new T.Vector3(0,-.32*4*t*(1-t),0));
 const curve=new T.CatmullRomCurve3(Array.from({length:15},(_,i)=>at(i/14)));
 const parts=[new T.TubeGeometry(curve,22,.013,6,false)];
 const iron=[];
 for(const a of [A,B]){
  iron.push(new T.BoxGeometry(.088,.16,.098).translate(a.x,a.y,a.z));
  const ex=a===A?.069:-.069;
  iron.push(new T.TorusGeometry(.031,.009,5,12).rotateY(Math.PI/2).translate(a.x+ex,a.y,a.z));
  for (const y of [-.047,.047])
   iron.push(new T.SphereGeometry(.014,6,5).translate(a.x+Math.sign(ex)*.048,a.y+y,a.z));
 }
 const moves=[];
 const v=B.clone().sub(A),yaw=-Math.atan2(v.z,v.x);
 for(const p of pieces){
  const spot=at(p.t), pivot=new T.Group();pivot.position.copy(spot);
  const slope=Math.atan2(at(p.t+.01).y-at(p.t-.01).y,v.length()*.02);
  pivot.rotation.set(0,yaw,slope,'YXZ');
  const texture=weave(p.weave);
  const material=new T.MeshStandardMaterial({map:texture,color:p.color,roughness:p.roughness,metalness:0,
    side:T.DoubleSide,emissive:new T.Color(p.color).multiplyScalar(.045),emissiveIntensity:1});
  const m=new T.Mesh(cloth(p),material);m.name=p.name;m.castShadow=!lowfx;m.receiveShadow=true;pivot.add(m);
  const pinParts=[-.32,.32].map(k=>new T.BoxGeometry(.024,.077,.022)
    .rotateZ(k*.20).translate(k*p.width*(p.weave===1||p.weave===3?.64:1),-.006,.008));
  const pins=new T.Mesh(mergeGeometries(pinParts),pegs);pinParts.forEach(g=>g.dispose());pivot.add(pins);
  group.add(pivot);moves.push({pivot,phase:p.t*8,slope,p});
 }
 function join(gs,m){
  const mesh=new T.Mesh(mergeGeometries(gs),m);
  gs.forEach(g=>g.dispose());group.add(mesh);
 }
 join(parts,ropeMat);join(iron,fittings);
 group.userData={anchor,clothCount:moves.length,clearance:Math.min(...pieces.map(p=>at(p.t).y-p.drop-.10)),foldedVertices:moves.length*15*19};
 worldGroup.add(group);
 return (time)=>{
  for(const {pivot,phase,slope,p} of moves){
    const gust=Math.sin(time*.91+phase)*.034+Math.sin(time*1.7+phase*.6)*.016;
    pivot.rotation.x=gust*(p.weave===2?.62:1);
    pivot.rotation.z=slope+Math.sin(time*1.1+phase)*.009;
  }
 };
}
