import { Float32BufferAttribute, Vector3 } from 'three';
const norm=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'');

const targets = ['Mouth.Open.Ah','Smile.L','LipPurse'];
const expected=[
  ['skinreferencealbedo',3298,'face'],['innerliprosewood',65,'edge'],
  ['mouthvelvet',59,'cavity'],['enamelivory',560,'teeth'],
];
const marker = 'houndThuanMouthV1';
const unit = 2.21030423e-5;
// Authored sculpts referenced the neutral quantized geometry, not a sensor
// classifier. This exact version only: refuse to guess on a future revision.
function ids(o) {
  if(!o.isSkinnedMesh||!o.geometry?.attributes.position||!o.material?.name)return null;
  const n=norm(o.material.name);
  return expected.find(([part,count])=>n.endsWith(part)&&o.geometry.attributes.position.count===count);
}
const clamp=v=>Math.min(1,Math.max(0,v));
const eased=(n,a,b)=>{const u=clamp((n-a)/(b-a));return u*u*(3-2*u);};

function getDeltas(p,part) {
  // Break this sculpt into face, lining and lower enamel without splitting
  // a seam. X/Y/Z below are the neutral authored face's metre coordinates
  // after dequantization, before its uniform bind scale.
  const x=p.x,y=p.y,z=p.z,ax=Math.abs(x);
  const mid=1.29726+.0024*eased(ax,.005,.021);
  const direct=eased(y,mid+.0013,mid-.0012);
  const fade=eased(z,.022,.050)*eased(ax,.052,.027)*eased(y,1.251,1.278);
  const lower=part==='teeth'?(y<1.2906?1:0):direct*(part==='face'?fade:1);
  const surround=part==='teeth'?0:
    eased(z,.04,.058)*eased(ax,.030,.019)*eased(Math.abs(y-mid),.017,.006);
  const corners=surround*eased(ax,.004,.016);
  const raise=part==='face'?surround*.0007*eased(y,mid-.001,mid+.002):0;
  return [
    [-.001*x*lower,-.011*lower+raise,-.00165*lower],
    [Math.sign(x)*.0023*corners,.0039*corners,.00065*corners],
    [-Math.sign(x)*.0018*corners,0,.00115*surround],
  ];
}
export function attachThuanDrinkMouth(actor) {
  if(actor.spec?.id!=='thuan')return false;
  const found=[];actor.model.traverse(o=>{const x=ids(o);if(x)found.push([o,x[2]]);});
  if(found.length!==4||new Set(found.map(x=>x[1])).size!==4)return false;
  if(found.every(([o])=>o.userData[marker]))return true;
  if(found.some(([o])=>o.geometry.morphAttributes.position?.length || Math.abs(o.parent.scale.x-unit)>1e-8))return false;
  const p=new Vector3();
  for(const [o,part] of found){
    const cloned=o.geometry.clone();
    const position=cloned.attributes.position;
    const deltas=targets.map(()=>new Float32Array(position.count*3));
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i).multiplyScalar(unit).add(o.parent.position);
      for(const [k,v] of getDeltas(p,part).entries()){
        deltas[k].set(v.map(n=>n/unit),i*3);
      }
    }
    cloned.morphTargetsRelative=true;
    cloned.morphAttributes.position=deltas.map((a,i)=>{
      const x=new Float32BufferAttribute(a,3);x.name=targets[i];return x;
    });
    o.geometry=cloned;
    o.updateMorphTargets();
    o.userData[marker]=true;
  }
  return true;
}
