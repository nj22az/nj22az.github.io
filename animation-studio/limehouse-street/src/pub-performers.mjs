import { BoxGeometry, CanvasTexture, Group, Mesh, MeshStandardMaterial, SRGBColorSpace } from 'three';
import {clearPubSegment,findPubRoute} from './pub-route.mjs?v=hound-swing-r02';

export const meets=[
  {id:'lizzie',mark:[3.58,-7.94],speed:.72,beat:'Lizzie: Two after the comic. Save me a line by the stairs.'},
  {id:'polly',mark:[4.07,-7.20],speed:.66,beat:'Polly: I saved you the good line. I’m taking the good light.'},
];
export const pubPOI={
  id:'hound-bill',kind:'inspect',status:'proposal',name:'Tonight’s bill',x:3.85,z:-7.42,y:1.40,r:1.05,
  desc:'A creased bill pinned up beside the hearth. The comic turn is first, then Lizzie and Polly.',
  text:'The Hound & Hen · Tonight’s bill. The performers meet here to check their places before the concert-room call.',
};
const invitation={id:'hound-call',kind:'inspect',status:'proposal',name:'Concert room call',x:5.12,z:-4.76,y:1.55,r:1.05,desc:'The Hound & Hen keeps tonight’s bill by the hearth. Call Lizzie and Polly over, then follow them in.',text:'A call for the performers, not a shortcut into the pub.'};
const bearing=(a,b)=>Math.atan2(b[0]-a.x,b[1]-a.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(a,b,d)=>a+Math.sign(b-a)*Math.min(Math.abs(b-a),d);
const range=(p,q)=>Math.hypot(p.x-q[0],p.z-q[1]);
const here=p=>[p.x,p.z];

// Lead every performer through the centre of the swing leaf, not up to its hinge.
function doorRoute(world, start, end){
  const outside=[3.78,-4.34],inside=[3.75,-6.71];
  const crossing=(start[1]>-5.58)!==(end[1]>-5.58);
  if(!crossing)return findPubRoute(world,start,end);
  const a=start[1]>-5.58?outside:inside, b=a===outside?inside:outside;
  const first=findPubRoute(world,start,a),last=findPubRoute(world,b,end);
  if(!first||!last||!clearPubSegment(world,a,b,.24))return null;
  return [...first,b,...last.slice(1)];
}

function addBill(scene){
  const c=document.createElement('canvas');c.width=256;c.height=384;
  const g=c.getContext('2d');g.fillStyle='#cfb58b';g.fillRect(0,0,256,384);
  for(let i=0;i<1200;i++){
    const x=(i*97)%257,y=(i*211)%389;
    g.fillStyle=i%3?'#5e3b1a17':'#f0dfc445';g.fillRect(x,y,1+i%7,1+i%3);
  }
  g.strokeStyle='#66462b';g.lineWidth=2;g.strokeRect(12,13,232,356);
  const line=(s,y,n)=>{g.fillStyle='#321e17';g.textAlign='center';g.font=`bold ${n}px Georgia,serif`;g.fillText(s,128,y);};
  line('THE HOUND & HEN',64,21);line('TONIGHT’S BILL',107,23);
  line('THE COMIC TURN',177,17);line('LIZZIE & POLLY',222,22);
  line('AT THE CONCERT ROOM',287,15);line('Ask at the bar',331,16);
  const map=new CanvasTexture(c);map.colorSpace=SRGBColorSpace;map.anisotropy=4;
  const wood=new MeshStandardMaterial({color:0x493421,roughness:.8});
  const print=new MeshStandardMaterial({map,roughness:.94,emissive:0x1f1205,emissiveIntensity:.31});
  const group=new Group();group.name='hound-concert-bill';group.position.set(4.31,1.52,-7.58);group.rotation.y=-Math.PI/2;
  const board=new Mesh(new BoxGeometry(.31,.43,.018),wood);
  const sheet=new Mesh(new BoxGeometry(.28,.402,.004),print);sheet.position.z=.011;
  group.add(board,sheet);scene.add(group);
  const outside=group.clone();outside.name='hound-concert-call';outside.position.set(5.14,1.58,-4.726);outside.rotation.y=0;outside.scale.setScalar(.68);scene.add(outside);
}

export function makeHoundMeet({scene, world, characters, pois, notify, door, enabled}){
  if(!enabled)return {start:()=>false,update(){},debug:()=>null};
  pois.push({...pubPOI},{...invitation});addBill(scene);
  let mode='waiting',cast=[],elapsed=0,spoken=0,lastHint=-10,quiet=0;
  const fail=reason=>{notify(reason);return false;};
  function start(){
    if(!['waiting','finished'].includes(mode))return fail('They are already checking the bill.');
    const next=meets.map(spec=>{
      const actor=characters.actors.find(x=>x.spec.id===spec.id);
      if(!actor?.weightedWalk||!actor.pubHandRig?.ready||actor.takeAction)return null;
      const p=actor.holder.position,home=here(p);
      const path=doorRoute(world,home,spec.mark);
      if(!path)return null;
      return {actor,spec,home,yaw:actor.holder.rotation.y,path,index:1,velocity:0,distance:0,weight:0,done:false,blocked:0,worstPen:0,hand:null,contacts:[]};
    });
    if(next.some(a=>!a))return fail('The performers cannot reach the hearth from their current marks. Clear the doorway and try again.');
    cast=next;mode='approach';elapsed=0;spoken=0;
    for(const i of cast)i.actor.houndBusy=true;
    notify('Lizzie and Polly are coming to check the bill. Leave the doorway clear, then follow them in.');
    return true;
  }
  function actDoor(s,dt,p,goal){
    if(!door)return false;
    const a=s.actor;
    const crossing=(p.z>-5.58)!==(goal[1]>-5.58);
    const gap=Math.abs(p.z+5.58),state=door.debug();
    if(!state)return false;
    if(!s.hand&&crossing&&gap<.47&&gap>.20&&Math.abs(state.angle)<.20){
      s.hand={originZ:p.z,time:0,phase:'reach'};
    }
    const job=s.hand;
    if(!job)return false;
    job.time+=dt;
    const plate=door.palmTarget(job.originZ);
    if(job.phase==='reach'){
      // Get both boots settled before committing the shoulder and wrist.
      s.velocity=0;
      const weight=Math.min(1,job.time/.39);
      a.pubHand={...plate,weight:weight*weight*(3-2*weight)};
      const measured=a.pubHandRig.measure;
      if(job.time>=.38&&measured?.error<=.026){
        if(door.touch({z:job.originZ,error:measured.error,id:s.spec.id})){
          s.contacts.push({doorEntry:job.originZ>-5.58,hand:measured.hand,error:measured.error,
            doorAngle:state.angle,point:measured.point,target:measured.target,time:elapsed});
          job.phase='press';job.time=0;job.last=plate;
        }
      }else if(job.time>2.8&&Math.abs(state.angle)>.48){
        // A player or the other performer has opened it first; yield and pass.
        job.phase='recover';job.last=plate;job.time=0;
      }
      return true;
    }
    if(job.phase==='press'){
      s.velocity=0;
      const m=a.pubHandRig.measure;
      if(job.time>.12 || Math.abs(state.angle)>.26 || (job.time>.065&&m?.error>.045)){
        job.phase='recover';job.time=0;
      }else{
        job.last=plate;a.pubHand={...plate,weight:1};
      }
      return true;
    }
    const t=Math.min(1,job.time/.28);
    a.pubHand={...job.last,weight:1-t*t*(3-2*t)};
    if(t>=1){s.hand=null;a.pubHand=null;}
    return false;
  }
  function advance(s,dt,player){
    const a=s.actor,p=a.holder.position;
    if(s.done)return;
    const goal=s.path[s.index];
    const d=range(p,goal);
    if(d<.00001){
      s.index++;s.velocity=0;
      if(s.index>=s.path.length)s.done=true;
      return;
    }
    if(actDoor(s,dt,p,goal))return;
    const turn=wrap(bearing(p,goal)-a.holder.rotation.y);
    a.holder.rotation.y+=Math.sign(turn)*Math.min(Math.abs(turn),dt*4.4);
    if(Math.abs(turn)>.29){s.velocity=0;return;}
    const v=Math.min(s.spec.speed,Math.sqrt(Math.max(0,2*1.65*d)));
    s.velocity=approach(s.velocity,v,2.4*dt);
    const step=Math.min(d,s.velocity*dt);
    const x=p.x+(goal[0]-p.x)*step/d,z=p.z+(goal[1]-p.z)*step/d;
    const near=(q,r)=>q&&Math.hypot(q.x-x,q.z-z)<r&&Math.hypot(q.x-x,q.z-z)+.004<Math.hypot(q.x-p.x,q.z-p.z);
    const other=cast.find(o=>o!==s)?.actor.holder.position;
    if(near(player,.48)||near(other,.55)){
      s.velocity=0;s.blocked+=dt;
      if(near(player,.48)&&elapsed-lastHint>5){lastHint=elapsed;notify('Give the performers a little room to pass.');}
      return;
    }
    const h=world.heightAt(x,z),pen=world.penetration(x,z,.235);
    if(h===null||pen>.001||!clearPubSegment(world,[p.x,p.z],[x,z])||(door&&!door.canMove(p.x,p.z,x,z,.235))){
      s.velocity=0;s.blocked+=dt;return;
    }
    s.worstPen=Math.max(s.worstPen,pen);
    p.set(x,h,z);s.distance+=step;
  }
  function setPose(s,dt,look=null,speaking=0){
    const a=s.actor;
    s.weight+=(Math.min(1,s.velocity/s.spec.speed)-s.weight)*(1-Math.exp(-11*dt));
    // Keep the walk and the conversation on the same actor instance.
    a.stageWalk={distance:s.distance,weight:s.weight,moving:s.velocity>.02,social:false};
    a.houndLook=look?{x:look[0],z:look[1],strength:1-s.weight,speaking}:null;
    const point=pois.find(q=>q.id===s.spec.id);
    if(point){point.x=a.holder.position.x;point.z=a.holder.position.z;}
  }
  function update(dt,player,paused){
    if(mode==='waiting'||mode==='finished'||paused)return;
    elapsed+=dt;
    if(mode==='approach'){
      for(const s of cast){advance(s,dt,player?.body);setPose(s,dt,s.done?[4.31,-7.58]:null);}
      if(cast.every(s=>s.done)){
        mode='reading';elapsed=0;spoken=0;quiet=0;
        notify('Lizzie and Polly stop to read tonight’s bill.');
      }
    }else if(mode==='reading'){
      if(!spoken&&(!player?.body||player.body.z>=-6.28||player.body.x<3.25||player.body.x>4.18)&&quiet<24){
        quiet+=dt;elapsed=0;
      }
      if(elapsed>1.3&&spoken===0){notify(meets[0].beat);spoken=1;}
      if(elapsed>4.65&&spoken===1){notify(meets[1].beat);spoken=2;}
      for(let i=0;i<cast.length;i++){
        const s=cast[i],other=cast[1-i].actor.holder.position;
        const look=elapsed<1.15?[4.31,-7.58]:here(other);
        const face=wrap(bearing(s.actor.holder.position,look)-s.actor.holder.rotation.y);
        s.actor.holder.rotation.y+=Math.sign(face)*Math.min(Math.abs(face),dt*1.0);
        const talk=i===0&&elapsed>=1.3&&elapsed<3.65||i===1&&elapsed>=4.65&&elapsed<7.1;
        s.velocity=0;setPose(s,dt,look,talk?elapsed:0);
      }
      if(elapsed>9){
        for(const s of cast){
          s.path=doorRoute(world,here(s.actor.holder.position),s.home);
          if(!s.path){notify('The way out is blocked. They will wait by the hearth.');mode='holding';return;}
          s.index=1;s.done=false;s.velocity=0;s.blocked=0;
        }
        mode='return';elapsed=0;lastHint=-10;
      }
    }else if(mode==='return'){
      // Polly is closer to the door; let her clear the shared aisle first.
      const lead=cast[1], follow=cast[0];
      advance(lead,dt,player?.body);
      if(lead.actor.holder.position.z>-5.25||lead.done)advance(follow,dt,player?.body);
      for(const s of cast)setPose(s,dt);
      if(cast.every(s=>s.done)){
        for(const s of cast){
          s.actor.houndBusy=false;s.actor.houndLook=null;s.actor.stageWalk=null;s.actor.pubHand=null;
        }
        mode='finished';
        notify('The bill is settled. Lizzie and Polly head back outside.');
      }
    }
  }
  return {start,update,debug:()=>({mode,elapsed,spoken,
    cast:cast.map(s=>({id:s.spec.id,path:s.path,index:s.index,distance:s.distance,blocked:s.blocked,
      done:s.done,pen:s.worstPen,contacts:s.contacts,hand:s.hand?.phase??null,palm:s.actor.pubHandRig?.measure??null,x:s.actor.holder.position.x,y:s.actor.holder.position.y,z:s.actor.holder.position.z}))})};
}
