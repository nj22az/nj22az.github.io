import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from 'three';
export const HAIR_CHECK_LENGTH=1.96;
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const ease=(t,a,b)=>MathUtils.smoothstep(t,a,b);
const vec=()=>new Vector3();
const up=new Vector3(0,1,0);

export function makeLizzieHairCheck(actor){
  const {holder,model}=actor,bones=new Map();
  let hair=null;
  model.traverse(o=>{
    if(o.isBone)bones.set(norm(o.name),o);
    if(o.isSkinnedMesh&&o.material?.name==='WheatBlondeHair')hair=o;
  });
  const upper=bones.get('upperarml'),elbow=bones.get('forearml'),hand=bones.get('handl');
  const index=bones.get('index01l'),middle=bones.get('middle01l'),pinky=bones.get('pinky01l'),tip=bones.get('middle03l');
  const head=bones.get('head'),eye=bones.get('eyel');
  if(!upper||!elbow||!hand||!index||!middle||!pinky||!tip||!head||!eye||!hair)return null;
  holder.updateMatrixWorld(true);
  const local=o=>hand.worldToLocal(o.getWorldPosition(vec()));
  const m=local(middle),along=m.clone().normalize(),across=local(index).sub(local(pinky));
  across.addScaledVector(along,-across.dot(along)).normalize();
  const depth=across.clone().cross(along).normalize();
  const inverseBasis=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(across,along,depth)).invert();
  // Aim the distal middle-finger pad, not the wrist or the centre of the hand.
  const pad=local(tip).addScaledVector(along,.010);
  const eyes=holder.worldToLocal(eye.getWorldPosition(vec()));
  const surface=eyes.clone().add(new Vector3(.055,.016,-.041));
  const attr=hair.geometry.getAttribute('position'), raw=vec(), nearest=vec();
  let score=Infinity;
  for(let i=0;i<attr.count;i++){
    hair.getVertexPosition(i,raw);
    hair.localToWorld(raw);holder.worldToLocal(raw);
    if(raw.x<eyes.x+.021||raw.y<eyes.y-.042||raw.y>eyes.y+.085||raw.z>eyes.z+.006)continue;
    const d=raw.distanceToSquared(surface);
    if(d<score){score=d;nearest.copy(raw);}
  }
  if(score>.0064)return null;
  // Sit just outside the rendered hair card. Slide the finger behind the ear,
  // then withdraw on a wider arc so it does not sweep through her cheek.
  nearest.x+=.010;
  const temple=head.worldToLocal(holder.localToWorld(nearest));
  const save=[upper,elbow,hand,head].map(b=>[b,new Quaternion()]);
  const shoulder=vec(),knee=vec(),wrist=vec(),target=vec(),goal=vec(),dir=vec(),bend=vec(),nextElbow=vec();
  const from=vec(),to=vec(),offset=vec(),tangent=vec(),vertical=vec(),normal=vec(),out=vec();
  const world=new Quaternion(),parent=new Quaternion(),handQ=new Quaternion(),q=new Quaternion();
  const holderQ=new Quaternion(),mat=new Matrix4(),euler=new Euler(0,0,0,'YXZ');
  let dirty=false, measured=null;
  function setWorld(bone,rotation){
    bone.parent.getWorldQuaternion(parent);
    bone.quaternion.copy(parent.invert().multiply(rotation)).normalize();
    bone.updateWorldMatrix(false,false);
  }
  function swing(bone,u,v){
    if(u.lengthSq()<1e-8||v.lengthSq()<1e-8)return;
    q.setFromUnitVectors(u.normalize(),v.normalize());
    bone.getWorldQuaternion(world);
    setWorld(bone,q.multiply(world));
  }
  function restore(){
    if(!dirty)return;
    for(const [b,r] of save)b.quaternion.copy(r);
    dirty=false;
  }
  function update(t,amount=1){
    measured=null;
    if(!Number.isFinite(t)||amount<.001)return;
    const weight=ease(t,.06,.65)*(1-ease(t,1.20,1.88))*amount;
    if(weight<.001)return;
    holder.updateWorldMatrix(true,true);holder.getWorldQuaternion(holderQ);
    for(const [b,r] of save)r.copy(b.quaternion);
    dirty=true;
    head.quaternion.multiply(q.setFromEuler(euler.set(-.022*weight,.103*weight,-.038*weight)));
    head.updateWorldMatrix(false,false);
    const brush=ease(t,.70,1.20);
    const outward=.063*(1-ease(t,.38,.65))+.051*ease(t,1.20,1.52);
    target.copy(temple);head.localToWorld(target);
    offset.set(outward,.020*brush,-.031*brush).applyQuaternion(holderQ);target.add(offset);
    tangent.set(0,0,1).applyQuaternion(holderQ);
    vertical.copy(up).addScaledVector(tangent,-.24).normalize();
    tangent.addScaledVector(vertical,-tangent.dot(vertical)).normalize();
    normal.copy(tangent).cross(vertical).normalize();
    handQ.setFromRotationMatrix(mat.makeBasis(tangent,vertical,normal)).multiply(inverseBasis);
    hand.getWorldQuaternion(world);handQ.slerp(world,1-weight);
    upper.getWorldPosition(shoulder);elbow.getWorldPosition(knee);hand.getWorldPosition(wrist);
    const A=shoulder.distanceTo(knee),B=knee.distanceTo(wrist);
    offset.copy(pad).applyQuaternion(handQ);
    goal.copy(target).sub(offset).lerp(wrist,1-weight);
    dir.subVectors(goal,shoulder);
    const reach=MathUtils.clamp(dir.length(),Math.abs(A-B)+.006,A+B-.006);
    dir.normalize();
    bend.set(.46,-1.0,.95).applyQuaternion(holderQ);
    bend.addScaledVector(dir,-bend.dot(dir)).normalize();
    const d=(A*A-B*B+reach*reach)/(2*reach);
    nextElbow.copy(shoulder).addScaledVector(dir,d).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-d*d)));
    goal.copy(shoulder).addScaledVector(dir,reach);
    swing(upper,from.subVectors(knee,shoulder),to.subVectors(nextElbow,shoulder));
    elbow.getWorldPosition(knee);hand.getWorldPosition(wrist);
    swing(elbow,from.subVectors(wrist,knee),to.subVectors(goal,knee));
    setWorld(hand,handQ);
    out.copy(pad);hand.localToWorld(out);
    measured={t,weight,phase:t<.65?'reach':t<1.20?'brush':'release',
      gap:out.distanceTo(target),point:out.toArray(),target:target.toArray()};
  }
  return {restore,update,get measured(){return measured;}};
}
