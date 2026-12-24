const proposals={
  lizzie:[[9.35,-3.76],[8.95,-3.76],[8.55,-3.76],[7.95,-3.76]],
  polly:[[-5.65,4.15],[-5.1,4.15],[-4.6,4.15],[-4.05,4.15]],
};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function makePatrol(actor,world,poi) {
  const pos=actor.holder.position;
  const name=actor.spec.id;
  // The original Lizzie mark overlaps the pub barrel collider. Move only the
  // review mark into the same pavement strip before selecting a walk route.
  if(name==='lizzie'&&world.penetration(pos.x,pos.z,.28)>.003){
    const safeZ=-3.76, y=world.heightAt(pos.x,safeZ);
    if(y!==null&&world.penetration(pos.x,safeZ,.28)<.003) {pos.z=safeZ;pos.y=y;}
  }
  if(poi){poi.x=pos.x;poi.z=pos.z;}
  const home=[pos.x,pos.z], homeY=pos.y;
  const pathClear=([x,z])=>{
    if(!world.segmentClear(home[0],home[1],x,z))return false;
    const steps=Math.ceil(Math.hypot(x-home[0],z-home[1])*10);
    for(let i=0;i<=steps;i++){
      const u=i/steps, rx=home[0]+(x-home[0])*u,rz=home[1]+(z-home[1])*u;
      const h=world.heightAt(rx,rz);
      if(h===null||Math.abs(h-homeY)>.09||world.penetration(rx,rz,.28)>.003)return false;
    }
    return true;
  };
  const away=proposals[name].find(pathClear);
  let stop=0, wait=name==='lizzie'?5.1:7.8, moving=false, testUntil=0, dist=0, blocked=0;
  let mode='waiting', velocity=0;
  const acceleration=2.65, arrival=.032;
  function tick(dt,body,paused,speed) {
    if(!away)return 0;
    testUntil=Math.max(0,testUntil-dt);
    const forced=testUntil>0;
    const rotate=(yaw,rate=4.2)=>{
      const gap=wrap(yaw-actor.holder.rotation.y);
      actor.holder.rotation.y+=Math.sign(gap)*Math.min(Math.abs(gap),dt*rate);
      return Math.abs(gap);
    };
    if(paused){velocity=0;moving=false;mode='paused';return 0;}
    const close=!forced&&Math.hypot(pos.x-body.x,pos.z-body.z)<1.02;
    if(close) {
      velocity=0;moving=false;mode='yielding';
      rotate(Math.atan2(body.x-pos.x,body.z-pos.z),3.7);return 0;
    }
    if(wait>0){
      velocity=0;moving=false;mode='waiting'; wait=Math.max(0,wait-dt);
      rotate(actor.baseYaw,3.7);return 0;
    }
    const [x,z]=stop===0?away:home;
    const dx=x-pos.x,dz=z-pos.z,length=Math.hypot(dx,dz);
    if(length<arrival+.00001){
      velocity=0;
      stop=1-stop;wait=name==='lizzie'?7.3:9.1;
      moving=false;mode='waiting';testUntil=0;
      return 0;
    }
    const yaw=Math.atan2(dx,dz);
    if(rotate(yaw)>(moving?.55:.33)){velocity=0;moving=false;mode='turning';return 0;}
    // Accelerate into the existing straight route and brake to the existing stop mark.
    const gap=Math.max(0,length-arrival);
    const targetSpeed=Math.min(speed,Math.sqrt(2*acceleration*gap));
    velocity=Math.min(targetSpeed,velocity+acceleration*dt);
    const stride=Math.min(gap,velocity*dt),rx=pos.x+dx*stride/length,rz=pos.z+dz*stride/length;
    const height=world.heightAt(rx,rz);
    if(height===null||Math.abs(height-homeY)>.10||!world.segmentClear(pos.x,pos.z,rx,rz)||world.penetration(rx,rz,.28)>.003){
      blocked++;velocity=0;moving=false;mode='blocked';stop=1-stop;wait=4.7;return 0;
    }
    pos.set(rx,height,rz);dist+=stride;moving=true;mode='walking';
    if(poi){poi.x=rx;poi.z=rz;}
    return stride/Math.max(dt,.00001);
  }
  return {
    tick,
    kick(){if(away){wait=0;testUntil=7;}},
    get mode(){return mode;},
    debug:()=>({home,away,dist,mode,blocked}),
  };
}
