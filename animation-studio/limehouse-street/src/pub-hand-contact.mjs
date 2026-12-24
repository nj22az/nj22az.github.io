import { Matrix4, Quaternion, Vector3 } from 'three';
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const up=new Vector3(0,1,0);

export function makePubHandContact(actor){
  const bones=new Map();
  actor.model.traverse(o=>{if(o.isBone)bones.set(norm(o.name),o);});
  const get=(n,s)=>bones.get(norm(n+s));
  const legs=new Map();
  actor.holder.updateWorldMatrix(true,true);
  for(const key of ['L','R']){
    const upper=get('upperarm',key),lower=get('forearm',key),hand=get('hand',key);
    const index=get('index01',key),middle=get('middle01',key),pinky=get('pinky01',key);
    if(!upper||!lower||!hand||!index||!middle||!pinky)continue;
    const local=o=>hand.worldToLocal(o.getWorldPosition(new Vector3()));
    const m=local(middle),along=m.clone().normalize();
    const right=local(index).sub(local(pinky));
    right.addScaledVector(along,-right.dot(along)).normalize();
    if(right.lengthSq()<.9)continue;
    const cross=right.clone().cross(along).normalize();
    const inverseBasis=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right,along,cross)).invert();
    legs.set(key,{upper,lower,hand,pad:m.multiplyScalar(.62),inverseBasis,
      save:[upper,lower,hand].map(b=>[b,new Quaternion()])});
  }
  const v=()=>new Vector3();
  const shoulder=v(),elbow=v(),wrist=v(),goal=v(),target=v(),bend=v(),dir=v(),wanted=v(),newElbow=v(),palm=v();
  const across=v(),zAxis=v(),spare=v(),m=new Matrix4(),delta=new Quaternion(),world=new Quaternion(),parent=new Quaternion(),handQ=new Quaternion();
  let active=null,measure=null;
  function setWorld(b,q){
    b.parent.getWorldQuaternion(parent);
    b.quaternion.copy(parent.invert().multiply(q)).normalize();
    b.updateWorldMatrix(false,false);
  }
  function restore(){
    if(!active)return;
    for(const [b,q] of active.save)b.quaternion.copy(q);
    active=null;
  }
  function swing(b,from,to){
    if(from.lengthSq()<1e-8||to.lengthSq()<1e-8)return;
    delta.setFromUnitVectors(from.normalize(),to.normalize());
    b.getWorldQuaternion(world);
    setWorld(b,delta.multiply(world));
  }
  function update(job){
    measure=null;
    if(!job||job.weight<.002)return;
    const l=legs.get(job.hand);
    if(!l)return;
    active=l;for(const [b,q] of l.save)q.copy(b.quaternion);
    l.upper.getWorldPosition(shoulder);l.lower.getWorldPosition(elbow);l.hand.getWorldPosition(wrist);
    const L1=shoulder.distanceTo(elbow), L2=elbow.distanceTo(wrist);
    touch: {
      if(!Number.isFinite(L1+L2)||L1<.05||L2<.05)break touch;
      const weight=job.weight;
      across.set(Math.cos(job.angle),0,-Math.sin(job.angle));
      zAxis.copy(across).cross(up).normalize();
      handQ.setFromRotationMatrix(m.makeBasis(across,up,zAxis)).multiply(l.inverseBasis);
      l.hand.getWorldQuaternion(world);
      handQ.slerp(world,1-weight);
      palm.copy(l.pad).applyQuaternion(handQ);
      target.set(job.x,job.y,job.z);
      goal.copy(target).sub(palm).lerp(wrist,1-weight);
      dir.subVectors(goal,shoulder);
      const distance=dir.length();
      const reach=Math.min(L1+L2-.006,Math.max(Math.abs(L1-L2)+.006,distance));
      dir.normalize();
      // Anatomical elbow bend rather than scaling the arm to reach the plate.
      bend.set(job.hand==='L'?-.26:.26,-1,-job.side*.14);
      bend.addScaledVector(dir,-bend.dot(dir)).normalize();
      const forward=(L1*L1-L2*L2+reach*reach)/(2*reach);
      newElbow.copy(shoulder).addScaledVector(dir,forward).addScaledVector(bend,Math.sqrt(Math.max(0,L1*L1-forward*forward)));
      goal.copy(shoulder).addScaledVector(dir,reach);
      swing(l.upper,wanted.subVectors(elbow,shoulder),spare.subVectors(newElbow,shoulder));
      l.lower.getWorldPosition(elbow);l.hand.getWorldPosition(wrist);
      swing(l.lower,wanted.subVectors(wrist,elbow),spare.subVectors(goal,elbow));
      setWorld(l.hand,handQ);
      l.hand.localToWorld(palm.copy(l.pad));
      measure={hand:job.hand,error:palm.distanceTo(target),reachError:Math.max(0,distance-reach),
        point:palm.toArray(),target:target.toArray(),weight};
    }
  }
  return {restore,update,get measure(){return measure;},ready:legs.size===2};
}
