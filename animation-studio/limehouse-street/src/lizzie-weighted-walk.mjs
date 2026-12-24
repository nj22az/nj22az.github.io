import { Vector3, Quaternion, Euler, MathUtils } from 'three';

export const WALK_SPEED = .72;
export const STRIDE = .76;
export const SUPPORT = .59;
const TAU=Math.PI*2;
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const fract=n=>n-Math.floor(n);
const square=n=>n*n;
const smooth=n=>n*n*n*(10+n*(-15+6*n));
const ramp=(n,a,b)=>smooth(MathUtils.clamp((n-a)/(b-a),0,1));

export function footPlan(distance, side) {
  const phase=fract(distance/STRIDE+(side<0?.5:0));
  const swing=Math.max(0,(phase-SUPPORT)/(1-SUPPORT));
  const heel=-.185, toe=.245;
  const pitch=phase<SUPPORT
    ? heel*(1-ramp(phase,0,.135))+toe*ramp(phase,.39,SUPPORT)
    : toe*(1-ramp(swing,0,.45))+heel*ramp(swing,.52,1);
  const pivot=phase<SUPPORT?(phase<.26?0:1):1-ramp(swing,.16,.85);
  return {phase,swing,pivot,planted:phase<SUPPORT,
    z:STRIDE*(SUPPORT*.5-phase+smooth(swing)),
    height:.082*Math.pow(Math.sin(Math.PI*swing),1.6),pitch,
    lateral:-side*.017*square(Math.sin(Math.PI*swing)),
  };
}

function solePivots(holder, model, l) {
  const stamp=l.side>0?'r07highbootl':'r07highbootr';
  const p=new Vector3(), points=[];
  model.traverse(o=>{
    if(!o.isMesh)return;
    let branch=o;
    while(branch&&branch!==model&&!norm(branch.name).startsWith(stamp))branch=branch.parent;
    if(!branch||branch===model)return;
    const attr=o.geometry.getAttribute('position');
    for(let i=0;i<attr.count;i++){
      o.getVertexPosition(i,p);
      p.applyMatrix4(o.matrixWorld);
      points.push(holder.worldToLocal(p).clone());
    }
  });
  const min=points.reduce((y,v)=>Math.min(y,v.y),Infinity);
  const sole=points.filter(v=>v.y<min+.022).sort((a,b)=>a.z-b.z);
  const behind=sole[0], ahead=sole.at(-1);
  if(!behind||!ahead||ahead.z-behind.z<.11){
    return {heel:new Vector3(0,-l.base.y,-.045), toe:new Vector3(0,-l.base.y,.132), calibrated:false};
  }
  return {
    heel:new Vector3(0,min-l.base.y,behind.z-l.base.z),
    toe:new Vector3(0,min-l.base.y,ahead.z-l.base.z),calibrated:true
  };
}

export function makeLizzieWalk(actor) {
  const {holder,model}=actor, bones=new Map();
  model.traverse(b=>{if(b.isBone)bones.set(norm(b.name),b);});
  const get=n=>bones.get(norm(n));
  const hips=get('pelvis');
  const legs=[1,-1].map(side=>{
    const s=side>0?'L':'R';
    return {side,hip:get('thigh'+s),knee:get('shin'+s),foot:get('foot'+s),toe:get('toe'+s)};
  });
  if(!hips||legs.some(l=>!l.hip||!l.knee||!l.foot||!l.toe))return null;
  holder.updateWorldMatrix(true,true);
  const inverseHolder=holder.getWorldQuaternion(new Quaternion()).invert();
  for(const l of legs){
    l.base=holder.worldToLocal(l.foot.getWorldPosition(new Vector3()));
    l.orientation=l.foot.getWorldQuaternion(new Quaternion()).premultiply(inverseHolder);
    Object.assign(l,solePivots(holder,model,l));
  }
  const center=(legs[0].base.z+legs[1].base.z)*.5;
  const stage=actor.spec.id==='lizzie';
  const centerX=(legs[0].base.x+legs[1].base.x)*.5;
  const touches=['pelvis','spine','ribcage','chest','neck','head',
    'clavicleL','clavicleR','upperarmL','upperarmR','forearmL','forearmR','handL','handR',
    'thighL','thighR','shinL','shinR','footL','footR','eyeL','eyeR'].map(get).filter(Boolean);
  const saved=touches.map(b=>[b,new Quaternion()]);
  const hipsPosition=new Vector3();
  const holderQ=new Quaternion(), parentQ=new Quaternion(), originalQ=new Quaternion();
  const desiredQ=new Quaternion(), deltaQ=new Quaternion(), euler=new Euler(0,0,0,'YXZ');
  const x=new Vector3(1,0,0), look=new Vector3(), base=new Vector3();
  const h=new Vector3(), k=new Vector3(), f=new Vector3(), target=new Vector3(), axis=new Vector3(),
    bend=new Vector3(), targetK=new Vector3(), from=new Vector3(), to=new Vector3();
  const pelvis=get('pelvis');
  const arms=[1,-1].map(side=>{const key=side>0?'L':'R';return {side,arm:get('upperarm'+key),elbow:get('forearm'+key),hand:get('hand'+key)};});
  const smiles=[];
  model.traverse(o=>{
    const index=o.morphTargetDictionary?.Stage_SoftSmile;
    if(o.visible&&Number.isInteger(index)&&o.morphTargetInfluences)
      smiles.push({mesh:o,index,saved:0});
  });
  const pivot=new Vector3(), rotatedPivot=new Vector3();
  const pitchQ=new Quaternion(), inverse=new Quaternion();
  let dirty=false, glance=0, smile=0, notice=null, reaction=null, measured=null;
  function restore(){
    if(!dirty)return;
    for(const [b,q] of saved)b.quaternion.copy(q);
    hips.position.copy(hipsPosition);
    for(const s of smiles)s.mesh.morphTargetInfluences[s.index]=s.saved;
    dirty=false;
  }
  function worldRotation(b,q){
    b.parent.getWorldQuaternion(parentQ);
    b.quaternion.copy(parentQ.invert().multiply(q)).normalize();
    b.updateWorldMatrix(false,false);
  }
  function turn(bone,pitch,yaw,roll){
    if(!bone)return;
    deltaQ.setFromEuler(euler.set(pitch,yaw,roll));
    bone.getWorldQuaternion(originalQ);
    desiredQ.copy(holderQ).multiply(deltaQ).multiply(inverse.copy(holderQ).invert()).multiply(originalQ);
    worldRotation(bone,desiredQ);
  }
  function aim(bone,oldDirection,newDirection){
    if(oldDirection.lengthSq()<1e-8||newDirection.lengthSq()<1e-8)return;
    deltaQ.setFromUnitVectors(oldDirection.normalize(),newDirection.normalize());
    bone.getWorldQuaternion(originalQ);
    desiredQ.copy(deltaQ).multiply(originalQ);
    worldRotation(bone,desiredQ);
  }
  function solve(l,p,w){
    l.hip.getWorldPosition(h);l.knee.getWorldPosition(k);l.foot.getWorldPosition(f);
    const upper=h.distanceTo(k),lower=k.distanceTo(f);
    pitchQ.setFromAxisAngle(x,p.pitch);
    pivot.copy(l.heel).lerp(l.toe,p.pivot);
    rotatedPivot.copy(pivot).applyQuaternion(pitchQ);
    // Rotate around the contact patch, not around the ankle. Heel and toe
    // are separate fixed patches while their respective roll is active.
    const width=stage?.63:1;
    target.set(centerX+(l.base.x-centerX)*width+p.lateral*(stage?.77:1),l.base.y+p.height,center+p.z);
    target.add(pivot).sub(rotatedPivot);
    holder.localToWorld(target);
    target.lerp(f,1-w);
    l.foot.getWorldQuaternion(originalQ);
    const ankleGoal=holderQ.clone()
      .multiply(pitchQ).multiply(l.orientation);
    ankleGoal.slerp(originalQ,1-w);
    axis.subVectors(target,h);
    const rawReach=axis.length();
    const len=MathUtils.clamp(rawReach,Math.abs(upper-lower)+.006,upper+lower-.006);
    axis.normalize();
    target.copy(h).addScaledVector(axis,len);
    // Keep knee flexion forward in stage coordinates with a small outward bias.
    bend.set(l.side*.075,0,1).applyQuaternion(holderQ);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    const along=(upper*upper-lower*lower+len*len)/(2*len);
    const offset=Math.sqrt(Math.max(0,upper*upper-along*along));
    targetK.copy(h).addScaledVector(axis,along).addScaledVector(bend,offset);
    aim(l.hip,from.subVectors(k,h),to.subVectors(targetK,h));
    l.knee.getWorldPosition(k);l.foot.getWorldPosition(f);
    aim(l.knee,from.subVectors(f,k),to.subVectors(target,k));
    worldRotation(l.foot,ankleGoal);
    return {...p,calibrated:l.calibrated,reachError:Math.abs(len-rawReach)};
  }
  function update(distance,w,dt,player,moving){
    if(w<.001){measured=null;reaction=null;glance=0;smile=0;return;}
    holder.updateWorldMatrix(true,true);
    holder.getWorldQuaternion(holderQ);
    for(const [b,q] of saved)q.copy(b.quaternion);
    hipsPosition.copy(hips.position);dirty=true;
    const phase=fract(distance/STRIDE), beat=TAU*phase;
    // Transfer the torso above the stance leg before the other boot is picked up.
    const transfer=Math.cos(beat-1.32), twist=Math.sin(beat-.35);
    hips.getWorldPosition(base);
    // At landing she compresses; above each single support leg she rises.
    const lift=stage?(-.015-.011*Math.cos(2*beat-.66)):(-.013-.014*Math.cos(2*beat-.53));
    const pass=stage?Math.cos(beat-1.42):transfer;
    const hipTwist=stage?Math.sin(beat-.54):twist;
    // The full pelvis shifts over the loaded leg. Rotation follows that
    // transfer, instead of swinging the shoulders and calling it a strut.
    look.set((stage?.066:.043)*pass*w,lift*w,(stage?.013:.006)*w).applyQuaternion(holderQ);
    hips.position.copy(hips.parent.worldToLocal(base.add(look)));
    turn(pelvis,(stage?-.010:0)*w,(stage?.113:.048)*hipTwist*w,-(stage?.082:.037)*pass*w);
    turn(get('spine'),-(stage?.023:.018)*w,-(stage?.066:.036)*hipTwist*w,(stage?.046:.022)*pass*w);
    turn(get('chest'),-(stage?.024:.014)*w,-(stage?.074:.048)*twist*w,(stage?.026:.011)*pass*w);
    const pump=Math.cos(beat-.13);
    if(stage){
      // Lower the actual shoulder girdle, not the character's head or ribcage.
      const settle=Math.cos(beat-.68);
      turn(get('clavicleL'),.020*w,-.017*w,(-.155+.012*settle)*w);
      turn(get('clavicleR'),.017*w,.016*w,(.147+.011*settle)*w);
    }
    for(const {side,arm,elbow,hand} of arms){
      if(!arm||!elbow||!hand)continue;
      arm.getWorldPosition(h);elbow.getWorldPosition(k);
      from.subVectors(k,h);
      const swing=-side*(stage?Math.cos(beat-.34):pump);
      // Do not inherit the idle's two slightly forward elbows as a walk pose.
      to.set(side*(stage?.107:.16),-1,(stage?.131:.19)*swing-(stage?.075:.04)).applyQuaternion(holderQ).normalize();
      to.lerp(axis.copy(from).normalize(),1-w).normalize();
      aim(arm,from,to);
      elbow.getWorldPosition(k);hand.getWorldPosition(f);
      from.subVectors(f,k);
      to.set(side*(stage?.066:.10),-1,(stage?.185:.25)*swing+(stage?(side>0?.25:.21):.20)).applyQuaternion(holderQ).normalize();
      to.lerp(axis.copy(from).normalize(),1-w).normalize();
      aim(elbow,from,to);
      turn(hand,(stage?.045:.04)*swing*w,side*.018*w,stage?.022*side*w:0);
    }
    if(moving&&player){
      look.set(player.x-holder.position.x,0,player.z-holder.position.z);
      const d=look.length();
      look.applyQuaternion(inverse.copy(holderQ).invert());
      // Once per pass: see the player, finish another step, then acknowledge.
      if(notice&&distance>notice.at+2.35&&d>4.5)notice=null;
      if(!notice&&w>.8&&d>1.45&&d<4&&look.z>-.25&&Math.abs(look.x)>1){
        notice={at:distance, side:Math.sign(look.x)};
      }
    }
    const age=notice?distance-notice.at:0;
    const eye=notice&&moving ? notice.side*.074*ramp(age,.34,.49)*(1-ramp(age,.91,1.14)):0;
    const goal=notice&&moving ? notice.side*.255*ramp(age,.42,.64)*(1-ramp(age,.97,1.28)):0;
    const smileGoal=notice&&moving ? .42*ramp(age,.56,.81)*(1-ramp(age,1.10,1.48)):0;
    glance+=(goal-glance)*(1-Math.exp(-dt*12));
    smile+=(smileGoal-smile)*(1-Math.exp(-dt*10));
    turn(get('neck'),.005*Math.sin(2*beat)*w,(.030*twist+glance*.47)*w,(stage?.007*pass:.010*transfer)*w);
    turn(get('head'),-.002*w,glance*.53*w,0);
    for(const side of ['L','R'])turn(get('eye'+side),0,eye*w,0);
    for(const s of smiles){
      s.saved=s.mesh.morphTargetInfluences[s.index];
      s.mesh.morphTargetInfluences[s.index]=MathUtils.clamp(s.saved+smile*w,0,.72);
    }
    reaction={noticedAt:notice?.at??null,age,eye,glance,smile,smileTargets:smiles.length};
    measured=legs.map(l=>solve(l,footPlan(distance,l.side),w));
  }
  return {restore,update,get measured(){return measured;},get reaction(){return reaction;}};
}

export function addPhoneFaceFill(root,id) {
  if(id!=='lizzie'&&id!=='thuan')return;
  const seen=new Set();
  root.traverse(node=>{
    if(!node.isMesh)return;
    for(const mat of (Array.isArray(node.material)?node.material:[node.material])){
      if(!mat?.isMeshStandardMaterial||seen.has(mat))continue;
      seen.add(mat);
      const n=mat.name.toLowerCase();
      const face=/reference albedo|skin\s*\|\s*neck|eyelid/.test(n);
      const hair=/hairribbons|hair\s*\|\s*ebony|plaited tresses/.test(n);
      if(!face&&!(id==='thuan'&&hair))continue;
      mat.emissive.copy(mat.color);
      if(id==='lizzie')mat.emissive.multiply({r:1,g:.77,b:.59});
      mat.emissiveMap=mat.map;
      mat.emissiveIntensity=id==='lizzie'?.036:(face?.082:.057);
      mat.needsUpdate=true;
    }
  });
}
