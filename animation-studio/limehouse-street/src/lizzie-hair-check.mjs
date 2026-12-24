import {Euler,MathUtils,Matrix4,Quaternion,Vector3} from 'three';
const GESTURE_PACE=.73;
export const HAIR_CHECK_LENGTH=2.73/GESTURE_PACE;
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const ease=(t,a,b)=>MathUtils.smoothstep(t,a,b);
const vec=()=>new Vector3();
const up=new Vector3(0,1,0);
const POLE_REST=-.42, POLE_BRUSH=-1.60;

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
  let score=Infinity,anchor=-1;
  for(let i=0;i<attr.count;i++){
    hair.getVertexPosition(i,raw);
    hair.localToWorld(raw);holder.worldToLocal(raw);
    if(raw.x<eyes.x+.021||raw.y<eyes.y-.042||raw.y>eyes.y+.085||raw.z>eyes.z+.006)continue;
    const d=raw.distanceToSquared(surface);
    if(d<score){score=d;nearest.copy(raw);anchor=i;}
  }
  if(score>.0064)return null;
  // Sit just outside the rendered hair card. Slide the finger behind the ear,
  // then withdraw on a wider arc so it does not sweep through her cheek.
  actor.lizzieHair?.setTouchAnchor(anchor);
  const rest=head.worldToLocal(holder.localToWorld(nearest.clone()));
  nearest.x+=.005;
  const temple=head.worldToLocal(holder.localToWorld(nearest));
  const save=[upper,elbow,hand,head].map(b=>[b,new Quaternion()]);
  const shoulder=vec(),knee=vec(),wrist=vec(),target=vec(),goal=vec(),dir=vec(),bend=vec(),nextElbow=vec();
  const from=vec(),to=vec(),offset=vec(),tangent=vec(),vertical=vec(),normal=vec(),out=vec();
  const world=new Quaternion(),parent=new Quaternion(),handQ=new Quaternion(),q=new Quaternion();
  const holderQ=new Quaternion(),mat=new Matrix4(),euler=new Euler(0,0,0,'YXZ');
  let dirty=false, measured=null, touch=0;
  const lock=vec(), unmoved=vec();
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
    measured=null;touch=0;
    if(!Number.isFinite(t)||amount<.001)return;
    const elapsed=t;t*=GESTURE_PACE;
    const weight=ease(t,.04,.49)*(1-ease(t,1.99,2.61))*amount;
    if(weight<.001)return;
    holder.updateWorldMatrix(true,true);holder.getWorldQuaternion(holderQ);
    for(const [b,r] of save)r.copy(b.quaternion);
    dirty=true;
    head.quaternion.multiply(q.setFromEuler(euler.set(-.022*weight,.103*weight,-.038*weight)));
    head.updateWorldMatrix(false,false);
    const brush=ease(t,.86,1.27);
    // Solve the reachable pose near the hair, not a series of wrist targets
    // all the way down to the straight-arm rest. Blend to that pose below.
    const arc=(1-ease(t,.32,.86))+ease(t,1.31,2.11);
    target.copy(temple);head.localToWorld(target);
    offset.set(0,.011*brush,-.018*brush).applyQuaternion(holderQ);target.add(offset);
    tangent.set(0,0,1).applyQuaternion(holderQ);
    vertical.copy(up).addScaledVector(tangent,-.42).normalize();
    tangent.addScaledVector(vertical,-tangent.dot(vertical)).normalize();
    normal.copy(tangent).cross(vertical).normalize();
    handQ.setFromRotationMatrix(mat.makeBasis(tangent,vertical,normal)).multiply(inverseBasis);
    hand.getWorldQuaternion(world);handQ.slerp(world,.62*arc);

    upper.getWorldPosition(shoulder);elbow.getWorldPosition(knee);hand.getWorldPosition(wrist);
    const A=shoulder.distanceTo(knee),B=knee.distanceTo(wrist);
    offset.copy(pad).applyQuaternion(handQ);
    goal.copy(target).sub(offset);
    // Put the wrist, rather than the fingertips, at the passing mark. A
    // fingertip goal near the torso can fold the wrist back toward the face.
    offset.set(.074,-.312,.121).applyQuaternion(holderQ).add(shoulder);
    goal.lerp(offset,arc);
    const clearance=Math.sin(Math.PI*arc);
    offset.set(.068*clearance,0,.098*clearance).applyQuaternion(holderQ);
    goal.add(offset);
    dir.subVectors(goal,shoulder);
    const reach=MathUtils.clamp(dir.length(),Math.abs(A-B)+.006,A+B-.006);
    dir.normalize();
    // Carry the lateral plane along the forward reach; projecting onto
    // a fixed pole becomes unstable when the arm crosses that pole.
    const blend=1-arc;
    bend.set(1,0,0).applyQuaternion(holderQ);
    tangent.set(0,0,1).applyQuaternion(holderQ);
    bend.applyQuaternion(q.setFromUnitVectors(tangent,dir));
    bend.applyAxisAngle(dir, POLE_REST + (POLE_BRUSH-POLE_REST)*blend);
    const d=(A*A-B*B+reach*reach)/(2*reach);
    nextElbow.copy(shoulder).addScaledVector(dir,d).addScaledVector(bend,Math.sqrt(Math.max(0,A*A-d*d)));
    goal.copy(shoulder).addScaledVector(dir,reach);
    swing(upper,from.subVectors(knee,shoulder),to.subVectors(nextElbow,shoulder));
    elbow.getWorldPosition(knee);hand.getWorldPosition(wrist);
    swing(elbow,from.subVectors(wrist,knee),to.subVectors(goal,knee));
    setWorld(hand,handQ);
    // Blend near full extension where a tiny wrist move can swing the elbow.
    const join=weight;
    if(join<1){
      for(let j=0;j<3;j++){const [b,r]=save[j];b.quaternion.slerp(r,1-join);}
      hand.updateWorldMatrix(true,false);
    }
    out.copy(pad);hand.localToWorld(out);
    const guideGap=out.distanceTo(target);
    // A canceled reach must not move the lock after the hand has left it.
    // Read the undeformed guide so neither the hand nor the lock chases itself.
    const near=amount<.999 ? 1-ease(guideGap,.004,.020) : 1;
    touch=brush*(1-ease(t,1.35,1.77))*weight*near;
    measured={t:elapsed,weight,phase:t<.86?'reach':t<1.34?'brush':'release',
      gap:guideGap,point:out.toArray(),target:target.toArray()};
  }
  function sampleSurface(){
    if(!measured)return;
    // Refresh the skinned mesh bind transform before sampling the current pose.
    hair.updateMatrixWorld(true);
    hair.getVertexPosition(anchor,lock);hair.localToWorld(lock);
    measured.surfaceGap=out.distanceTo(lock);
    unmoved.copy(rest);head.localToWorld(unmoved);
    measured.lockTravel=lock.distanceTo(unmoved);
    measured.surface=lock.toArray();
  }
  return {restore,update,sampleSurface,get touch(){return touch;},get measured(){return measured;}};
}
