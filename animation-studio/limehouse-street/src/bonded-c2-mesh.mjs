import * as T from 'three';
import { SITE } from './bonded-c2-data.mjs?v=c3';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function warehouse(o, finish, {upper=false}={}){
 const root=new T.Group(); root.position.set(SITE.x,SITE.y,SITE.z); root.rotation.y=-Math.PI/2;
 const gray=n=>new T.MeshStandardMaterial({color:new T.Color().setRGB(n,n,n,T.SRGBColorSpace),roughness:.93});
 const wall=gray(.63), pier=gray(.69), arch=gray(.71), stone=gray(.76), base=gray(.42),
       wood=gray(.35), iron=gray(.24), glass=gray(.27), rope=gray(.48), dark=gray(.17);
 const pending=new Map();
 const neutralY=3.55, F=finish??{};
 const baseWall=F.brick??wall, basePier=F.brick??pier, cap=F.stone??stone;
 const skirt=F.base??base, guard=F.guard??stone, signMat=F.sign??wood;
 const upperWall=upper?baseWall:wall, upperPier=upper?basePier:pier, upperCap=upper?cap:stone;
 const surface=(ground,grey,i)=>i===0||upper?(ground??grey):grey;
 const revised=o.revised===true;
 const doorReveal=revised?.52:.30;
 const windowReveal=revised?.315:.095;
 const push=(g,m)=>{
    if(!pending.has(m))pending.set(m,[]);
    const ob=g.index?g.toNonIndexed():g;
    if(g.index)g.dispose();
    if(m.userData.uvMeters){
      const p=ob.attributes.position,uv=ob.attributes.uv,n=ob.attributes.normal,d=m.userData.uvMeters;
      for(let i=0;i<p.count;i++){
        const horiz=Math.abs(n.getY(i))>.60,side=Math.abs(n.getX(i))>.65;
        uv.setXY(i,(side?p.getZ(i):p.getX(i))/d,(horiz?p.getZ(i):p.getY(i))/d);
      }
    }
    pending.get(m).push(ob);
 };
 const box=(m,x,y,z,w,h,d)=>push(new T.BoxGeometry(w,h,d).translate(x,y,z),m);
 const solid=(m,points,front,depth,holes=[])=>{
   const shape=new T.Shape(points.map(p=>new T.Vector2(...p)));
   shape.holes=holes.map(h=>new T.Path(h.map(p=>new T.Vector2(...p))));
   push(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}).translate(0,0,front-depth),m);
 };
 const rod=(m,a,b,r=.025,n=8)=>{
   const p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p);
   push(new T.CylinderGeometry(r,r,v.length(),n).applyQuaternion(new T.Quaternion()
      .setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())).translate(...p.lerp(q,.5)),m);
 };
 const a2=(x,y,w,rise)=>{
   const half=w*.5, R=(half*half+rise*rise)/(2*rise), cy=y+rise-R, span=Math.asin(half/R);
   return {get:(t,ext=0)=>[x+Math.sin(-span+t*2*span)*(R+ext),cy+Math.cos(-span+t*2*span)*(R+ext)]};
 };
 const head=(p,steps=24)=>Array.from({length:steps+1},(_,i)=>p.get(i/steps));
 const openings=[];
 for(let i=0;i<o.floors.length;i++){
   const y=o.floors[i];
   openings.push({x:0,y,w:o.width-(i?.23:0),spring:y+(i?1.87:2.21),rise:i?.23:.32,loading:true,i});
   for(const x of o.windows){
     const y1=y+(i?.59:1.02);
     openings.push({x,y:y1,w:o.window,spring:y1+(i?.79:.74),rise:.17,loading:false,i});
   }
 }
 const floorY=0, left=-SITE.half, right=SITE.half, face=-.135, backing=-.54, shutter=face-doorReveal;
 const contours=openings.map(p=>{
   p.arc=a2(p.x,p.spring,p.w,p.rise);
   p.profile=[[p.x-p.w/2,p.y],[p.x+p.w/2,p.y],...head(p.arc).reverse()];
   return p.profile;
 });
 if(finish&&upper)solid(baseWall,[[left,0],[right,0],[right,o.top],[left,o.top]],face,.64,contours);
 else if(finish){
   solid(baseWall,[[left,0],[right,0],[right,neutralY],[left,neutralY]],face,.64,
     contours.filter((_,i)=>openings[i].i===0));
   solid(wall,[[left,neutralY],[right,neutralY],[right,o.top],[left,o.top]],face,.64,
     contours.filter((_,i)=>openings[i].i!==0));
 }else solid(wall,[[left,floorY],[right,floorY],[right,o.top],[left,o.top]],face,revised?.64:.44,contours);
 // Short return section, with the original warehouse bulk retained behind the study.
 for(const x of [left+.065,right-.065]) box(upperWall,x,o.top/2,-.91,.13,o.top,1.03);
 if(!finish)box(wall,0,(o.top-.15)/2,revised?-3.31:-2.98,12.5,o.top-.15,4.85);
 // Roof masses are behind the parapet and below the existing 15 m envelope.
 const roof=upper?(F.slate??gray(.47)):gray(.47), eave=o.top-.17;
 const peak=eave+(o.crown==='gable'?1.06:o.crown==='cornice'?.71:.64);
 if(o.crown==='gable'){
   solid(roof,[[-2.13,eave],[2.13,eave],[0,peak]],-.38,4.9);
   box(roof,-4.18,eave-.02,-2.94,4.07,.10,4.8);
   box(roof,4.18,eave-.02,-2.94,4.07,.10,4.8);
 }else {
   const r=new T.Shape([new T.Vector2(.29,eave),new T.Vector2(5.34,eave),new T.Vector2(4.4,peak),new T.Vector2(1.34,peak)]);
   push(new T.ExtrudeGeometry(r,{depth:12.06,bevelEnabled:false}).rotateY(Math.PI/2).translate(-6.03,0,0),roof);
 }
 for(const x of o.piers){
   const w=Math.abs(x)>5?.46:(o.crown==='gable'?.56:.41);
   const pTop=o.top-.38;
   if(finish&&upper){
     box(basePier,x,(pTop+.82)/2,-.085,w,pTop-.82,.164);
     box(cap,x,.78,-.056,w+.08,.08,.114);
   }else if(finish){
     box(basePier,x,(neutralY+.82)/2,-.085,w,neutralY-.82,.164);
     box(pier,x,(pTop+neutralY)/2,-.085,w,pTop-neutralY,.164);
     box(cap,x,.78,-.056,w+.08,.08,.114);
   }else{
     box(pier,x,(pTop+.55)/2,-.085,w,pTop-.55,.17);
     box(stone,x,.59,-.068,w+.13,.23,.135);
   }
 }
 const halfPl=o.width*.5;
 for(const side of [-1,1]){
   const end=SITE.half-.015;
   // The coping sits on the plinth with a butt joint, no overlaid surfaces.
   // Terminate beside the wheel-guard pocket rather than running behind its face.
   const start=finish?halfPl+.235:halfPl,w=end-start,x=side*(end+start)/2;
   const bodyTop=o.plinth-.052;
   box(skirt,x,bodyTop/2,-.109,w,bodyTop,.178);
   box(cap,x,bodyTop+.052,-.086,w,.104,.158);
 }
 // Each opening is genuinely carved out of the wall, not a flat dark decal.
 for(const p of openings) {
   const n=p.loading?13:9, ring=p.loading?.175:.122;
   const aMat=surface(F.brickArch,arch,p.i),wMat=surface(F.wood,wood,p.i),iMat=surface(F.iron,iron,p.i),pMat=surface(F.stone,stone,p.i);
   for(let j=0;j<n;j++){
     const a=j/n+.0017,b=(j+1)/n-.0017;
     solid(aMat,[p.arc.get(a),p.arc.get(b),p.arc.get(b,ring),p.arc.get(a,ring)],-.079,.081);
   }
   solid(surface(F.dark,dark,p.i),p.profile,revised?-.754:backing,.018);
   if(p.loading){
     const open=p.i===1;
     const count=p.i===0?12:10;
     for(let j=0;j<count;j++){
       if(open && j>=count/2)continue;
       const s=j/count, t=(j+1)/count, x0=p.x-p.w/2+p.w*s+.008, x1=p.x-p.w/2+p.w*t-.008;
       const arcY=x=>{const h=p.w/2,R=(h*h+p.rise*p.rise)/(2*p.rise);return p.spring+p.rise-R+Math.sqrt(R*R-(x-p.x)**2);};
       solid(wMat,[[x0,p.y+.029],[x1,p.y+.029],[x1,arcY(x1)-.027],[x0,arcY(x0)-.027]],shutter,.049);
     }
     if(open){
       // A leaf parked inside the rebate hints at working cargo access without changing collision.
       box(wMat,p.w*.5-.043,p.y+.91,revised?-.516:-.44,.084,1.78,.42);
       for(const y of [p.y+.39,p.y+1.50])box(iMat,p.w*.5-.081,y,revised?-.516:-.44,.019,.058,.34);
     }
     for(const side of (open?[-1]:[-1,1]))for(const y of [p.y+.43,p.y+1.55]){
       const x=side*p.w*.25;
       box(iMat,x,y,shutter+.013,p.w*.405,.075,.026);
       for(const k of [-.29,0,.29])push(new T.SphereGeometry(.023,8,5).translate(x+k*p.w*.45,y,shutter+.028),iMat);
     }
     if(!open)box(iMat,0,p.y+1.11,shutter+.028,.24,.14,.045);
     if(p.i>0)box(upperCap,0,p.y-.047,-.14,p.w+.18,.145,.29);
   } else {
     solid(surface(F.glass,glass,p.i),p.profile,revised?-.646:-.47,.026);
     const bars=face-windowReveal;
     for(const d of [-.32,-.16,0,.16,.32])
       rod(iMat,[p.x+d*p.w,p.y+.035,bars],[p.x+d*p.w,p.spring+.08,bars],.021,6);
     for(const y of [p.y+.25,p.spring-.14])box(iMat,p.x,y,bars+.002,p.w,.034,.045);
     box(pMat,p.x,p.y-.059,revised?-.235:-.106,p.w+.29,.173,revised?.50:.27);
     box(pMat,p.x,p.y-.129,-.115,p.w+.15,.041,.225);
   }
 }
 const g=o.width/2+.065;
 for(const x of [-g,g]){
   // Chamfered granite wheel guards entirely within the existing wall line.
   if(revised) {
      // Splayed stone face, set into the jamb, not parked in the walkway.
      const t=Math.sign(x);
      solid(guard,[[x-.155,.019],[x+.155,.019],[x+.155,.35],
          [x+t*.11,.57],[x+t*.039,.68],[x-.155,.46]],-.003,.43);
      if(!finish)box(base,x,.045,-.061,.34,.075,.117);
    }else solid(stone,[[x-.123,.015],[x+.123,.015],[x+.123,.36],[x+.050,.57],[x-.050,.61],[x-.123,.43]],-.004,.32);
 }
 solid(cap,[[-halfPl-.03,.025],[halfPl+.04,.025],[halfPl+.04,.131],[.36,.129],
     [-.17,.118],[-.47,.127],[-halfPl-.03,.127]],-.004,.46);
 box(cap,0,.163,-.25,o.width-.06,.06,.36);
 if(o.crown==='gable'){
   solid(upperPier,[[-2.15,o.top-.14],[2.15,o.top-.14],[2.15,o.top+.21],[0,14.75],[-2.15,o.top+.21]],revised?.274:-.03,revised?.67:.36);
   for(const s of [-1,1]){
     for(const lift of [0,.070])rod(upperCap,[s*2.15,o.top+.21+lift,revised?.301:-.006],[0,14.75+lift,revised?.301:-.006],.075,4);
   }
   const eye=new T.TorusGeometry(.181,.044,8,20).translate(0,13.94,revised?.311:.014);push(eye,upperCap);
   push(new T.CircleGeometry(.154,20).translate(0,13.94,revised?.285:-.004),dark);
   for(const s of [-1,1]){
     if(finish){
       const start=2.15,end=6.25,mid=s*(start+end)/2;
       box(upperCap,mid,o.top+.014,-.073,end-start,.139,.198);
       box(upperPier,mid,o.top-.125,-.080,end-start,.139,.211);
       box(upperPier,mid,o.top-.237,-.079,end-start,.085,.191);
       for(let j=0;j<12;j++){
         const x=s*(2.33+j*.333);
         box(upperPier,x,o.top-.355,-.031,.137,.151,.234);
         box(upperPier,x,o.top-.450,-.056,.107,.039,.159);
       }
       continue;
     }
     box(stone,s*4.25,o.top+.015,-.07,4,.145,.20);
     box(pier,s*4.19,o.top-.13,-.069,4.01,.115,.22);
     if(revised) {
       box(pier,s*4.20,o.top-.244,-.073,4.00,.075,.19);
       for(let j=0;j<12;j++){
         const x=s*(2.34+j*.318);
         box(pier,x,o.top-.354,-.032,.137,.148,.237);
         box(pier,x,o.top-.425,-.06,.107,.079,.17);
       }
     }
   }
 } else {
   const courses=o.crown==='cornice'?[.22,.13,.094,.155]:[.30,.14];
   let y=o.top-.46;
   courses.forEach((s,i)=>{box(i===courses.length-1?stone:pier,0,y+s/2,-.115,12.56,s,.247+i*.054);y+=s;});
   if(o.crown==='cornice') for(let x=-5.85;x<6;x+=.32) box(pier,x,o.top-.53,-.075,.114,.145,.18);
 }
 const hoist=o.crown==='gable'?13.30:o.top-.83, out=revised?1.54:o.rig==='iron'?1.04:1.06, uprIron=upper?(F.iron??iron):iron, rig=o.rig==='iron'?uprIron:upper?(F.wood??wood):wood;
 box(uprIron,0,hoist-.24,-.041,.41,.69,.083);
 box(rig,0,hoist,out*.47,revised?.254:.226,revised?.245:.194,out+.16);
 rod(rig,[0,hoist-.52,.003],[0,hoist-.05,out-.08],.064,4);
 for(const x of [-.105,.105])rod(uprIron,[x,hoist-.16,out-.10],[x,hoist+.013,out+.01],.022,5);
 push(new T.CylinderGeometry(.13,.13,.11,18).rotateZ(Math.PI/2).translate(0,hoist-.24,out-.06),uprIron);
 const end=o.floors[1]+.29;
 for(const dz of [-.152,.031])rod(rope,[0,hoist-.25,out+dz],[0,end+(dz>0?0:.18),out+dz],.023,8);
 push(new T.TorusGeometry(.069,.019,7,13,Math.PI*1.55).rotateY(Math.PI/2).translate(0,end-.04,out+.028),uprIron);
 // Sign remains deliberately blank in an untextured blockout, no emissive channel.
 const signY=revised?3.28:o.floors[1]-.46;
 if(o.crown!=='cornice'){
  const signWidth=o.crown==='gable'?2.78:2.87;
  box(wood,o.sign,signY,-.106,signWidth,.33,.041);
  if(finish)push(new T.PlaneGeometry(signWidth-.025,.310).translate(o.sign,signY,-.0837),signMat);
  for(const s of [-1,1])for(const q of [-1,1])
   push(new T.SphereGeometry(.020,8,5).translate(o.sign+s*(signWidth*.5-.065),signY+q*.105,-.077),iron);
 }
 const lx=o.crown==='cornice'?-1.23:o.crown==='gable'?1.97:-2.05, ly=revised?3.10:2.76;
 const reach=revised?.745:.427;
 const lanternIron=F.iron??iron;
 // The back plate penetrates the pier by 23 mm; rivets sit proud.
 box(lanternIron,lx,ly+.17,-.017,.187,.395,.046);
 for(const y of [ly+.32,ly+.012])push(new T.SphereGeometry(.029,8,6).translate(lx,y,.013),lanternIron);
 rod(lanternIron,[lx,ly+.33,.001],[lx,ly+.36,reach],.034);
 rod(lanternIron,[lx,ly+.00,.001],[lx,ly+.34,reach-.057],.025);
 rod(lanternIron,[lx,ly+.36,reach],[lx,ly+.219,reach],.027);
 if(!finish)box(glass,lx,ly,reach,.185,.275,.185);
 for(const a of [-1,1])for(const b of [-1,1])rod(lanternIron,[lx+a*.086,ly-.12,reach+b*.086],[lx+a*.114,ly+.14,reach+b*.114],.019,5);
 push(new T.ConeGeometry(.176,.12,4).rotateY(Math.PI/4).translate(lx,ly+.197,reach),lanternIron);
 box(lanternIron,lx,ly-.145,reach,.192,.046,.192);
 if(finish) {
   const lens=new T.Mesh(new T.CylinderGeometry(.151,.114,.253,4,1,true).rotateY(Math.PI/4),
    new T.MeshPhysicalMaterial({color:0xbca789,opacity:.18,transparent:true,roughness:.21,depthWrite:false}));
   lens.position.set(lx,ly+.001,reach);root.add(lens);
   const mantle=new T.Mesh(new T.SphereGeometry(1,10,7),new T.MeshStandardMaterial({
     color:0xffca8a,emissive:0xffa844,emissiveIntensity:2.6,roughness:.78}));
   mantle.position.set(lx,ly-.039,reach);mantle.scale.set(.026,.062,.025);root.add(mantle);
 }
 for(const [m,gs] of pending){
   const mesh=new T.Mesh(mergeGeometries(gs,false),m); mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
   for(const geometry of gs)geometry.dispose();
 }
 return {root,lamp:[lx,ly-.17,reach],openings,doorReveal,windowReveal,lampTarget:revised?[.07,.145,.22]:null, bracketBite:.023};
}
