import * as THREE from 'three';
export const targets={
 'bell-ticket':{name:'Look for a ticket under the glass',x:3.28,z:-8.11,y:1.04,r:.72},
 'bell-regular':{name:'Talk to the regular by the hearth',x:3.58,z:-7.21,y:1.24,r:.86},
 'bell-post':{name:'Examine the crane landing post',x:33.08,z:42.33,y:.88,r:.78},
 'bell-maggie':{name:'Call to Maggie on the landing',x:33.92,z:42.79,y:1.28,r:1.05},
};
const display={thuan:'Sue',lizzie:'Ruta (Lizzie)',polly:'Polly'};
const fresh=()=>({ticket:false,wrong:false,polly:false,maggie:false,mark:false,end:null,notes:[]});
const said=(name,text,choices=[])=>({name,text,choices});
function learn(s,name,note){if(!s[name]){s[name]=true;s.notes.push(note)}}
export function line(s,id,action=null){
 switch(id){
 case 'thuan':return said('Sue',s.ticket?'Polly was waiting near the Concert Room. It’s across the street. Don’t trust the landing written on the ticket until the regular has seen it.':'Someone left a ticket under a glass on my bar. The old regular saw who dropped it. Go through the door and look beside the till.');
 case 'lizzie':return said('Ruta',s.ticket?'The East Steps have been locked all week, or so I’m told. The regular spends enough time looking out that window to know.':'Polly’s been checking the clock with her coat on. She says it’s for the timing of our act. She’s never timed an act with her coat on before.');
 case 'polly':
   if(action==='ticket'&&s.ticket){learn(s,'polly','Polly sends Maggie two chalk strokes: crane landing.');return said('Polly','That’s my ticket, and that is not my handwriting. Maggie knows the mark: two chalk strokes for the crane landing. If you see her before I do, give her my word. I’ll bring Ruta.')}
   return said('Polly',s.polly?'Two marks. The crane landing. Even I can fit that into a rehearsal.':'You’re laughing at me now. You’ll see, I’ll be a world-class comedian and nobody will be laughing at me then. …Yes, all right. Now, has anyone seen my ticket?',s.ticket&&!s.polly?[['ticket','Show Polly the ticket']]:[]);
 case 'bell-ticket':
   learn(s,'ticket','Blue ticket: East Steps, after the second bell.');
   return said('On the bar','A faded blue waterman’s ticket was tucked under the glass. At the bottom: “East Steps, after the second bell.” You take the ticket and the chalk beside it.');
 case 'bell-regular':
   if(action==='ticket'&&s.ticket){learn(s,'wrong','The regular says the East Steps have been locked all week.');return said('The old regular','East Steps? Shut all week. Whoever wrote that intended you to wait where nobody would find you. Maggie knows which landing is still open.')}
   return said('The old regular','I didn’t see his face. I did see him put paper under the empty glass. People think you don’t notice anything if you sit still long enough.',s.ticket&&!s.wrong?[['ticket','Show him the ticket']]:[]);
 case 'bell-post':
   if(action==='chalk'&&s.maggie&&s.polly&&s.wrong&&!s.end){learn(s,'mark','Two strokes on the crane landing post.');return said('Crane landing','You put two white strokes on the river side of the post. Maggie can see them from where she waits.')}
   return said('Crane landing',s.mark?'Two chalk strokes stand out against the dark timber.':'A mooring post with a flat face. It’s just high enough to mark without crouching.',s.maggie&&s.polly&&s.wrong&&!s.mark&&!s.end?[['chalk','Make two chalk marks']]:[]);
 case 'bell-maggie':
   if(s.end==='boat')return said('Maggie','I’ll keep a seat for both of them. And tell Sue I paid for that ale.');
   if(s.end==='pub')return said('Maggie','I’ll see you back at Sue’s. Let the boat go.');
   if(action==='stay'&&s.polly&&s.maggie&&s.wrong){s.end='pub';return said('Maggie','Back to Sue’s, then. I can miss one boat. I’d rather not miss the next twenty years.')}
   if(s.mark&&action==='board'){s.end='boat';return said('Maggie','Two strokes. That’s Polly. Tell her I’ll keep a seat for both of them. And tell Sue I paid for that ale. I’d like one thing tonight to be beyond dispute.')}
   if(action==='ticket'&&s.ticket){learn(s,'maggie','Maggie is waiting for Polly’s word at the crane landing.');return said('Maggie','I’m waiting for Polly’s word, not a boatman’s ticket. We use a chalk mark: two strokes for the crane landing. Look at that post. If it’s blank, we wait.',s.polly&&s.wrong?[['stay','Invite Maggie back to the pub']]:[]);}
   if(s.mark)return said('Maggie','I see Polly’s mark. Shall I take the boat, or go back to Sue’s?',[['board','Send Maggie to the boat'],['stay','Invite Maggie back to the pub']]);
   return said('Maggie',s.maggie?'If the post is blank, we wait.':'I’m not getting on a boat because a stranger says so. If you’ve got something with Polly’s name on it, let me see.',[...(s.ticket&&!s.maggie?[['ticket','Show Maggie the ticket']]:[]),...(s.polly&&s.maggie&&s.wrong?[['stay','Invite Maggie back to the pub']]:[])]);
 default:return null;
 }
}
export {fresh};

export function createLastBell({scene, world, player, pois, characters, liveTalkHead}){
 const s=fresh();
 try{const saved=JSON.parse(localStorage.getItem('limehouse-last-bell-3d-v1')); if(saved?.notes&&Array.isArray(saved.notes))Object.assign(s,saved)}catch{}
 const group=new THREE.Group();group.name='The Last Bell quest props';scene.add(group);
 const make=(x,y,z,w,h,d,m)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);group.add(a);return a};
 const wood=new THREE.MeshStandardMaterial({color:0x503322,roughness:.85});
 const paper=new THREE.MeshStandardMaterial({color:0x769db4,roughness:.93,emissive:0x243849,emissiveIntensity:.13});
 const chalk=new THREE.MeshStandardMaterial({color:0xd9ceab,roughness:1});
 const links=[];
 for(const [id,p] of Object.entries(targets)){
  const y=world.heightAt(p.x,p.z); if(y===null)continue;
  const q={...p,id,y:y+p.y,kind:'inspect',status:'adventure'};
  pois.unshift(q);links.push(q);
 }
 const ticket=links.find(x=>x.id==='bell-ticket'),post=links.find(x=>x.id==='bell-post');
 if(ticket){
  const y=ticket.y-.15;
  make(ticket.x,y-.04,ticket.z,.42,.045,.36,wood);
  make(ticket.x,y-.44,ticket.z,.24,.77,.24,wood);
  const a=make(ticket.x+.04,y-.011,ticket.z,.104,.003,.067,paper);a.rotation.y=.25;
  const b=make(ticket.x-.07,y-.007,ticket.z,.056,.016,.018,chalk);b.rotation.y=-.3;
  links.ticketArt=[a,b];
 }
 if(post){
  make(post.x,post.y-.34,post.z,.14,1.08,.14,wood);
  const a=make(post.x-.020,post.y-.12,post.z+.072,.013,.085,.005,chalk);a.rotation.z=-.1;
  const b=make(post.x+.020,post.y-.12,post.z+.072,.013,.085,.005,chalk);b.rotation.z=-.1;
  links.markArt=[a,b];
 }
 const box=document.createElement('section');box.id='lastbell-dialog';box.hidden=true;box.setAttribute('role','dialog');box.setAttribute('aria-labelledby','lastbell-speaker');
 box.innerHTML='<header><strong id="lastbell-speaker"></strong><button type="button" class="lastbell-close" aria-label="Close">Close</button></header><p class="lastbell-line"></p><div class="lastbell-choices"></div>';
 document.body.append(box);
 const choices=box.querySelector('.lastbell-choices'), heading=box.querySelector('strong'), paragraph=box.querySelector('p');
 const close=()=>{box.hidden=true;liveTalkHead.close()};
 box.querySelector('.lastbell-close').onclick=close;
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();close()}else if(e.key==='Enter'||e.key.toLowerCase()==='e')e.stopPropagation()});
 function objective(){
  if(s.end)return s.end==='boat'?'Maggie took the boat from the crane landing.':'Maggie is coming back to the pub.';
  if(!s.ticket)return 'Enter the Hound & Hen and look for the ticket.';
  if(!s.wrong||!s.polly)return 'Show the ticket to the old regular and Polly.';
  if(!s.maggie)return 'Head down the lane to the river stairs and find Maggie.';
  if(!s.mark)return 'Mark the post, or ask Maggie to come back.';
  return 'Tell Maggie the post is marked.';
 }
 const hud=document.createElement('button');hud.type='button';hud.id='lastbell-journal';hud.setAttribute('aria-label','Open The Last Bell notebook');document.body.append(hud);
 function update(){
  hud.textContent=objective();
  for(const a of links.ticketArt??[])a.visible=!s.ticket;
  for(const x of links.markArt??[])x.visible=s.mark;
  try{localStorage.setItem('limehouse-last-bell-3d-v1',JSON.stringify(s))}catch{}
 }
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;choices.append(b);return b}
 function render(r,id){
  heading.textContent=r.name;paragraph.textContent=r.text;choices.replaceChildren();box.hidden=false;
  if(document.pointerLockElement)document.exitPointerLock?.();
  if(display[id])liveTalkHead.say(id,r.text);
  for(const [key,caption] of r.choices)button(caption,()=>render(line(s,id,key),id));
  button('Continue walking',close);
  (choices.firstElementChild??box.querySelector('button')).focus({preventScroll:true});update();
 }
 hud.onclick=()=>{if(!box.hidden){close();return}render(said('The Last Bell · Notebook',objective()+(s.ticket?' In your pocket: waterman’s ticket and chalk.':'')+(s.notes.length?' '+s.notes.join(' '):'')));};
 const handles=id=>Object.hasOwn(targets,id)||Object.hasOwn(display,id);
 const open=id=>{if(!handles(id))return false;render(line(s,id),id);return true};
 const eligible=p=>!display[p.id]||characters.actors.some(a=>a.spec.id===p.id);
 update();
 return {open,close,handles,eligible,isOpen:()=>!box.hidden,activeCast:()=>!box.hidden&&Object.values(display).includes(heading.textContent),state:()=>({...s,notes:[...s.notes]}),label:id=>display[id]?'Talk to '+display[id]:targets[id]?.name,links};
}
