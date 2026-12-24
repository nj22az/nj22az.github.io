import * as T from 'three';
import { OPTIONS, SITE } from './bonded-c2-data.mjs?v=c4';
import { warehouse } from './bonded-c2-mesh.mjs?v=c4';
import { groundMaterials, finishPavement } from './bonded-c2-materials.mjs?v=c4';
export const bondedCamera={x:30.78,y:1.74,z:9.20,tx:36,ty:5.37,tz:17.56,fov:73,
  yaw:Math.atan2(36-30.78,17.56-9.20),pitch:Math.atan2(5.37-1.74,Math.hypot(36-30.78,17.56-9.20))};
export function setBondedCamera(player) {
  const {x,z,yaw,pitch}=bondedCamera;
  player.mode='first';player.teleport(x,z,yaw);player.pitch=pitch;
}
export function lockBondedCamera(player,camera,enabled) {
  if(!enabled)return;
  const {x,y,z,tx,ty,tz,fov,yaw,pitch}=bondedCamera;
  const clean=player.mode==='first'&&Math.hypot(player.body.x-x,player.body.z-z)<.001
      &&Math.abs(player.yaw-yaw)<.001&&Math.abs(player.pitch-pitch)<.001;
  if(clean){
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
    camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);
  }else if(camera.fov===fov){camera.fov=68;camera.updateProjectionMatrix();}
}
function hideOldSide(m){
 if(!m || m.userData.bondedNightClip)return;
 m.userData.bondedNightClip=true;
 const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(s,r)=>{
  prior.call(m,s,r);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vC2Clip;')
   .replace('#include <project_vertex>','#include <project_vertex>\nvC2Clip=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC2Clip;')
   .replace('#include <color_fragment>',`#include <color_fragment>
      if(vC2Clip.z>11.1701 && vC2Clip.z<23.6699 && vC2Clip.y>.041 &&
         ((vC2Clip.x>35.943 && vC2Clip.x<36.099)||
          (vC2Clip.x>=36.099 && vC2Clip.x<41.36 && vC2Clip.y>13.12))) discard;`);
 };
 m.customProgramCacheKey=()=>key+'-c2-clip';
 m.needsUpdate=true;
}
export function buildBondedNight(scene,mats,lowfx,{upper=false}={}){
 for(const [k,m] of Object.entries(mats))
   if(/^(brick|lead|stone)/.test(k))hideOldSide(m);
 finishPavement(mats.setts);
 const art=warehouse(OPTIONS.C2,groundMaterials(),{upper});
 art.root.name='Bonded Stores C2 · warehouse';
 art.root.userData={doorReveal:art.doorReveal,windowReveal:art.windowReveal,bracketBite:art.bracketBite,datum:SITE,upperTextured:upper};
 scene.add(art.root);art.root.updateMatrixWorld(true);
 // Warm, downward light kept separate from the pooled omnidirectional lamps.
 // Cutouts are real; a smaller fill aimed into the rebate is held below eye line.
 const spot=new T.SpotLight(0xffb476,82,7.0,.63,.88,2);
 spot.position.copy(art.root.localToWorld(new T.Vector3(...art.lamp)));
 spot.target.position.copy(art.root.localToWorld(new T.Vector3(...art.lampTarget)));
 spot.castShadow=!lowfx;
 spot.shadow.mapSize.set(512,512);spot.shadow.bias=-.0002;spot.shadow.normalBias=.021;
 const fill=new T.SpotLight(0xffc299,39,4.0,.61,.97,2);
 fill.position.set(34.15,1.96,SITE.z-.36);fill.target.position.set(36.53,1.08,SITE.z);
 scene.add(spot,spot.target,fill,fill.target);
 return {update:t=>{spot.intensity=82*(1+.024*Math.sin(t*7.9)+.012*Math.sin(t*21.2));},
   metrics:art.root.userData};
}
