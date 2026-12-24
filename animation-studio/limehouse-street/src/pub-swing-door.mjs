import {BoxGeometry,CanvasTexture,CylinderGeometry,Group,Mesh,MeshPhysicalMaterial,MeshStandardMaterial,SRGBColorSpace,TorusGeometry} from 'three';
export const HINGE={x:4.19,z:-5.58,y:.073}, LEAF=.82;
const OPEN=1.57, THICK=.026, XMIN=3.33, XMAX=4.25;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const toward=(a,b,d)=>a+Math.sign(b-a)*Math.min(d,Math.abs(b-a));
const near=(x,z,d)=>x>XMIN&&x<XMAX&&Math.abs(z-HINGE.z)<d;
export function leafGap(x,z,angle){
  const dx=-Math.cos(angle),dz=Math.sin(angle);
  const u=clamp((x-HINGE.x)*dx+(z-HINGE.z)*dz,0,LEAF);
  return Math.hypot(x-HINGE.x-u*dx,z-HINGE.z-u*dz);
}

function grain(){
  const c=document.createElement('canvas');c.width=128;c.height=256;
  const g=c.getContext('2d'); g.fillStyle='#594232';g.fillRect(0,0,128,256);
  for(let i=0;i<220;i++){
    const x=(i*57)%129;g.strokeStyle=i%4?'#27191035':'#c392552c';g.beginPath();
    g.moveTo(x,0);g.bezierCurveTo(x-3,69,x+2,170,x+1,256);g.stroke();
  }
  g.fillStyle='#22180f28';g.fillRect(0,224,128,32);
  const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t;
}
function makeLeaf(scene){
  const root=new Group();root.name='Hound & Hen · double-acting draught door';root.position.set(HINGE.x,HINGE.y,HINGE.z);scene.add(root);
  const wood=new MeshStandardMaterial({map:grain(),roughness:.65,color:0x9a8b7b});
  const edge=new MeshStandardMaterial({color:0x39271f,roughness:.66});
  const brass=new MeshStandardMaterial({color:0x91663d,roughness:.46,metalness:.63});
  const glass=new MeshPhysicalMaterial({color:0x9caba4,transparent:true,opacity:.38,roughness:.47,metalness:.15,depthWrite:false});
  const box=(w,h,d,x,y,z,mat)=>{
    const mesh=new Mesh(new BoxGeometry(w,h,d),mat);
    mesh.position.set(x,y,z);root.add(mesh);return mesh;
  };
  const top=1.86,mid=-LEAF*.5;
  box(LEAF,.105,.055,mid,.13,0,edge);
  box(LEAF,.105,.055,mid,top-.052,0,wood);
  box(.095,1.66,.055,-.047,.973,0,wood);
  box(.095,1.66,.055,-LEAF+.047,.973,0,wood);
  box(LEAF-.18,.14,.052,mid,1.04,0,wood);
  for(let i=0;i<4;i++)box(.155,.80,.045,-.177-.155*i,.598,0,wood);
  box(LEAF-.194,.655,.022,mid,1.449,0,glass);
  box(.026,.694,.036,mid,1.447,0,edge);
  box(LEAF-.184,.029,.036,mid,1.45,0,edge);
  for(const z of [-.037,.037]){
    box(.092,.23,.015,-.658,1.095,z,brass);
    box(.05,.12,.028,-.658,1.095,z*1.52,brass);
  }
  return root;
}

const DOOR={id:'hound-door',kind:'inspect',status:'proposal',name:'Saloon swing door',
  x:3.77,z:-5.57,y:1.04,r:.59,desc:'Push the draught door gently; it swings either way.',text:'Leave the threshold clear and the spring closes the leaf.'};
const HOLD={id:'hound-door-stay',kind:'inspect',status:'proposal',name:'Door stay',
  x:4.16,z:-5.40,y:1.15,r:.42,desc:'Hook the stay if you want to keep the saloon door open.',text:'Unhook the stay and the spring will close the door again.'};

export function makePubDoor({scene,world,pois,notify,enabled}){
  if(!enabled)return {requestMove(){}, touch(){return false;}, palmTarget(){return null;}, update(){}, push(){},toggleHold(){},canMove:()=>true,debug:()=>null};
  const leaf=makeLeaf(scene), phys=makeDoorHinge();
  pois.push({...DOOR},{...HOLD});
  world.motionGates.push(phys.canMove);
  function push(p){
    if(!p||Math.hypot(p.x-3.77,p.z-HINGE.z)>1.37)return false;
    return phys.push(p);
  }
  function toggleHold(p){
    if(!p||Math.hypot(p.x-3.77,p.z-HINGE.z)>1.6)return false;
    const anchored=phys.toggleHold(p);
    notify(anchored?'The stay is hooked. The door will remain open.':'Stay released. Leave the doorway clear and the door will swing shut.');
    return true;
  }
  function update(dt,bodies){phys.update(dt,bodies);leaf.rotation.y=phys.debug().angle;}
  return {...phys,push,toggleHold,update};
}

export function makeDoorHinge(){
  let angle=0, sign=0, timer=0, held=false, heldByBody=false, requests=0, touches=0, source=null;
  function push(p){
    requests++;source=p.source??'player';
    // Someone from the opposite side uses an opening that is already available.
    if(!sign)sign=p.z>HINGE.z?-1:1;
    timer=1.48;
    return true;
  }
  function palmTarget(fromZ){
    const side=fromZ>HINGE.z?1:-1, c=Math.cos(angle), s=Math.sin(angle);
    const u=-.658,v=side*.073;
    return {x:HINGE.x+u*c+v*s,y:HINGE.y+1.095,z:HINGE.z-u*s+v*c,angle,side,hand:side>0?'L':'R'};
  }
  function touch(p){
    if(!p||p.error>.026)return false;
    touches++;return push({z:p.z,source:p.id});
  }
  function toggleHold(p){
    held=!held;
    if(held)push(p);else timer=.14;
    return held;
  }
  function requestMove(x,z,dx,dz){
    if(Math.abs(dz)<.08||!near(x,z,.83))return;
    if((HINGE.z-z)*dz<=0)return;
    const at=x+(HINGE.z-z)*dx/dz;
    if(at<=XMIN+.10||at>=XMAX-.04)return;
    push({x,z});
  }
  function canMove(x,z,nx,nz,r){
    if(Math.min(z,nz)>HINGE.z+LEAF+r || Math.max(z,nz)<HINGE.z-LEAF-r
      ||Math.min(x,nx)>HINGE.x+r+.1||Math.max(x,nx)<HINGE.x-LEAF-r-.1)return true;
    const min=r+THICK;
    const start=leafGap(x,z,angle);
    const step=Math.hypot(nx-x,nz-z);
    const samples=Math.max(1,Math.ceil(step/.04));
    for(let i=1;i<=samples;i++){
      const t=i/samples;
      const d=leafGap(x+(nx-x)*t,z+(nz-z)*t,angle);
      // Bodies already touching a leaf may move away; never push them through.
      if(d<min-1e-4&& d<start-1e-4)return false;
    }
    return true;
  }
  function update(dt,bodies){
    const occupied=bodies.some(p=>near(p.x,p.z,LEAF+(p.r??.27)+.065));
    if(angle!==0&&occupied)timer=Math.max(timer,.4);
    if(!held)timer=Math.max(0,timer-dt);
    const want=held||timer>0?sign*OPEN:0;
    const candidate=toward(angle,want,(want===0?1.75:source==='player'||Math.abs(angle)>.23?4.2:1.75)*dt);
    heldByBody=false;
    for(const p of bodies){
      const limit=(p.r??.27)+THICK;
      if(Math.hypot(p.x-HINGE.x,p.z-HINGE.z)>1.35)continue;
      const before=leafGap(p.x,p.z,angle),after=leafGap(p.x,p.z,candidate);
      if(after<limit&&after<before-.0001){heldByBody=true;break;}
    }
    if(!heldByBody)angle=candidate;
    if(angle===0&&want===0)sign=0;
  }
  return {push,touch,palmTarget,requestMove,toggleHold,canMove,update,debug:()=>({angle,held,heldByBody,requests,touches,source,closed:Math.abs(angle)<.005})};
}

export function makePubBell(scene,enabled){
  if(!enabled)return {press(){},update(){},debug:()=>null};
  const hub=new Group();hub.name='Hound & Hen · service bell pull';hub.position.set(5.14,1.22,-4.73);scene.add(hub);
  const brass=new MeshStandardMaterial({color:0x99713e,metalness:.66,roughness:.41});
  const plate=new Mesh(new CylinderGeometry(.05,.055,.022,20),brass);
  plate.rotation.x=Math.PI/2;hub.add(plate);
  const hinge=new Group();hinge.position.set(0,-.013,.018);hub.add(hinge);
  const ring=new Mesh(new TorusGeometry(.032,.009,9,24),brass);ring.position.y=-.037;hinge.add(ring);
  let t=10,pulls=0;
  return {press(){t=0;pulls++;},update(dt){t+=dt;hinge.rotation.x=-1.05*Math.sin(t*17)*Math.exp(-t*5);},debug:()=>({pulls,angle:hinge.rotation.x})};
}
