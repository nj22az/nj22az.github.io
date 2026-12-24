import {Euler,MathUtils,Quaternion} from 'three';
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const allowed=new Map([['stagespeechopen','open'],['mouthopenah','open'],['mouthopeneh','vowel'],['stagesoftsmile','smile'],['smilel','smile'],['smiler','smile']]);
export function makePubActing(actor){
  const joints=[], morphs=[];
  actor.model.traverse(o=>{
    const n=norm(o.name);
    if(o.isBone&&['neck','head','eyel','eyer'].includes(n))joints.push({o,n,q:new Quaternion()});
    for(const [key,i] of Object.entries(o.morphTargetDictionary||{})){
      const mode=allowed.get(norm(key));
      if(mode)morphs.push({o,i,mode,value:0});
    }
  });
  const q=new Quaternion(),e=new Euler(0,0,0,'YXZ');
  let dirty=false,yaw=0,mouth=0;
  function restore(){
    if(!dirty)return;
    for(const x of joints)x.o.quaternion.copy(x.q);
    for(const x of morphs)x.o.morphTargetInfluences[x.i]=x.value;
    dirty=false;
  }
  function update(dt,pose){
    if(!pose){yaw=0;mouth=0;return;}
    const p=actor.holder.position,r=actor.holder.rotation.y;
    const goal=Math.atan2(pose.x-p.x,pose.z-p.z)-r;
    const y=MathUtils.clamp(Math.atan2(Math.sin(goal),Math.cos(goal)),-.36,.36)*pose.strength;
    const lift=pose.speaking?(Math.sin(pose.speaking*19)*.36+Math.sin(pose.speaking*29)*.2+.49)*.53:0;
    yaw+=(y-yaw)*(1-Math.exp(-7*dt));
    mouth+=(lift-mouth)*(1-Math.exp(-15*dt));
    dirty=true;
    for(const x of joints){
      x.q.copy(x.o.quaternion);
      // Canonical retail rigs have +Y along these bones; a small distributed head look.
      const scale=x.n==='neck'?.44:x.n==='head'?.49:.13;
      x.o.quaternion.multiply(q.setFromEuler(e.set(.035*pose.strength,yaw*scale,0)));
    }
    for(const x of morphs){
      const I=x.o.morphTargetInfluences;
      x.value=I[x.i];
      const add=x.mode==='smile'?.06*pose.strength:x.mode==='vowel'?mouth*.18:mouth;
      I[x.i]=MathUtils.clamp(x.value+add,0,.72);
    }
  }
  return {restore,update,get stats(){return {gazeJoints:joints.length,facialTargets:morphs.length,mouth};}};
}
