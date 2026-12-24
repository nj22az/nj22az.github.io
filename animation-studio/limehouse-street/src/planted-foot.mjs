import * as T from 'three';
const norm=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
const cycle=4/3;
const contacts={l:[.14,.86],r:[.81,1.52]};
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};

export function nativeWalkPlant(model) {
 const bones=new Map();
 model.traverse(o=>{if(o.isBone)bones.set(norm(o.name),o);});
 const legs=['l','r'].map(side=>{
  const [hip,knee,ankle,toe]=['thigh','shin','foot','toe'].map(n=>bones.get(n+side));
  return {side,hip,knee,ankle,toe,raw:null,anchor:null,k:-1,yaw:0};
 });
 if(legs.some(l=>!l.hip||!l.knee||!l.ankle||!l.toe))return null;
 const h=new T.Vector3(), k=new T.Vector3(), f=new T.Vector3(), toe=new T.Vector3();
 const goal=new T.Vector3(), d=new T.Vector3(), bend=new T.Vector3(), nk=new T.Vector3();
 const u=new T.Vector3(), v=new T.Vector3(), w=new T.Vector3();
 const q=new T.Quaternion(), parent=new T.Quaternion(), prior=new T.Quaternion(), ankleQ=new T.Quaternion();
 function swing(b,from,to){
   if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
   q.setFromUnitVectors(from.normalize(),to.normalize());
   b.parent.getWorldQuaternion(parent);
   b.getWorldQuaternion(prior);
   b.quaternion.copy(parent.invert().multiply(q).multiply(prior)).normalize();
   b.updateWorldMatrix(false,true);
 }
 function restore(){
   for(const l of legs)if(l.raw){
     l.hip.quaternion.copy(l.raw[0]);l.knee.quaternion.copy(l.raw[1]);l.ankle.quaternion.copy(l.raw[2]);l.raw=null;
   }
 }
 function update(time,weight,yaw,moving) {
   for(const l of legs){
     const [a,b]=contacts[l.side];
     const pass=Math.floor((time-a+1e-7)/cycle);
     const phase=time-pass*cycle;
     if(!moving||weight<.84||phase<a||phase>b){
       l.anchor=null;l.k=-1;continue;
     }
     l.toe.getWorldPosition(toe);
     if(l.k!==pass||!l.anchor){l.anchor=toe.clone();l.k=pass;l.yaw=yaw;}
     if(Math.abs(Math.atan2(Math.sin(yaw-l.yaw),Math.cos(yaw-l.yaw)))>.14){
       l.anchor.copy(toe);l.yaw=yaw;continue;
     }
     const blend=.88*ease((phase-a)/.085)*ease((b-phase)/.090)*ease((weight-.84)/.13);
     if(blend<.002)continue;
     l.hip.getWorldPosition(h);l.knee.getWorldPosition(k);l.ankle.getWorldPosition(f);
     l.ankle.getWorldQuaternion(ankleQ);
     const upper=k.distanceTo(h),lower=f.distanceTo(k);
     // Keep the keyed pitch/roll and only reduce horizontal movement at the contact.
     w.subVectors(l.anchor,toe);w.y=0;w.clampLength(0,.067);goal.copy(f).addScaledVector(w,blend);
     d.subVectors(goal,h);
     const reach=Math.min(d.length(),upper+lower-.002);
     if(reach<=Math.abs(upper-lower)+.002)continue;
     d.normalize();goal.copy(h).addScaledVector(d,reach);
     bend.subVectors(k,h);bend.addScaledVector(d,-bend.dot(d));
     if(bend.lengthSq()<1e-5)continue;
     bend.normalize();
     const along=(upper*upper-lower*lower+reach*reach)/(2*reach);
     const height=Math.sqrt(Math.max(0,upper*upper-along*along));
     nk.copy(h).addScaledVector(d,along).addScaledVector(bend,height);
     l.raw=[l.hip.quaternion.clone(),l.knee.quaternion.clone(),l.ankle.quaternion.clone()];
     swing(l.hip,u.subVectors(k,h),v.subVectors(nk,h));
     l.knee.getWorldPosition(k);l.ankle.getWorldPosition(f);
     swing(l.knee,u.subVectors(f,k),v.subVectors(goal,k));
     l.ankle.parent.getWorldQuaternion(parent);
     l.ankle.quaternion.copy(parent.invert().multiply(ankleQ)).normalize();
     l.ankle.updateWorldMatrix(false,true);
   }
 }
 return {restore,update};
}
