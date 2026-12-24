export function attachLizzieHair(T,root){
 let mesh;root.traverse(o=>{if(o.isSkinnedMesh&&o.material?.name==='WheatBlondeHair')mesh=o});
 if(!mesh||![16650,18960].includes(mesh.geometry.attributes.position.count))return null; // preserved legacy fallback
 const head=mesh.skeleton.bones[44],geo=mesh.geometry,orig=geo.attributes.position;
 if(head.name!=='Head'||orig.array.constructor!==Float32Array||geo.userData.lizzieSpring)throw Error('Lizzie needs a unique skinned geometry');
 const xyz=new Float32Array(3*orig.count),w=[],mm=1000;
 for(let i=0;i<orig.count;i++){
  let k=i*3;xyz[k]=orig.getX(i);xyz[k+1]=orig.getY(i);xyz[k+2]=orig.getZ(i);
  let Y=xyz[k+1]*mm;
  if(Y<1490){let t=Math.min(1,(1490-Y)/128);w.push(k,t*t*(3-2*t),xyz[k]*mm,xyz[k+2]*mm+2200)}
 }
 const data=xyz.slice(),pos=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.userData.lizzieSpring=true;
 const q=new T.Quaternion(),last=new T.Quaternion(),dq=new T.Quaternion(),p=new T.Vector3(),old=p.clone(),v=p.clone(),a=p.clone(),prev=p.clone(),rot=q.clone();
 let lag=0,dl=0,x=0,dx=0,z=0,dz=0,ready=false;
 const clamp=(x,m)=>Math.min(m,Math.max(-m,x));
 let brush=0, brushVelocity=0, touched=[];
 function setTouchAnchor(index){
  if(index<0||index>=orig.count)return;
  const j=index*3, X=xyz[j],Y=xyz[j+1],Z=xyz[j+2];
  touched=[];
  for(let k=0;k<xyz.length;k+=3){
   // Compact same-side patch; taper continuously to zero at the border.
   const d=Math.hypot((xyz[k]-X)/.038,(xyz[k+1]-Y)/.065,(xyz[k+2]-Z)/.047);
   if(d<1)touched.push([k,(1-d*d)**2]);
  }
 }
 function update(dt,contact=0){
  head.getWorldQuaternion(q);head.getWorldPosition(p);
  if(!ready||!(dt>0)||dt>.18||p.distanceToSquared(old)>.09){
   ready=true;last.copy(q);old.copy(p);prev.setScalar(0);lag=dl=x=dx=z=dz=brush=brushVelocity=0;
   data.set(xyz);pos.needsUpdate=true;return 0;
  }
  dq.copy(last).invert().premultiply(q);last.copy(q);
  let yaw=2*dq.y*Math.sign(dq.w)/dt;
  v.subVectors(p,old).multiplyScalar(1/dt);old.copy(p);
  a.subVectors(v,prev).multiplyScalar(1/dt);prev.copy(v);root.getWorldQuaternion(rot);a.applyQuaternion(rot.invert());
  const h=Math.min(.05,dt),steps=Math.ceil(h*100),d=h/steps;
  let target=-clamp(Math.sign(yaw)*Math.max(0,Math.abs(yaw)-.08)*.094,.075);
  let tx=-clamp(a.x*1.3,4),tz=-clamp(a.z*1.3,4);
  if(Math.abs(tx)<.65)tx=0;if(Math.abs(tz)<.65)tz=0;
  for(let i=0;i<steps;i++){
   dl+=((target-lag)*202-19*dl)*d;lag+=dl*d;
   dx+=((tx-x)*178-18*dx)*d;x+=dx*d;
   dz+=((tz-z)*178-18*dz)*d;z+=dz*d;
   brushVelocity+=((contact-brush)*310-31*brushVelocity)*d;brush+=brushVelocity*d;
  }
  let peak=0;
  for(let j=0;j<w.length;j+=4){
   const k=w[j],f=w[j+1],X=w[j+2],Z=w[j+3];
   let u=(lag*Z+x)*f,b=(-lag*X+z)*f;
   peak=Math.max(peak,u*u+b*b);
   data[k]=xyz[k]+u/mm;data[k+1]=xyz[k+1]+(u*u+b*b)/300/mm;data[k+2]=xyz[k+2]+b/mm
  }
  // Some of the touch mask is above the original spring cutoff.
  for(const [k,f] of touched){
   if(xyz[k+1]*mm>=1490){data[k]=xyz[k];data[k+1]=xyz[k+1];data[k+2]=xyz[k+2];}
   data[k]+=.0015*brush*f;data[k+1]+=.011*brush*f;data[k+2]-=.017*brush*f;
  }
  pos.needsUpdate=true;return Math.sqrt(peak)
 }
 return {update,setTouchAnchor,dispose(){geo.setAttribute('position',orig);delete geo.userData.lizzieSpring}}
}

