const CELL=.15,R=.235;
const X0=-6,Z0=-10.3,NX=120,NZ=107;
const valid=(w,x,z,r=R)=>w.heightAt(x,z)!==null&&w.penetration(x,z,r)<.001;
export function clearPubSegment(w,a,b,r=R){
  if(!w.segmentClear(a[0],a[1],b[0],b[1]))return false;
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.055));
  let prev=w.heightAt(...a);
  if(prev===null)return false;
  for(let i=0;i<=n;i++){
    const u=i/n,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;
    if(!valid(w,x,z,r))return false;
    const h=w.heightAt(x,z);
    if(Math.abs(h-prev)>.18)return false;
    prev=h;
  }
  return true;
}
export function findPubRoute(w,start,goal,r=.24){
  if(!valid(w,...start,r)||!valid(w,...goal,r))return null;
  if(clearPubSegment(w,start,goal,r))return [start,goal];
  const point=index=>[X0+(index%NX)*CELL,Z0+Math.floor(index/NX)*CELL];
  const near=([x,z])=>[Math.round((x-X0)/CELL),Math.round((z-Z0)/CELL)];
  const index=(x,z)=>z*NX+x;
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const open=[],score=new Float32Array(NX*NZ).fill(Infinity),prev=new Int32Array(NX*NZ).fill(-2);
  const known=new Int8Array(NX*NZ);
  const pass=(j,p)=>known[j]?known[j]>0:(known[j]=valid(w,...p,r)?1:-1)>0;
  const around=([cx,cz])=>{
    const candidates=[];
    for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
      const x=cx+dx,z=cz+dz;
      if(x>=0&&x<NX&&z>=0&&z<NZ)candidates.push(index(x,z));
    }
    return candidates;
  };
  for(const j of around(near(start))){
    const p=point(j);
    if(pass(j,p)&&clearPubSegment(w,start,p,r)){score[j]=length(start,p);prev[j]=-1;open.push(j);}
  }
  const ends=new Set(around(near(goal)).filter(j=>pass(j,point(j))&&clearPubSegment(w,point(j),goal,r)));
  const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  let end=-1;
  for(let step=0;open.length&&step<5000;step++){
    let best=0;
    for(let i=1;i<open.length;i++)if(score[open[i]]+length(point(open[i]),goal)<score[open[best]]+length(point(open[best]),goal))best=i;
    const j=open[best];open[best]=open.at(-1);open.pop();
    if(ends.has(j)){end=j;break;}
    const p=point(j),x=j%NX,z=Math.floor(j/NX);
    for(const [dx,dz] of dirs){
      const ix=x+dx,iz=z+dz;
      if(ix<0||ix>=NX||iz<0||iz>=NZ)continue;
      const k=index(ix,iz),q=point(k),next=score[j]+length(p,q);
      if(next>=score[k]-.00001||!pass(k,q)||!clearPubSegment(w,p,q,r))continue;
      score[k]=next;prev[k]=j;if(!open.includes(k))open.push(k);
    }
  }
  if(end<0)return null;
  const raw=[goal];
  while(end>=0){raw.push(point(end));end=prev[end];}
  raw.push(start);raw.reverse();
  const path=[raw[0]];
  for(let i=0;i<raw.length-1;){
    let j=raw.length-1;
    while(j>i+1&&!clearPubSegment(w,raw[i],raw[j],r))j--;
    path.push(raw[j]);i=j;
  }
  return path;
}
