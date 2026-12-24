import {attachThuanDrinkMouth} from './talk-sue-mouth.mjs?v=live-head-r05';
import {attachLizzieLids} from './lizzie-eyelid.mjs?v=live-head-r05';
import {ACESFilmicToneMapping,Color,DirectionalLight,HemisphereLight,
        OrthographicCamera,Quaternion,Scene,SRGBColorSpace,Vector3,WebGLRenderTarget} from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {makeTalkVisemes} from './talk-visemes.mjs?v=live-head-r05';

const setups={
  lizzie:{size:.206,y:.019,x:.15,key:1.55,fill:.75,ambient:1.48},
  polly:{size:.235,y:.051,x:-.13,key:1.24,fill:.95,ambient:1.84},
  thuan:{size:.193,y:.025,x:.10,key:1.42,fill:.74,ambient:1.45},
};
export function createLiveTalkHead(renderer,actors,{lowfx=false}={}){
  const canvas=document.querySelector('#talk-live-head');
  const frame=document.querySelector('#talk-frame');
  const context=canvas?.getContext('2d',{alpha:false});
  if(!frame||!context)return {say(){},close(){},tick(){},debug:()=>null};
  const W=156,H=176;
  const prepared=new WeakSet();
  canvas.width=W;canvas.height=H;
  let backing=null,bytes=null,pixels=null,subject=null,stage=null,cam=null,speech=null,head=null,headNeutral=null,liveActor=null,mirror=null;
  let draws=0,triangles=0, active=null,pending=false,serial=0,painted=0,last=null,error=null,acc=0,age=0,sceneReady=false;
  const minInterval=lowfx?1/18:1/24;
  const axis=new Vector3(0,1,0),rotate=new Quaternion(),materials=new Set();
  const disposeMaterials=()=>{materials.forEach(m=>m.dispose());materials.clear();};
  function hide(){frame.hidden=true;frame.setAttribute('aria-hidden','true');}
  function close(){
    serial++;active=null;last=null;acc=0;age=0;painted=0;sceneReady=false;hide();
    mirror?.restore();mirror=liveActor=null;
    disposeMaterials();subject=stage=cam=speech=head=headNeutral=null;
  }
  function mount(actor,id){
    close();
    const settings=setups[id];if(!settings||!actor?.model)return false;
    if(!prepared.has(actor)){
      if(id==='thuan')attachThuanDrinkMouth(actor);
      if(id==='lizzie')attachLizzieLids(actor);
      prepared.add(actor);
    }
    subject=clone(actor.model);
    stage=new Scene();
    stage.background=new Color('#181a17');stage.add(subject);
    subject.traverse(o=>{
      if(!head&&o.isBone&&/^(mixamorig[:_ ]*)?head$/i.test(o.name))head=o;
      if(!o.isMesh)return;
      const name=[o.name,o.parent?.name,...(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.name)].join(' ');
      if(/boot|shoe|sandal|skirt|shorts|trouser|stocking|glove|legging/i.test(name)){o.visible=false;return;}
      // Do not touch the live world's materials or upload a second copy of shared maps.
      const copy=m=>{
       const c=m.clone();materials.add(c);
       if(c.emissiveIntensity>0)c.emissiveIntensity*=.32;
       return c;
      };
      o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
    });
    if(!head){close();return false;}
    speech=makeTalkVisemes(subject,id);
    if(!speech.roles.includes('open')){close();return false;}
    headNeutral=head.quaternion.clone();liveActor=actor;mirror=makeTalkVisemes(actor.model,id);
    stage.updateMatrixWorld(true);
    const look=head.getWorldPosition(new Vector3());look.y+=settings.y;
    const v=settings.size;
    cam=new OrthographicCamera(-v*W/H,v*W/H,v,-v,.01,5);
    cam.position.set(look.x+settings.x,look.y+.014,look.z+1.50);cam.lookAt(look);
    const ambient=new HemisphereLight('#fff0dc','#6b6a61',settings.ambient);
    const key=new DirectionalLight('#fff1dd',settings.key);key.position.set(-1.5,2.1,3);
    const fill=new DirectionalLight('#d2dded',settings.fill);fill.position.set(1.05,1.52,2.35);
    const rim=new DirectionalLight('#e8b778',1.22);rim.position.set(1.15,2,-1.2);
    stage.add(ambient,key,fill,rim);active=id;
    if(!backing){
      backing=new WebGLRenderTarget(W,H,{depthBuffer:true});
      backing.texture.colorSpace=SRGBColorSpace;bytes=new Uint8Array(W*H*4);
      pixels=context.createImageData(W,H);
    }
    sceneReady=true;return true;
  }
  function say(id,text){
    if(id!==active||!speech){
      const actor=actors.find(a=>a.spec.id===id);
      if(!mount(actor,id))return;
    }
    speech.say(text);age=0;acc=minInterval;
  }
  function tick(dt){
    if(!sceneReady||!speech)return;
    const d=Math.min(.09,Math.max(0,dt));
    age+=d;acc+=d;last=speech.update(d);
    if(pending||acc<minInterval)return;
    acc%=minInterval;
    head.quaternion.copy(headNeutral).multiply(rotate.setFromAxisAngle(axis,Math.sin(age*1.6)*speech.tilt));
    const prior=renderer.getRenderTarget(),beforeTone=renderer.toneMapping,beforeExposure=renderer.toneMappingExposure;
    const ticket=serial;pending=true;
    try{
      renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
      renderer.setRenderTarget(backing);renderer.clear();
      const prevCalls=renderer.info.render.calls,prevTris=renderer.info.render.triangles;
      renderer.render(stage,cam);
      draws=renderer.info.render.calls-prevCalls;triangles=renderer.info.render.triangles-prevTris;
      const read=typeof renderer.readRenderTargetPixelsAsync==='function'
        ? renderer.readRenderTargetPixelsAsync(backing,0,0,W,H,bytes)
        : Promise.resolve(renderer.readRenderTargetPixels(backing,0,0,W,H,bytes));
      renderer.getContext().flush();
      read.then(()=>{
        if(ticket!==serial||!active)return;
        for(let y=0;y<H;y++)pixels.data.set(bytes.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
        context.putImageData(pixels,0,0);
        painted++;frame.hidden=false;
      }).catch(e=>{if(ticket===serial){error=String(e);hide();}}).finally(()=>{pending=false;});
    }catch(e){pending=false;error=String(e);hide();}
    finally{
      renderer.setRenderTarget(prior);
      renderer.toneMapping=beforeTone;renderer.toneMappingExposure=beforeExposure;
    }
  }
  function applyInWorld(){
    if(!last||!liveActor||!mirror||liveActor.houndBusy||liveActor.braidOwner||liveActor.takeAction)return;
    mirror.apply(last);
  }
  return {say,close,tick,applyInWorld,debug:()=>({active,painted,roles:speech?.roles??[],state:last,error,W,H,draws,triangles})};
}
