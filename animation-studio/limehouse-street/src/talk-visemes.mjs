// Text-paced visual articulation. No generated voice and no claim of audio synchronisation.
const caps=n=>String(n).toLowerCase().replace(/[^a-z0-9]/g,'');
const map={
  stagespeechopen:'open',mouthopenah:'open',mouthopeneh:'spread',mouthopenoh:'round',
  stagepucker:'round',lippurse:'round',lippress:'press',lipseal:'press',
  stagesoftsmile:'smile',smilel:'smile',smiler:'smile',
  browupl:'brow',browupr:'brow',blinkl:'blink',blinkr:'blink',stagedrinklids:'blink',c10houndrealblink:'blink'
};
const shapes={open:[.65,.08,0,0],round:[.30,.53,0,0],spread:[.32,0,.60,0],
   mid:[.16,.06,.12,0],fricative:[.09,0,.19,0],press:[0,0,0,.57],rest:[0,0,0,0]};
const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
const dur={lizzie:[.082,.113],polly:[.089,.134],thuan:[.096,.128]};
function phones(text,id){
 const source=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 const tokens=source.match(/oo|ou|ow|oa|ee|ea|ai|ay|ie|th|sh|ch|ph|[a-z]|[,;:!?—.\s]/g)??[];
 const [short,long]=dur[id]??dur.lizzie;
 let t=.13;
 return tokens.map((token,i)=>{
  let kind='mid',length=short;
  if(/[!?—.]/.test(token)){kind='rest';length=.28;}
  else if(/[,;:]/.test(token)){kind='rest';length=.16;}
  else if(/^\s$/.test(token)){kind='rest';length=.055;}
  else if(/^(m|b|p)$/.test(token))kind='press';
  else if(/^(f|v|th|sh|ch|ph)$/.test(token))kind='fricative';
  else if(/^(o|u|w|oo|ou|ow|oa)$/.test(token)){kind='round';length=long;}
  else if(/^(e|i|y|ee|ea|ie)$/.test(token)){kind='spread';length=long;}
  else if(/^(a|ai|ay)$/.test(token)){kind='open';length=long;}
  const entry={kind,start:t,length,accent:.83+.15*Math.sin(i*1.93+1.23)};t+=length;return entry;
 });
}
export function makeTalkVisemes(model,id){
 const binds=[];
 model.traverse(o=>{
  for(const [name,index] of Object.entries(o.morphTargetDictionary??{})){
   const key=caps(name),role=map[key]||(key.includes('lidclose')?'blink':null);
   if(role&&Number.isInteger(index)&&o.morphTargetInfluences)
    binds.push({o,index,role,original:o.morphTargetInfluences[index]??0,key});
  }
 });
 const roles=[...new Set(binds.map(b=>b.role))];
 const personal={
  lizzie:{open:1.04,round:.86,smile:.073,tilt:.025},
  polly:{open:.87,round:.75,smile:.046,tilt:-.021},
  thuan:{open:1.07,round:.68,smile:.086,tilt:.020}
 }[id]??{open:1,round:1,smile:.05,tilt:0};
 let line=[],elapsed=0,end=0,n=0,current={};const value=[0,0,0,0];
 function say(text){line=phones(text,id);const last=line.at(-1);end=last?last.start+last.length:0;elapsed=0;n=0;update(0);}
 function update(dt){
  elapsed+=dt;
  while(n<line.length&&elapsed>=line[n].start+line[n].length)n++;
  const rec=line[n];
  value.fill(0);
  if(rec&&elapsed>=rec.start){
    const u=(elapsed-rec.start)/rec.length;
    const gain=ease(u/.33)*(1-ease((u-.59)/.41))*rec.accent;
    const vals=shapes[rec.kind];for(let i=0;i<4;i++)value[i]=vals[i]*gain;
  }
  const blinkT=(elapsed+(.32*(id==='polly'?2:id==='thuan'?1:0)))%3.8;
  const blink=ease((blinkT-2.95)/.084)*(1-ease((blinkT-3.043)/.142));
  current={open:value[0]*personal.open,round:value[1]*personal.round,spread:value[2],press:value[3],
    smile:personal.smile*(1-.5*value[3]),blink,brow:.11*Math.max(0,Math.sin(elapsed*2.35)),speaking:n<line.length&&elapsed>.10,elapsed,end};
  apply(current);
  return current;
 }
 function apply(cue){
  for(const b of binds){
   let v=cue[b.role]??0;
   if(b.role==='open'&&!roles.includes('spread'))v+=.62*cue.spread;
   if(b.role==='round'&&b.key==='stagepucker')v+=.51*cue.press;
   if(b.role==='round'&&b.key==='lippurse'&&!roles.includes('press'))v+=.41*cue.press;
   b.o.morphTargetInfluences[b.index]=Math.min(1,Math.max(0,b.original+(1-b.original)*v));
  }
 }
 function restore(){for(const b of binds)b.o.morphTargetInfluences[b.index]=b.original;}
 return {say,update,apply,restore,get roles(){return roles;},get state(){return current;},tilt:personal.tilt};
}
