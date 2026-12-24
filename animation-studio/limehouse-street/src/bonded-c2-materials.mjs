import * as T from 'three';
const texRoot=new URL('../assets/bonded/',import.meta.url);
const loader=new T.TextureLoader();
function scan(name,srgb=false){
 const t=loader.load(new URL(name,texRoot).href);t.wrapS=t.wrapT=T.RepeatWrapping;
 t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=4;return t;
}
const clay=(color,roughness=.91)=>new T.MeshStandardMaterial({color,roughness});
function granite(color){
 const c=document.createElement('canvas');c.width=c.height=256;
 const g=c.getContext('2d'),im=g.createImageData(256,256);
 let s=1979; const rnd=()=>((s=(1664525*s+1013904223)>>>0)/4294967296);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const k=(y*256+x)*4,{sin,cos}=Math;
   const v=154+(rnd()-.5)*68+(rnd()<.06?32:0)+10*sin(x*.047+y*.11)+6*cos(y*.24-x*.31);
   im.data[k]=im.data[k+1]=im.data[k+2]=v;im.data[k+3]=255;
 }
 g.putImageData(im,0,0);
 const map=new T.CanvasTexture(c);map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
 const m=new T.MeshStandardMaterial({color,map,roughness:.86});
 const height=map.clone();height.colorSpace=T.NoColorSpace;height.needsUpdate=true;
 m.bumpMap=height;m.bumpScale=.011;m.userData.uvMeters=.52;return m;
}
function sign(){
 const c=document.createElement('canvas');c.width=1024;c.height=160;
 const g=c.getContext('2d');g.fillStyle='#353222';g.fillRect(0,0,1024,160);
 let s=1246; const rnd=()=>((s=(1664525*s+1013904223)>>>0)/4294967296);
 for(let i=0;i<5800;i++){
   g.fillStyle=rnd()>.49?'rgba(130,113,80,.11)':'rgba(24,22,17,.15)';
   g.fillRect(rnd()*1024,rnd()*160,rnd()*28+.3,rnd()*1.7+.3);
 }
 g.strokeStyle='#82765e';g.lineWidth=2;g.strokeRect(12,13,1000,134);
 g.fillStyle='#d5c7a2';g.textAlign='center';g.textBaseline='middle';
 g.font='bold 80px Georgia, serif';g.fillText('B O N D E D   S T O R E S',512,84,940);
 for(let j=0;j<3200;j++){
   g.fillStyle=rnd()<.6?'rgba(48,43,33,.36)':'rgba(68,58,43,.22)';
   g.fillRect(rnd()*1024,rnd()*160,.9+rnd()*3,.8+rnd()*3.1);
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 const m=new T.MeshStandardMaterial({map:t,color:0xbdb6a0,roughness:.84});
 m.userData.preserveUV=true;return m;
}
const grain=`
  float bHash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  float bNoise(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
    return mix(mix(bHash(i),bHash(i+vec2(1,0)),f.x),mix(bHash(i+vec2(0,1)),bHash(i+1.),f.x),f.y);}
`;
function hook(mat,key,uniforms,color,rough=''){
 const previous=mat.onBeforeCompile;const prior=mat.customProgramCacheKey();
 mat.onBeforeCompile=(s,r)=>{
   previous.call(mat,s,r);Object.assign(s.uniforms,uniforms);
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vC2;')
     .replace('#include <project_vertex>','#include <project_vertex>\nvC2=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vC2;\n'+grain+
      (uniforms.c2Stone?'uniform sampler2D c2Stone;\nuniform sampler2D c2Packed;\n':''))
     .replace('#include <color_fragment>','#include <color_fragment>\n'+color)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough);
 };
 mat.customProgramCacheKey=()=>prior+'-c2-'+key;mat.needsUpdate=true;
}
export function groundMaterials(){
 const brick=clay(0x9d8458), brickArch=clay(0x8e704d,.88);
 hook(brick,'stock',{},`
  vec2 c2B=vec2(vC2.z+.63*(vC2.x-36.),vC2.y-.04);
  vec2 c2Cell=c2B/vec2(.225,.075);
  c2Cell.x+=.5*mod(floor(c2Cell.y),2.);
  vec2 c2Edge=min(fract(c2Cell),1.-fract(c2Cell))*vec2(.225,.075);
  float c2Joint=smoothstep(.0025,.0055,min(c2Edge.x,c2Edge.y));
  float c2Soot=bNoise(c2B*vec2(1.7,2.4))*.27;
  float c2Damp=(1.-smoothstep(.15,1.10,vC2.y))*.27;
  // Upstairs the same damp grain continues, with extra soot at the hoist
  // and rain streaks beneath the highest eaves. Do not recolour the ground floor.
  float c2High=smoothstep(3.55,4.0,vC2.y);
  float c2Streak=bNoise(vec2(c2B.x*14.5,c2B.y*.31));
  float c2Hoist=(1.-smoothstep(.26,1.35,abs(vC2.z-17.42)))*smoothstep(8.7,13.3,vC2.y);
  float c2Eave=smoothstep(11.45,13.17,vC2.y);
  float c2Upper=c2High*(.10*c2Streak+.16*c2Hoist+.20*c2Eave*c2Streak);
  float c2Val=(.76+.35*bHash(floor(c2Cell))+.13*bNoise(c2B*39.))*(1.-c2Soot-c2Damp-c2Upper);
  diffuseColor.rgb=mix(vec3(.105,.088,.063)*(1.-c2Damp),diffuseColor.rgb*c2Val,c2Joint);
 `);
 hook(brickArch,'arch',{},`
  float c2Pitting=bNoise(vec2(vC2.z+.7*vC2.x,vC2.y)*69.);
  diffuseColor.rgb*=.71+.34*c2Pitting+.17*bNoise(vC2.zy*8.3);
 `);
 const wood=clay(0x776451,.92), packed=scan('wood-arm.webp');
 Object.assign(wood,{map:scan('wood-Diffuse.webp',true),normalMap:scan('wood-nor_gl.webp'),
   normalScale:new T.Vector2(.47,.47),aoMap:packed,roughnessMap:packed,roughness:1});
 // The source scan's grain is horizontal; identical rotation on all maps.
 for(const t of [wood.map,wood.normalMap,packed]){t.rotation=Math.PI/2;t.center.set(.5,.5);}
 wood.userData.uvMeters=1.45;
 hook(wood,'door',{},`
  float c2Wear=bNoise(vC2.zy*vec2(33.,3.));
  diffuseColor.rgb*=.84+.23*c2Wear-.18*(1.-smoothstep(.2,.72,vC2.y));
 `);
 const iron=new T.MeshStandardMaterial({color:0x302722,roughness:.62,metalness:.64});
 hook(iron,'iron',{},`
  float c2Rust=smoothstep(.54,.84,bNoise(vC2.zy*21.))*bNoise(vC2.xz*20.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.046,.023),c2Rust*.46);
 `);
 const slate=clay(0x454954,.83);
 hook(slate,'roof',{},'diffuseColor.rgb*=.79+.31*bNoise(vC2.xz*4.3);');
 return {brick,brickArch,wood,iron,slate,stone:granite(0x968e7d),base:granite(0x594e43),
    guard:granite(0x928779),glass:clay(0x343737,.5),sign:sign(),dark:clay(0x20201f)};
}
export function finishPavement(setts){
 hook(setts,'pave',{c2Stone:{value:scan('setts-Diffuse.webp',true)},c2Packed:{value:scan('setts-arm.webp')}},
 `
  float c2Zone=smoothstep(32.0,33.05,vC2.x)*smoothstep(15.42,16.22,vC2.z)
    *(1.-smoothstep(18.64,19.42,vC2.z))*(1.-smoothstep(.05,.075,vC2.y));
  vec2 c2Uv=vec2(vC2.z,vC2.x)/1.84;
  vec3 c2Sett=texture2D(c2Stone,c2Uv).rgb;
  float c2Wet=smoothstep(.42,.69,bNoise(vC2.xz*2.15));
  diffuseColor.rgb=mix(diffuseColor.rgb,c2Sett*(.89-.24*c2Wet),c2Zone*.91);
 `,
 `
  float c2Base=texture2D(c2Packed,c2Uv).g;
  roughnessFactor=mix(roughnessFactor,mix(c2Base*.88,.16,c2Wet*.75),c2Zone);
 `);
}
