import { Float32BufferAttribute } from 'three';
import { eyelidLoops } from './lizzie-eye-loop.mjs?v=hound-drinks-r03b-blink-r01';
const key='C10_Hound_RealBlink';
const expected=[
 ['reference albedo',15145,'face'],['Lash line',51,'upper'],
 ['Lashes   |',992,'fans'],['Eyelid   |',53,'lower'],
];
const witnesses={
 face:[[.0001543,.0086068,.0844614],[-.0662409,.1247727,.0052387],[-.0868931,.0739244,-.0170042]],
 upper:[[-.0455373,.0665907,.0547472],[.0455637,.0662123,.0550315],[.0191903,.064723,.0622234]],
 fans:[[-.0455116,.0667422,.0547721],[.0480522,.0685773,.0578982],[.0387908,.0629051,.0621104]],
 lower:[[-.0454347,.0659354,.0547851],[.0454354,.0658095,.0547859],[.0193186,.0644741,.0620036]],
};
function knownShape(o,part){
 const a=o.geometry.attributes.position;
 return [0,Math.floor(a.count*.5),a.count-1].every((i,j)=>
  witnesses[part][j].every((value,axis)=>Math.abs(a.getComponent(i,axis)-value)<2e-7));
}
const smooth=v=>{const x=Math.max(0,Math.min(1,v));return x*x*(3-2*x);};
function sample(entries,x){
 if(x<=entries[0][0])return entries[0].slice(1);
 for(let i=1;i<entries.length;i++){
   const [xr,yr,zr]=entries[i];
   if(x>xr)continue;
   const [xl,yl,zl]=entries[i-1];
   const u=(x-xl)/Math.max(xr-xl,.0000001);
   return [yl+(yr-yl)*u,zl+(zr-zl)*u];
 }
 return entries.at(-1).slice(1);
}
function get(i,part,attr){
 const sx=attr.getX(i),x=Math.abs(sx),y=attr.getY(i),z=attr.getZ(i);
 if(x<.0184||x>.0476||y<.050||y>.089||z<.050)return [0,0,0];
 const [up,down]=eyelidLoops[sx<0?'right':'left'];
 const [uy,uz]=sample(up,x),[dy,dz]=sample(down,x);
 const aperture=Math.max(0,uy-dy),mid=(uy+dy)*.5;
 const upper=part==='upper'||((part==='face'||part==='fans')&&y>mid);
 const bulge=smooth(aperture/.004);
 // Close on an asymmetric low-lid line with microscopic overlap near the
 // centre. Anchor the two canthi instead of scaling or hiding an iris mesh.
 const line=dy+aperture*.17;
 const seamY=line+(upper?-.00073:.00006)*bulge;
 const seamZ=Math.max(uz,dz)+bulge*(upper?.00085:.00023);
 let weight=1;
 if(part==='face'){
   const band=upper?.0108:.0072;
   const offset=Math.abs(y-(upper?uy:dy));
   weight=1-smooth(offset/band);
 }
 // The textured strip and lash fans use the same local offset as their
 // anchored skin rim. Fan width and tip detail stay intact.
 const outside=Math.max(0,up[0][0]-x,x-up.at(-1)[0]);
 const guard=(1-smooth(outside/.00105))*(1-smooth((.055-z)/.008));
 const sy=(seamY-(upper?uy:dy))*weight*guard;
 const sz=(seamZ-(upper?uz:dz))*weight*guard;
 return [0,sy,sz];
}
function eyeAttributes(o,part){
 const geo=o.geometry.clone(),attr=geo.attributes.position;
 const delta=new Float32Array(attr.count*3);
 for(let i=0;i<attr.count;i++)delta.set(get(i,part,attr),3*i);
 const morph=new Float32BufferAttribute(delta,3);morph.name=key;
 geo.morphTargetsRelative=true;
 geo.morphAttributes.position=[...(geo.morphAttributes.position||[]),morph];
 const oldInfluences=o.morphTargetInfluences,oldDictionary=o.morphTargetDictionary;
 const previous=Object.entries(oldDictionary||{}).map(([name,i])=>{
   geo.morphAttributes.position[i].name=name;
   return [name,o.morphTargetInfluences[i]];
 });
 o.geometry=geo;
 o.updateMorphTargets();
 for(const [name,value] of previous)o.morphTargetInfluences[o.morphTargetDictionary[name]]=value;
 const index=o.morphTargetDictionary[key];
 // A previously bound AnimationMixer may retain the original arrays.
 if(oldInfluences&&oldDictionary){
   oldInfluences[index]=0;oldDictionary[key]=index;
   o.morphTargetInfluences=oldInfluences;o.morphTargetDictionary=oldDictionary;
 }
 return index;
}
export function attachLizzieLids(actor){
 if(actor.spec?.id!=='lizzie')return null;
 const matches=[];
 actor.model.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||!o.material?.name?.startsWith('C10 PBR_'))return;
   const row=expected.find(([m,count])=>o.material.name.includes(m)&&o.geometry.attributes.position.count===count);
   if(row&&knownShape(o,row[2]))matches.push([o,row[2]]);
 });
 if(matches.length!==4||new Set(matches.map(a=>a[1])).size!==4)return null;
 const face=matches.find(x=>x[1]==='face')[0];
 if(!Object.hasOwn(face.morphTargetDictionary||{},'Stage_SpeechOpen')||!face.geometry.morphTargetsRelative)return null;
 const joints=matches.map(([o,part])=>[o,o.morphTargetDictionary?.[key]??eyeAttributes(o,part)]);
 const set=amount=>{
   const a=Math.max(0,Math.min(1,Number.isFinite(amount)?amount:0));
   for(const [o,index] of joints)o.morphTargetInfluences[index]=a;
 };
 return Object.freeze({set,parts:joints.length});
}
