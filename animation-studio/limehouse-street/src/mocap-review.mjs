import * as THREE from 'three';
import {makePatrol} from './mocap-patrol.mjs?v=planted-walk-r01';
import { WALK_SPEED, STRIDE } from './lizzie-weighted-walk.mjs?v=lizzie-hair-check-r08';
import { HAIR_CHECK_LENGTH } from './lizzie-hair-check.mjs?v=hound-hair-r01';
const url=new URL('../assets/motion/cmu-performers-r02.json',import.meta.url);
const normalizeName=(n)=>n.toLowerCase().replace(/[^a-z0-9]/g,'');
const gestures={lizzie:'welcome',polly:'bow'};
const locomotion={lizzie:['idleLizzie','walkLizzie'],polly:['idlePolly','walkPolly']};
const front={lizzie:[6.57,-1.45,Math.PI+.14,-.24],polly:[-2.83,1.58,.086,-.24]};

function buildClip(actor,key,cap) {
  const all=new Map();
  actor.model.traverse(o=>{if(o.isBone&&!all.has(normalizeName(o.name)))all.set(normalizeName(o.name),o);});
  const targets=Object.keys(cap.tracks).map(name=>[all.get(normalizeName(name)),cap.tracks[name]]).filter(([b])=>b);
  if(targets.length!==Object.keys(cap.tracks).length)throw Error('Missing capture rig bones for '+actor.spec.id);
  const targetEntries=new Map();
  const axis=new THREE.Vector3(0,1,0);
  const left=all.get('upperarml').getWorldPosition(new THREE.Vector3());
  const right=all.get('upperarmr').getWorldPosition(new THREE.Vector3());
  const width=left.sub(right);
  const targetYaw=new THREE.Quaternion().setFromAxisAngle(axis,Math.atan2(-width.z,width.x));
  const invTargetYaw=targetYaw.clone().invert();
  for(const [bone,values] of targets)targetEntries.set(bone,{
    bone, values, world:bone.getWorldQuaternion(new THREE.Quaternion()), localInv:bone.quaternion.clone().invert(),
    parentWorld:bone.parent.getWorldQuaternion(new THREE.Quaternion()), current:new THREE.Quaternion(), data:[],
  });
  const entries=[...targetEntries.values()];
  for(const entry of entries){
    for(let b=entry.bone.parent;b&&b.isBone;b=b.parent)
      if(targetEntries.has(b)){entry.parent=targetEntries.get(b);break;}
  }
  const times=[];
  const tmp=new THREE.Quaternion(), padre=new THREE.Quaternion();
  for(let i=0;i<cap.frames;i++){
    times.push(i/cap.fps);
    for(const entry of entries) entry.current.copy(targetYaw).multiply(tmp.fromArray(entry.values,i*4).normalize()).multiply(invTargetYaw);
    for(const entry of entries){
      padre.copy(entry.parentWorld);
      if(entry.parent)padre.premultiply(entry.parent.current);
      tmp.copy(entry.localInv).multiply(padre.invert()).multiply(entry.current).multiply(entry.world).normalize();
      const p=entry.data;
      if(p.length && tmp.x*p.at(-4)+tmp.y*p.at(-3)+tmp.z*p.at(-2)+tmp.w*p.at(-1)<0)
        tmp.set(-tmp.x,-tmp.y,-tmp.z,-tmp.w);
      p.push(tmp.x,tmp.y,tmp.z,tmp.w);
    }
  }
  return new THREE.AnimationClip('CMU '+cap.source+' '+key,times.at(-1),entries.map(e=>
    new THREE.QuaternionKeyframeTrack(e.bone.name+'.quaternion',times,e.data)
  ),THREE.AdditiveAnimationBlendMode);
}

export async function makeMocapReview(characters,player,world,pois,{controls=true}={}) {
  const response=await fetch(url);
  if(!response.ok)throw Error('Motion data unavailable');
  const bank=await response.json();
  await characters.ready;
  const states=new Map();
  for(const actor of characters.actors.filter(a=>gestures[a.spec.id]&&a.mixer)){
    const id=actor.spec.id;
    actor.holder.updateWorldMatrix(true,true);
    const actions=Object.fromEntries([gestures[id],'aside'].map(key=>{
      const clip=buildClip(actor,key,bank[key]);
      return [key,actor.mixer.clipAction(clip)];
    }));
    const [idleKey,walkKey]=locomotion[id];
    const loop=(key)=>actor.mixer.clipAction(buildClip(actor,key,bank[key])).setEffectiveWeight(0).setLoop(THREE.LoopRepeat,Infinity).play();
    const idle=loop(idleKey), walk=id==='lizzie'?null:loop(walkKey);
    idle.time=id==='lizzie'?1.1:3.3;
    const patrol=makePatrol(actor,world,pois.find(p=>p.id===id));
    states.set(id,{actor,actions,idle,walk,patrol,speed:id==='lizzie'?WALK_SPEED:bank[walkKey].speed,
      blendIdle:0,blendWalk:0,time:0,due:id==='lizzie'?5:8,lastSeen:-60,greeted:false,hairDue:15,hairCount:0,hair:null,hairSettlesUntil:0});
    actor.mixer.addEventListener('finished',({action})=>{
      const s=states.get(id);
      if(s.active===action)queueMicrotask(()=>{
        if(s.active!==action||!action.paused)return;
        action.stop(); s.active=null;
      });
    });
  }
  const bar=document.createElement('nav');
  bar.className='wharf-views mocap-views';
  bar.setAttribute('aria-label','Motion-capture review');
  const stop=(s)=>{s.active?.stop();s.active=null;};
  let focus=null;
  document.querySelector('#view')?.addEventListener('pointerdown',()=>{focus=null;},{passive:true});
  document.querySelector('#thumbstick')?.addEventListener('pointerdown',()=>{focus=null;},{passive:true});
  window.addEventListener('keydown',e=>{if(/^(Key[WASD]|Arrow)/.test(e.code))focus=null;});
  function play(id,key=gestures[id]){
    const s=states.get(id),action=s?.actions[key];
    if(!action||s.actor.takeAction||s.hair||s.actor.houndBusy)return false;
    stop(s);
    s.active=action.reset().setLoop(THREE.LoopOnce,1).setEffectiveWeight(1).play();
    s.active.clampWhenFinished=true;
    s.due=s.time+19;
    s.greeted=true;
    return true;
  }
  function playHair(s,manual=false){
    if(!s?.actor.hairCheckRig||s.actor.houndBusy||s.actor.takeAction||s.hair||(!manual&&(s.active||s.blendWalk>.13)))return false;
    if(manual)stop(s);
    s.hair={time:0,weight:1,interruptTime:null};
    s.hairCount++;
    s.hairDue=s.time+32+(s.hairCount*7)%13;
    s.due=Math.max(s.due,s.time+5);
    return true;
  }
  for(const [id,key] of Object.entries(gestures)){
    const b=document.createElement('button');b.type='button';
    b.textContent=id==='lizzie'?'Lizzie · Wave':'Polly · Bow';
    b.dataset.mocapActor=id;
    b.disabled=!states.has(id);
    b.addEventListener('click',()=>{
      const s=states.get(id);
      if(s.hair||s.actor.houndBusy)return;
      focus=null;
      const [x,z,yaw,pitch]=front[id];
      const pos=s.actor.holder.position, home=s.patrol.debug().home;
      player.mode='first'; player.teleport(x+pos.x-home[0],z+pos.z-home[1],yaw);
      player.pitch=pitch;
      s.actor.holder.rotation.y=s.actor.baseYaw;
      play(id,key);
    });
    bar.append(b);
  }
  for(const id of Object.keys(gestures)){
    const b=document.createElement('button');b.type='button';
    b.textContent=id==='lizzie'?'Lizzie · Walk':'Polly · Walk';
    b.dataset.mocapWalk=id; b.disabled=!states.has(id);
    b.addEventListener('click',()=>{
      const s=states.get(id);
      if(s.actor.takeAction||s.hair||s.actor.houndBusy)return;
      stop(s); s.greeted=true; s.due=s.time+18;
      const pos=s.actor.holder.position;
      const lizzie=id==='lizzie';
      const path=s.patrol.debug(), next=path.away&&Math.abs(pos.x-path.away[0])<.2?path.home:path.away;
      const aim=next?(pos.x+next[0])*.5:pos.x, z=pos.z+(lizzie?2.70:-2.70);
      player.mode='first'; player.teleport(aim,z,lizzie?Math.PI:0);
      player.pitch=-.22;
      s.patrol.kick(); focus={id,remaining:8};
    });
    bar.append(b);
  }
  const hairButton=document.createElement('button');hairButton.type='button';
  hairButton.textContent='Lizzie · Hair';hairButton.dataset.mocapHair='lizzie';
  hairButton.disabled=!states.get('lizzie')?.actor.hairCheckRig;
  hairButton.addEventListener('click',()=>{
    const s=states.get('lizzie');
    if(!playHair(s,true))return;
    focus=null;
    const pos=s.actor.holder.position;
    s.actor.holder.rotation.y=s.actor.baseYaw;
    const x=pos.x+.84,z=pos.z+1.36;
    player.mode='first';player.teleport(x,z,Math.atan2(pos.x-x,pos.z-z));
    player.pitch=-.085;
  });
  bar.append(hairButton);
  if(controls)document.querySelector('#top-toolbar')?.append(bar);
  return {
    play,
    update(dt,modal) {
      if(focus){
        const s=states.get(focus.id), a=s.actor.holder.position,p=player.body;
        const to=Math.atan2(a.x-p.x,a.z-p.z),diff=to-player.yaw;
        const delta=Math.atan2(Math.sin(diff),Math.cos(diff));
        player.yaw+=delta*(1-Math.exp(-dt*11));
        focus.remaining-=dt;
        if(focus.remaining<=0||modal)focus=null;
      }
      for(const [id,s] of states){
        s.time+=dt;
        if(s.actor.houndBusy){
          if(focus?.id===id)focus=null;
          s.hair=null;s.actor.hairCheck=null;
          if(s.active)stop(s);
          s.blendWalk=0;s.blendIdle=0;
          s.walk?.setEffectiveWeight(0);s.idle.setEffectiveWeight(0);
          continue;
        }
        const taking=!!s.actor.takeAction;
        if(taking&&s.active)stop(s);
        const p=player.body, a=s.actor.holder.position;
        const d=Math.hypot(p.x-a.x,p.z-a.z);
        if(id==='lizzie'){
          if(!s.hair&&!taking&&!modal&&d>1.3&&d<6.0&&s.time>=s.hairDue&&s.patrol.mode==='waiting')
            playHair(s);
          if(s.hair){
            const h=s.hair;
            h.time+=dt;
            if((taking||modal)&&h.interruptTime===null)h.interruptTime=h.time;
            if(h.interruptTime!==null){
              const k=Math.min(1,(h.time-h.interruptTime)/.60);
              h.weight=1-k*k*(3-2*k);
            }
            if(h.time>=HAIR_CHECK_LENGTH||h.weight<=.001){s.hair=null;s.hairSettlesUntil=s.time+.60;}
          }
          s.actor.hairCheck=s.hair;
        }
        const step=s.patrol.tick(dt,p,taking||!!s.active||!!s.hair||(modal&&d<5)||d>19,s.speed);
        const weightWalk=step>0?Math.min(1,step/s.speed):0;
        const weightIdle=!taking&&!s.active&&!weightWalk&&d<18 ? 1:0;
        const lerp=1-Math.exp(-dt*12);
        s.blendWalk+=(weightWalk-s.blendWalk)*lerp;
        s.blendIdle+=(weightIdle-s.blendIdle)*lerp;
        if(taking){s.blendWalk=0;s.blendIdle=0;}
        if(s.walk){
          s.walk.setEffectiveWeight(s.blendWalk);
          s.walk.paused=weightWalk===0&&s.blendWalk<.025;
        }else{
          s.actor.stageWalk={distance:s.patrol.debug().dist,weight:s.blendWalk,moving:step>0&&!taking&&!s.active};
        }
        s.idle.setEffectiveWeight(s.blendIdle);
        if(d>8){if(s.time-s.lastSeen>7)s.greeted=false;continue;}
        if(d>4.5||modal||taking||step>0||s.hair||s.time<s.hairSettlesUntil)continue;
        if(!s.greeted&&s.time>2&&!s.active){
          play(id);
        }else if(!s.active&&s.greeted&&s.time>s.due&&s.patrol.mode==='waiting'){
          play(id,'aside');
          s.due=s.time+(id==='lizzie'?18:23);
        }
        s.lastSeen=s.time;
      }
    },
    seek(id,t) {
      if(!new URLSearchParams(location.search).has('debug'))return false;
      const s=states.get(id);
      if(!s?.active)return false;
      s.active.time=Math.max(0,Math.min(t,s.active.getClip().duration-.01));
      s.actor.mixer.update(0);
      return true;
    },
    debug(id) {
      const s=states.get(id);
      return s?{active:s.active?.getClip().name??null,time:s.active?.time??0,
        hair:id==='lizzie'?{count:s.hairCount,due:s.hairDue,active:!!s.hair,contact:s.actor.hairCheckRig?.measured??null}:null,
        idle:{clip:s.idle.getClip().name,time:s.idle.time,weight:s.blendIdle},
        walk:s.walk?{clip:s.walk.getClip().name,time:s.walk.time,weight:s.blendWalk,tracks:s.walk.getClip().tracks.length}:
          {clip:'Lizzie vaudeville stride',time:(s.patrol.debug().dist%STRIDE)/s.speed,weight:s.blendWalk,feet:s.actor.weightedWalk?.measured??null,reaction:s.actor.weightedWalk?.reaction??null},
        route:s.patrol.debug(),
        takes:Object.fromEntries(Object.entries(s.actions).map(([k,a])=>[k,{name:a.getClip().name,duration:a.getClip().duration,tracks:a.getClip().tracks.length}]))}:null;
    },
  };
}

