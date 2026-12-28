{
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const ico=n=>`<svg class="i"><use href="#${n}"/></svg>`,uid=()=>Math.random().toString(36).slice(2,10);
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),clone=o=>JSON.parse(JSON.stringify(o));
const int=(v,a,b)=>Math.min(b,Math.max(a,Math.round(+v)||a));
const pl=(n,w)=>`${n.toLocaleString('fr-FR')} ${w}${n>1?'s':''}`;
const day=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

/* ---------- Données : copie locale + espace privé du compte ---------- */
const KEY='chapelet.v1';
const DEF={target:33,dirZ:'up',dirF:'up',bead:'nacre',nearS:'base',stepS:'base',alert:3,tempo:2.5,voice:'num',lastVoice:'num',announce:true,vlang:'fr',vrate:1,
 tick:true,vol:.7,vibBead:true,vibEnd:true,text:'ph',trans:true,theme:'auto',mat:'nacre',goal:100,rem:['06:00','18:30']};
let store={items:{},dev:uid(),voiceURI:'',draft:null};
try{const v=JSON.parse(localStorage.getItem(KEY));if(v&&v.items)store={...store,...v}}catch{}
const saveLS=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch{}};
const items=()=>store.items,cfg=()=>({...DEF,...items().cfg});
const zikrs=()=>Object.values(items()).filter(x=>x.t==='z'&&!x.del).sort((a,b)=>a.at-b.at);
const prog=()=>items().prog||{k:'prog',t:'prog',cur:'free',p:{}};
let col=null,synced=false,pushing=false,timer=0,touched=false;const dirty=new Set();
function put(it){it.u=Math.max(Date.now(),(items()[it.k]?.u||0)+1);items()[it.k]=it;saveLS();dirty.add(it.k);later(4000)}
const setCfg=o=>put({...items().cfg,...o,k:'cfg',t:'cfg'});
function later(ms){if(!timer&&col&&synced)timer=setTimeout(()=>{timer=0;push()},ms)}
async function push(){
 if(!col||!synced||pushing)return;pushing=true;let bad=false;
 for(const k of [...dirty]){dirty.delete(k);try{await col.doc(k).set(clone(items()[k]))}catch{dirty.add(k);bad=true;break}}
 pushing=false;if(dirty.size)later(bad?20000:4000)}
addEventListener('visibilitychange',()=>{if(document.hidden)push()});
async function connect(){
 if(!window.claude?.use)return;
 try{const[db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
  const id=await user.id();if(!id)return;col=db.collection('data/users/'+id);
  col.onSnapshot(s=>{const far={};let ch=false;
   for(const d of s.docs){const v=d.data();if(!v?.k)continue;far[v.k]=v.u;const m=items()[v.k];
    if((!m||v.u>m.u)&&!(v.k==='prog'&&touched)){items()[v.k]=clone(v);ch=true}}
   if(!s.metadata?.fromCache&&!synced){synced=true;for(const k in items())if(!(far[k]>=items()[k].u))dirty.add(k);if(dirty.size)later(300);if(view==='reglages')show(view)}
   if(ch){saveLS();theme();if(view!=='editeur'&&!document.activeElement?.matches('input,select,textarea'))show(view)}
  },()=>{col=null;synced=false});
 }catch{}}

/* ---------- Enregistrements vocaux (sur l'appareil) ---------- */
const idb=new Promise((ok,no)=>{try{const r=indexedDB.open('chapelet',1);r.onupgradeneeded=()=>r.result.createObjectStore('rec');r.onsuccess=()=>ok(r.result);r.onerror=no}catch(e){no(e)}});
idb.catch(()=>{});
const recs={},recKeys=new Set();
const tx=async(m,f)=>{const d=await idb;return new Promise((ok,no)=>{const r=f(d.transaction('rec',m).objectStore('rec'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
tx('readonly',s=>s.getAllKeys()).then(k=>k.forEach(x=>recKeys.add(x))).catch(()=>{});
async function saveRec(id,blob){const a=await blob.arrayBuffer();await audio().decodeAudioData(a.slice(0));await tx('readwrite',s=>s.put(a,id));delete recs[id];recKeys.add(id)}
async function getRec(id){if(!recKeys.has(id))return null;if(!recs[id])recs[id]=await audio().decodeAudioData((await tx('readonly',s=>s.get(id))).slice(0));return recs[id]}

/* ---------- Sons ---------- */
let ac,master;
function audio(){if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination)}
 master.gain.value=cfg().vol;if(ac.state!=='running')ac.resume().catch(()=>{});return ac}
function tone(f,at,len,g,type='sine'){const a=audio(),t=a.currentTime+at,o=a.createOscillator(),v=a.createGain();o.type=type;o.frequency.value=f;
 v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+.006);v.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(v).connect(master);o.start(t);o.stop(t+len+.05)}
const bell=(f,at,len,g)=>{tone(f,at,len,g);tone(f*2.76,at,len*.45,g*.28);tone(f*5.4,at,len*.2,g*.1)};
/* choc de deux perles : un bruit bref et filtré, puis les résonances propres à la matière */
let noise;
function clack(at,f,q,g,len){const a=audio(),t=a.currentTime+at;if(!noise){noise=a.createBuffer(1,a.sampleRate*.1,a.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const n=a.createBufferSource(),b=a.createBiquadFilter(),v=a.createGain();n.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(b).connect(v).connect(master);n.start(t);n.stop(t+len+.02)}
const PERLES={
 base:['De base',()=>{tone(1900,0,.035,.16,'triangle');tone(620,.004,.05,.2)}],
 nacre:['Nacre',p=>{clack(0,4200*p,1.2,.5,.018);tone(2350*p,0,.06,.2);tone(3720*p,0,.035,.1);clack(.045,3900*p,1.5,.2,.014);tone(2500*p,.045,.04,.07)}],
 bois:['Bois',p=>{clack(0,1100*p,2,.9,.03);tone(540*p,0,.075,.42);tone(905*p,0,.045,.2);clack(.05,900*p,2,.3,.02);tone(500*p,.05,.05,.12)}],
 cristal:['Cristal',p=>{clack(0,6500*p,1,.22,.012);tone(3136*p,0,.38,.13);tone(4710*p,0,.24,.07);tone(6900*p,0,.13,.035)}],
 pierre:['Pierre',p=>{clack(0,2300*p,1.4,.8,.022);tone(1320*p,0,.045,.26);tone(1890*p,0,.03,.14);clack(.035,1900*p,1.6,.35,.018)}],
 ambre:['Ambre',p=>{clack(0,1700*p,1,.35,.016);tone(880*p,0,.11,.3);tone(1420*p,0,.06,.1)}]};
/* sons de l'utilisateur : silence du début coupé, volume égalisé, fin adoucie */
const MINE={tick:['Son des perles','bead',1.2],near:['Son avant la fin','nearS',3],step:['Son de fin d’étape','stepS',5]},cut={};
function trim(b,max){const a=audio(),n=b.numberOfChannels,R=b.sampleRate;let pk=0,i0=-1;const D=[...Array(n).keys()].map(c=>b.getChannelData(c));
 for(const d of D)for(let i=0;i<d.length;i++)pk=Math.max(pk,Math.abs(d[i]));if(pk<.004)throw Error('silence');
 for(let i=0;i<b.length&&i0<0;i++)if(D.some(d=>Math.abs(d[i])>pk*.12))i0=i;
 i0=Math.max(0,i0-Math.round(R*.003));const len=Math.max(1,Math.min(b.length-i0,Math.round(R*max))),o=a.createBuffer(n,len,R),f=Math.min(len,Math.round(R*.04)),k=.75/pk;
 D.forEach((d,c)=>{const t=o.getChannelData(c);for(let i=0;i<len;i++)t[i]=d[i0+i]*k*Math.min(1,(len-i)/f)});return o}
async function loadMine(k){return cut[k]||(cut[k]=trim(await getRec('son-'+k),MINE[k][2]))}
function playMine(k){if(cfg()[MINE[k][1]]!=='mine'||!recKeys.has('son-'+k))return false;
 const go=b=>{const n=audio().createBufferSource();n.buffer=b;n.connect(master);n.start()};if(cut[k])go(cut[k]);else loadMine(k).then(go).catch(()=>{});return true}
const snd={tick(){if(!playMine('tick'))(PERLES[cfg().bead]||PERLES.nacre)[1](.97+Math.random()*.06)},
 near(){if(playMine('near'))return;bell(1175,0,.5,.32);bell(1175,.17,.6,.32)},
 step(){if(playMine('step'))return;bell(784,0,1.2,.42);bell(1047,.2,1.5,.42)},
 end(){[523,659,784,1047].forEach((f,i)=>bell(f,i*.22,2.6,.38))}};
const safe=f=>{try{f()}catch{}};
const vib=p=>{try{navigator.vibrate?.(p)}catch{}};

/* ---------- Voix ---------- */
const ss=window.speechSynthesis;let tts=null,utter=null,speech=Promise.resolve(),recSrc=null;
const voices=l=>(ss?.getVoices()||[]).filter(v=>v.lang.toLowerCase().startsWith(l));
function hush(){safe(()=>ss?.cancel());safe(()=>tts?.stop());safe(()=>recSrc?.stop());recSrc=null}
function say(text,lang){hush();
 speech=new Promise(ok=>{const c=cfg();setTimeout(ok,2500+text.length*170);
  if(ss&&(voices('').length||!tts)){const u=utter=new SpeechSynthesisUtterance(text);const vs=voices(lang),v=vs.find(x=>x.voiceURI===store.voiceURI)||vs.find(x=>x.localService)||vs[0];
   if(v)u.voice=v;u.lang=v?.lang||(lang==='ar'?'ar-SA':'fr-FR');u.rate=c.vrate;u.volume=c.vol;u.onend=u.onerror=ok;ss.speak(u)}
  else if(tts)Promise.resolve(tts.speak(text,{language:lang,rate:Math.min(1.5,Math.max(.7,c.vrate))})).then(ok,ok);else ok()});return speech}
const sayNum=n=>say(String(n),cfg().vlang);
function sayText(s){if(!s||!(s.ar||s.ph))return;const useAr=s.ar&&(voices('ar').length||!s.ph);return useAr?say(s.ar,'ar'):say(s.ph,'fr')}
function sayRec(s){hush();speech=(async()=>{try{const b=await getRec(s.id);if(!b)return sayText(s);
  await new Promise(ok=>{const n=recSrc=audio().createBufferSource();n.buffer=b;n.connect(master);n.onended=ok;n.start();setTimeout(ok,b.duration*1000+300)})}catch{}})();return speech}

/* ---------- Comptage ---------- */
function cur(){const z=items()[prog().cur];if(z&&z.t==='z'&&!z.del)return z;
 return{k:'free',name:'Chapelet libre',rep:1,steps:[{id:'free',n:cfg().target||Infinity}]}}
const one=z=>z.steps.reduce((a,s)=>a+s.n,0),total=z=>one(z)*z.rep;
const pos=()=>Math.min(prog().p[cur().k]||0,total(cur()));
function loc(z,p){const o=one(z);if(p>=total(z)){const i=z.steps.length-1;return{done:true,r:z.rep-1,i,c:z.steps[i].n,n:z.steps[i].n}}
 const r=o===Infinity?0:Math.floor(p/o);let q=r?p-r*o:p,i=0;while(q>=z.steps[i].n)q-=z.steps[i++].n;return{done:false,r,i,c:q,n:z.steps[i].n}}
let hold=0,auto=0;
function here(){const z=cur(),p=pos();if(!hold)return loc(z,p);const l=loc(z,p-1);return{...l,c:l.c+1}}
const down=z=>(z.k==='free'?cfg().dirF:cfg().dirZ)==='down'&&one(z)!==Infinity;
function setPos(p){const g=prog(),z=cur();touched=true;put({...g,cur:z.k,p:{...g.p,[z.k]:p}})}
function log(n,done=0){const z=cur(),k=`d-${day()}-${store.dev}`,d=clone(items()[k]||{k,t:'d',date:day(),z:{}}),e=d.z[z.k]||{n:0,done:0};
 d.z[z.k]={name:z.name,n:Math.max(0,e.n+n),done:Math.max(0,e.done+done)};put(d)}
function voiceFor(z,s,shown){const m=cfg().voice;if(m==='num')sayNum(shown);else if(m==='txt')s.ar||s.ph?sayText(s):sayNum(shown);else if(m==='rec')s.id==='free'?sayNum(shown):sayRec(s)}
function announce(){const l=here(),s=cur().steps[l.i],c=cfg();if(c.voice!=='off'&&c.announce&&!l.done&&!l.c&&s.id!=='free')c.voice==='rec'?sayRec(s):sayText(s)}
function tap(){
 const z=cur(),p=pos();if(hold||p>=total(z))return false;
 const c=cfg(),l=loc(z,p),n=l.c+1,rem=l.n-n,s=z.steps[l.i],last=p+1>=total(z);
 setPos(p+1);log(1,last?1:0);voiceFor(z,s,down(z)?rem:n);kick();
 if(c.tick)safe(snd.tick);
 if(rem===0){safe(last?snd.end:snd.step);if(c.vibEnd)vib(last?[120,80,120,80,260]:[110,70,110]);
  if(last)stopAuto();else hold=setTimeout(()=>{hold=0;paint();announce()},1300)}
 else if(c.alert&&rem===c.alert){safe(snd.near);if(c.vibEnd)vib([50,60,50]);else if(c.vibBead)vib(22)}
 else if(c.vibBead)vib(22)
 paint();return true}
function undo(){const z=cur(),p=pos();if(!p)return;clearTimeout(hold);hold=0;stopAuto();hush();log(-1,p>=total(z)?-1:0);setPos(p-1);paint()}
function reset(ask=true){const p=pos(),k=cur().k;if(!p)return;clearTimeout(hold);hold=0;stopAuto();hush();setPos(0);paint();
 if(ask)toast('Compteur remis à zéro','Annuler',()=>{if(cur().k===k&&pos()===0){setPos(p);paint()}})}
let lock=null;
function stopAuto(){if(!auto)return;auto=0;lock?.release?.().catch(()=>{});lock=null;paint()}
async function startAuto(){if(pos()>=total(cur()))reset(false);const me=auto=uid();paint();safe(()=>audio());
 try{navigator.wakeLock?.request('screen').then(l=>auto===me?lock=l:l.release(),()=>{})}catch{}
 let t=Date.now();announce();
 for(;;){await speech;while(hold&&auto===me)await sleep(60);await speech;
  while(auto===me&&Date.now()-t<cfg().tempo*1000)await sleep(40);
  if(auto!==me||view!=='chapelet')break;t=Date.now();if(!tap())break}
 if(auto===me)stopAuto()}
function choose(k){clearTimeout(hold);hold=0;stopAuto();hush();const g=prog();touched=true;const p={...g.p};if((p[k]||0)>0){const z=items()[k];if(p[k]>=(k==='free'?cfg().target||Infinity:total(z)))p[k]=0}
 put({...g,cur:k,p});show('chapelet');announce()}

/* ---------- Perles : lumière et matière calculées pixel par pixel ---------- */
const MAT={nacre:['Nacre'],grenat:['Grenat'],lapis:['Lapis'],oud:['Bois d’oud'],ambre:['Ambre'],jade:['Jade'],onyx:['Onyx']};
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mx=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967295};
function noise3(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z),l=k=>mx(mx(hash(X,Y,k),hash(X+1,Y,k),u),mx(hash(X,Y+1,k),hash(X+1,Y+1,k),u),v);return mx(l(Z),l(Z+1),w)}
const fbm=(x,y,z)=>noise3(x,y,z)*.53+noise3(x*2.1+7,y*2.1,z*2.1)*.27+noise3(x*4.3,y*4.3+3,z*4.3)*.13+noise3(x*8.7,y*8.7,z*8.7+5)*.07;
/* studio : une fenêtre à croisillons en haut à gauche, un éclairage étroit à droite */
const nrm=(x,y,z)=>{const l=Math.hypot(x,y,z);return[x/l,y/l,z/l]},K1=nrm(-.5,-.62,.6),U1=nrm(K1[2],0,-K1[0]),V1=[K1[1]*U1[2]-K1[2]*U1[1],K1[2]*U1[0]-K1[0]*U1[2],K1[0]*U1[1]-K1[1]*U1[0]],K2=nrm(.9,.12,.42);
function env(x,y,z,e){let v=.1+.5*sm(-.3,1,-y)+.12*sm(.2,1,y),t=x*K1[0]+y*K1[1]+z*K1[2];
 if(t>.2){const a=Math.abs((x*U1[0]+y*U1[1]+z*U1[2])/t),b=Math.abs((x*V1[0]+y*V1[1]+z*V1[2])/t);v+=15*sm(.46+e,.46-e,a)*sm(.46+e,.46-e,b)*(e>.1?1:.18+.82*sm(.012,.04,a)*sm(.012,.04,b))}
 t=x*K2[0]+y*K2[1]+z*K2[2];if(t>.3)v+=3.2*sm(.16+e,.1,Math.abs((x*K2[2]-z*K2[0])/t))*sm(.9,.6,Math.abs(y/t));return v}
const TEX={
 nacre(x,y,z,n){const c=fbm(x*2,y*2,z*2),h=(1-n)*1.25+c*.8+.018*Math.sin((y+c*.6)*34),A=.08+.2*(1-n),k=i=>.95+A*Math.cos(6.283*(h+i));return[.93*k(0),.83*k(.33),.79*k(.62),.06,.05,.3,.13,.13]},
 grenat(x,y,z){const c=fbm(x*3,y*3,z*3);return[.24+.16*c,.004,.018,.06,.02,1.3,.015,.06]},
 lapis(x,y,z){const c=fbm(x*2.4,y*2.4,z*2.4),w=sm(.56,.74,fbm(x*3.1+9,y*3.1,z*3.1))*.5,g=sm(.8,.86,noise3(x*17,y*17,z*17+3))*sm(.42,.55,fbm(x*2.2,y*2.2+5,z*2.2));return[mx(mx(.008,.035,c),.36,w)+g*.75,mx(mx(.03,.12,c),.42,w)+g*.45,mx(mx(.2,.58,c),.66,w)*(1-g*.8),.05,.02,.02,.06,.3]},
 oud(x,y,z){const f=fbm(x*1.6,y*.7,z*1.6),q=Math.hypot(x+.55,z-.3)+f*.32,r=.5+.5*Math.sin(q*30),p=noise3(x*46,y*5,z*46),k=(.62+.55*p)*(.8+.4*f);return[mx(.085,.43,r*.75+.1)*k,mx(.028,.19,r*.75+.1)*k,mx(.01,.07,r*.75+.1)*k,.04,.16,.12,.04,.01]},
 ambre(x,y,z){const c=fbm(x*1.7,y*1.7,z*1.7),b=sm(.83,.9,noise3(x*13,y*13,z*13));return[mx(.42,.8,c)+b*.3,mx(.11,.36,c)+b*.25,mx(.004,.035,c)+b*.08,.05,.02,1.7,.68,.07]},
 jade(x,y,z){const c=sm(.3,.7,fbm(x*2,y*2,z*2)),v=sm(.05,0,Math.abs(fbm(x*2.4+4,y*2.4,z*2.4)-.5))*.35;return[mx(.05,.36,c)+v*.3,mx(.23,.56,c)+v*.3,mx(.11,.36,c)+v*.3,.05,.03,.32,.55,.3]},
 onyx(x,y,z){const f=fbm(x*1.5,y*1.5,z*1.5),s=Math.abs(Math.sin((y*1.1+x*.55+f*1.5)*4.2)),v=sm(.09,0,s)*.42*sm(.35,.6,f);return[.011+v,.01+v*.95,.014+v*.92,.055,.015,.04,.03,.06]}};
/* une sphère (b=1) ou une rondelle d'or aplatie (b<1) */
function ball(mat,S,v,b=1){const Y=Math.max(4,Math.round(S*b)),c=document.createElement('canvas');c.width=S;c.height=Y;const x2=c.getContext('2d'),im=x2.createImageData(S,Y),D=im.data,R=S/2-1,Ry=Y/2-1,gold=mat==='or',T=TEX[mat]||TEX.nacre,a=v*2.1+.4,ca=Math.cos(a),sa=Math.sin(a),out=c=>255*Math.pow(1-Math.exp(-1.7*c),1/1.75);
 for(let j=0,o=0;j<Y;j++)for(let i=0;i<S;i++,o+=4){const x=(i+.5-S/2)/R,y=(j+.5-Y/2)/Ry,q=x*x+y*y,d=Math.sqrt(q),al=cl((1-d)*Math.min(R,Ry)*(b<1?1.4:1)+.6);if(!al)continue;
  const z=Math.sqrt(Math.max(.0004,1-Math.min(q,.9996)));let nx=x,ny=y/b,nz=z;
  if(gold){const th=Math.atan2(x,z),band=b<1?1:sm(.16,.22,Math.abs(y))*sm(.97,.8,Math.abs(y));nx+=.42*Math.sin(th*(b<1?22:18))*band;if(b===1)ny+=.9*(sm(.13,.17,Math.abs(y))-sm(.17,.23,Math.abs(y)))*Math.sign(y)}
  const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1,ao=.3+.7*sm(0,.6,z);let r,g,u;
  if(gold){const e=Math.min(3,env(rx,ry,rz,.1)*1.5)*(.22+.78*sm(.02,.42,Math.abs(ry+.1)))*(.35+.65*sm(0,.45,z))+.05;r=e;g=Math.pow(e,1.18)*.56;u=Math.pow(e,1.6)*.17}
  else{const m=T(x*ca-z*sa+v*5+11,y+v*3+7,x*sa+z*ca+13,nz),L=nx*K1[0]+ny*K1[1]+nz*K1[2],df=.1-.07*ny+1.3*Math.pow(cl(L*.86+.14),1.5),tr=Math.pow(cl(nx*.5+ny*.66+nz*.36),2.4)*.62+.05,f=m[3]+(1-m[3])*.55*Math.pow(1-nz,5),e=env(rx,ry,rz,m[4])*f;
   r=(m[0]*df+m[5]*tr)*ao+e;g=(m[1]*df+m[6]*tr)*ao+e*.98;u=(m[2]*df+m[7]*tr)*ao+e*.95}
  D[o]=out(r);D[o+1]=out(g);D[o+2]=out(u);D[o+3]=255*al}
 x2.putImageData(im,0,0);return c}
const cache={};
const dpr=()=>Math.min(3,window.devicePixelRatio||1);
function bead(mat,r,v=0){const S=Math.min(560,Math.round(r*2*dpr())),key=[mat,S,v].join();return cache[key]||(cache[key]=ball(MAT[mat]||mat==='or'?mat:'nacre',S,v))}
/* les variantes se préparent une à une, sans bloquer l'écran */
let prepT=0;const prep=(mat,r)=>{clearTimeout(prepT);let v=1;const go=()=>{if(v>3)return;bead(mat,r,v++);run();prepT=setTimeout(go,30)};prepT=setTimeout(go,250)};
const variant=(mat,r,v)=>cache[[mat,Math.min(560,Math.round(r*2*dpr())),v].join()]||bead(mat,r,0);

/* ---------- Scène : un morceau du chapelet, le reste passe hors du cadre ---------- */
const cv=$('#cv'),g=cv.getContext('2d');let W=0,H=0,geo=null,raf=0,lastT=0,sway=0,sv=0,css={},P={},K=0,strand='',grab=null;
const still=matchMedia('(prefers-reduced-motion:reduce)');
function colors(){const p=document.createElement('i');document.body.append(p);const r=v=>{p.style.color=`var(--${v})`;return getComputedStyle(p).color};css={arch:r('arch'),arch2:r('arch2'),gold:r('gold'),act:r('act'),vig:r('vig')};css.vig0=css.vig.replace('rgb(','rgba(').replace(')',',0)');css.va=getComputedStyle(document.documentElement).getPropertyValue('--va')*1||.45;p.remove()}
function layout(){const b=cv.getBoundingClientRect();if(!b.width||!b.height)return;W=b.width;H=b.height;const k=dpr();cv.width=Math.round(W*k);cv.height=Math.round(H*k);g.setTransform(k,0,0,k,0,0);
 const d=Math.max(Math.min(H*.225,W*.345,210),Math.min(W*.28,H*.32)),xm=Math.min(W*.75,W-d*.5-20),dip=Math.min(W*.2,H*.22),y0=-d*2,y1=H+d*2,Q=[];let L=0;
 for(let i=0;i<=300;i++){const y=y0+(y1-y0)*i/300,t=(y-H*.5)/(H*.5),x=xm-dip*t*t*.8;if(i)L+=Math.hypot(x-Q[i-1].x,y-Q[i-1].y);Q.push({x,y,s:L})}
 geo={Q,L,d,r:d*.462,xm,y0,y1};geo.S0=sOf(H*.5-d*1.12);geo.S1=geo.S0+d*2.3;P={};
 const w=xm-d*.5-34,e=$('#side');e.style.width=w+'px';e.style.setProperty('--w',w+'px');prep(cfg().mat,geo.r)}
function sOf(y){const{Q,y0,y1}=geo,f=cl((y-y0)/(y1-y0))*300,i=Math.min(299,f|0);return mx(Q[i].s,Q[i+1].s,f-i)}
function at(s){const{Q,L}=geo;s=cl(s,0,L);let a=0,b=300;while(b-a>1){const m=(a+b)>>1;Q[m].s<=s?a=m:b=m}const k=(s-Q[a].s)/(Q[b].s-Q[a].s||1),y=mx(Q[a].y,Q[b].y,k);return{x:mx(Q[a].x,Q[b].x,k)+sway*Math.sin(Math.PI*cl(y/H))*70,y,a:Math.atan2(Q[b].y-Q[a].y,Q[b].x-Q[a].x)-Math.PI/2}}
/* chaque étape occupe ses n perles, suivies d'une perle d'or qui la sépare de la suivante */
function slot(z,l){const per=one(z)+z.steps.length;let k=l.c+(l.r?l.r*per:0);for(let i=0;i<l.i;i++)k+=z.steps[i].n+1;return k}
function divider(z,k){if(k===-1)return true;const per=one(z)+z.steps.length;if(per===Infinity)return false;k=((k%per)+per)%per;for(const s of z.steps){if(k===s.n)return true;k-=s.n+1}return false}
const rest=k=>k<K?geo.S1+(K-1-k)*geo.d:geo.S0-(k-K)*geo.d;
function aim(jump){if(!geo)return;const z=cur(),l=here(),k=slot(z,l),id=z.k+z.steps.map(s=>s.n)+z.rep;if(jump||id!==strand||Math.abs(k-K)>4||still.matches)P={};strand=id;K=k;
 geo.near=cfg().alert&&l.n!==Infinity&&l.n>cfg().alert&&l.n-l.c<=cfg().alert?K+l.n-l.c:-1;run()}
const kick=()=>{sv+=still.matches?0:.05};
function run(){if(!raf&&geo){lastT=performance.now();raf=requestAnimationFrame(frame)}}
function frame(t){raf=0;const dt=Math.min(.04,(t-lastT)/1000);lastT=t;let mv=false;const k=1-Math.exp(-dt*15),m=Math.ceil(H/geo.d/2)+2,N={},h=grab&&grab.moved&&!grab.dead?grab:null;
 for(let i=K-m;i<=K+m;i++){let to=rest(i),p=P[i];if(p===undefined)p=to;
  if(h&&i===h.k){p=h.s}else{p+=(to-p)*k;if(Math.abs(to-p)>.25)mv=true;else p=to;
   if(h){const lim=h.s+(h.k-i)*geo.d;p=i<h.k?Math.max(p,lim):Math.min(p,lim)}}
  N[i]=p}
 P=N;sv+=(-sway*90-sv*4)*dt;sway+=sv*dt*8;if(Math.abs(sv)>.0008||Math.abs(sway)>.0008)mv=true;else sway=sv=0;
 draw();if(mv)raf=requestAnimationFrame(frame)}
function arch(o,sh){const l=10+o,r=W-10-o,top=6+o,s=sh+o*.4;g.beginPath();g.moveTo(l,H+4);g.lineTo(l,s);g.bezierCurveTo(l,s*.42,W*.36,top+16,W/2,top);g.bezierCurveTo(W*.64,top+16,r,s*.42,r,s);g.lineTo(r,H+4)}
function draw(){const sh=Math.min(130,H*.24),{d,r,Q}=geo,mat=cfg().mat,z=cur();g.clearRect(0,0,W,H);g.save();arch(0,sh);g.clip();
 let q=g.createRadialGradient(W*.4,H*.48,10,W*.5,H*.5,H*.75);q.addColorStop(0,css.arch);q.addColorStop(1,css.arch2);g.fillStyle=q;g.fillRect(0,0,W,H);
 const line=(w,c,dx=0,dy=0)=>{g.beginPath();for(let i=0;i<=60;i++){const p=at(geo.L*i/60);i?g.lineTo(p.x+dx,p.y+dy):g.moveTo(p.x+dx,p.y+dy)}g.strokeStyle=c;g.lineWidth=w;g.stroke()};
 line(5,'#1a020c2b',7,10);line(4.4,'#6d430d');line(3,'#d29a3c');line(1,'#fff0bd',-.7,-.5);
 const L=Object.keys(P).map(Number).map(i=>({i,o:divider(z,i),...at(P[i])})).filter(p=>p.y>-d&&p.y<H+d);
 for(const p of L){const X=p.x+r*.34,Y=p.y+r*.42,s=g.createRadialGradient(X,Y,r*.35,X,Y,r*1.45);s.addColorStop(0,css.vig);s.addColorStop(1,css.vig0);g.globalAlpha=css.va*1.1;g.fillStyle=s;g.fillRect(X-r*1.5,Y-r*1.5,r*3,r*3)}g.globalAlpha=1;
 const ron=cache['ron'+Math.round(d*dpr())]||(cache['ron'+Math.round(d*dpr())]=ball('or',Math.round(d*.4*dpr()),0,.3));
 const disc=(x,y,a)=>{g.save();g.translate(x,y);g.rotate(a);g.drawImage(ron,-d*.2,-d*.06,d*.4,d*.12);g.restore()};
 for(const p of L){const c=p.o?bead('or',r,0):variant(mat,r,((p.i%4)+4)%4);
  if(p.i>=K&&p.i<geo.near){const s=g.createRadialGradient(p.x,p.y,r*.9,p.x,p.y,r*1.3);s.addColorStop(0,css.act);s.addColorStop(1,'#f0bd5e00');g.globalAlpha=.75;g.fillStyle=s;g.beginPath();g.arc(p.x,p.y,r*1.3,0,7);g.fill();g.globalAlpha=1}
  for(const e of[1,-1]){const o=P[p.i-e];if(o!==undefined&&Math.abs(o-P[p.i])<d*1.06){if(e<0)continue;const m=at((o+P[p.i])/2);disc(m.x,m.y,m.a)}else{const m=at(P[p.i]+e*d*.5);disc(m.x,m.y,m.a)}}
  g.drawImage(c,p.x-r,p.y-r,r*2,r*2)}
 for(const[a,b]of[[0,H*.2],[H,H*.8]]){q=g.createLinearGradient(0,a,0,b);q.addColorStop(0,css.vig);q.addColorStop(1,css.vig0);g.globalAlpha=css.va;g.fillStyle=q;g.fillRect(0,Math.min(a,b),W,H*.2)}g.globalAlpha=1;
 g.restore();arch(0,sh);g.strokeStyle=css.gold;g.lineWidth=2.4;g.stroke();arch(7,sh);g.globalAlpha=.45;g.lineWidth=1;g.stroke();g.globalAlpha=1}
function strip(c,mat,n){const k=dpr(),w=c.clientWidth||220,h=c.clientHeight||60,x=c.getContext('2d');c.width=w*k;c.height=h*k;x.scale(k,k);const r=n===1?h/2-2:w/n/2-1;
 if(n>1){x.strokeStyle='#c8923a';x.lineWidth=2;x.beginPath();x.moveTo(0,h*.35);x.quadraticCurveTo(w/2,h*.95,w,h*.35);x.stroke()}
 for(let i=0;i<n;i++){const t=(i+.5)/n,X=w*t,Y=n===1?h/2:h*(.35+1.2*t*(1-t));x.drawImage(bead(mat,r,n===1?0:i%4),X-r,Y-r,r*2,r*2)}}

/* ---------- Le doigt tire la perle le long du fil : un seul grain par geste ---------- */
const stage=$('#stage'),free=()=>!hold&&pos()<total(cur());
function pull(){const h=grab,{S0,S1,d}=geo;let s=h.want;
 if(h.k>=K){const n=h.k-K;s=Math.max(s,rest(h.k)-d*.12);
  if(s+n*d>=S1-d*.75){if(!h.used&&free()){h.used=1;h.s=s;tap();if(h.k>=K)s=Math.min(s,S1-d*1.05-(h.k-K)*d)}else s=S1-d*(h.used?1.05:.95)-n*d}}
 else{const n=K-1-h.k;s=Math.min(s,rest(h.k)+d*.3);
  if(s-n*d<=S0+d*1.02){if(h.used!==-1&&(!h.used||h.k===K-1)&&!divider(cur(),K-1)&&!hold){h.used=h.used?0:-1;h.s=s;undo()}else s=S0+d*1.02+n*d}}
 h.s=s;run()}
stage.addEventListener('pointerdown',e=>{if(e.button||grab||!geo)return;if(auto){stopAuto();hush();grab={id:e.pointerId,dead:true};return}
 const b=cv.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let k=null,best=geo.d*.62;for(const i in P){const p=at(P[i]),q=Math.hypot(p.x-x,p.y-y);if(q<best&&!divider(cur(),+i)){best=q;k=+i}}
 if(k===null)k=K;try{stage.setPointerCapture(e.pointerId)}catch{}
 grab={id:e.pointerId,k,off:(P[k]??rest(k))-sOf(y),y0:y,x0:x,t:e.timeStamp,ly:y,lt:e.timeStamp,v:0,used:0,moved:false,dead:false}});
stage.addEventListener('pointermove',e=>{const h=grab;if(!h||h.id!==e.pointerId||h.dead)return;const y=e.clientY-cv.getBoundingClientRect().top;
 if(!h.moved&&Math.abs(y-h.y0)<7)return;if(!h.moved&&divider(cur(),h.k)){h.dead=true;return}h.moved=true;const dt=e.timeStamp-h.lt;if(dt>0){h.v=h.v*.5+(y-h.ly)/dt*.5;h.ly=y;h.lt=e.timeStamp}h.want=sOf(y)+h.off;pull()});
const drop=e=>{const h=grab;if(!h||h.id!==e.pointerId)return;grab=null;if(h.dead)return;safe(()=>audio());
 if(e.type==='pointercancel'){run();return}
 if(!h.moved){if(Math.hypot(e.clientX-cv.getBoundingClientRect().left-h.x0,0)<14)tap()}
 else if(!h.used){const v=e.timeStamp-h.lt>90?0:h.v,{S0,S1,d}=geo;
  if(h.k>=K){if(h.s+(h.k-K)*d>S0+d*.6||(v>.45&&h.s>rest(h.k)+d*.1))tap()}
  else if(h.s-(K-1-h.k)*d<S1-d*.75&&!divider(cur(),K-1)&&!hold)undo()}
 run()};
stage.addEventListener('pointerup',drop);stage.addEventListener('pointercancel',drop);
stage.addEventListener('click',e=>{if(e.detail)return;if(auto)stopAuto();else tap()});

/* ---------- Écran du chapelet ---------- */
function textHTML(s){const c=cfg(),a=s.ar&&(c.text!=='ph'||!s.ph),p=s.ph&&(c.text!=='ar'||!s.ar);return(a?`<span class="ar" lang="ar">${esc(s.ar)}</span>`:'')+(p?`<span class="ph">${esc(s.ph)}</span>`:'')+(c.trans&&s.tr?`<span class="tr">${esc(s.tr)}</span>`:'')}
let lastTxt=null;
function paint(){const z=cur(),l=here(),s=z.steps[l.i],c=cfg(),dn=down(z),rem=l.n-l.c;
 $('#name span').textContent=z.name;
 const h=textHTML(s);if(h!==lastTxt){lastTxt=h;const long=(s.ar||'').length>70||(s.ph||'').length>60||(s.tr||'').length>90;$('#txt').innerHTML=long?'':h;$('#long').innerHTML=long?h:'';$('#long').hidden=!long;$('#long').scrollTop=0}
 const shown=String(dn?rem:l.c);$('#num b').textContent=shown;$('#num').style.setProperty('--k',Math.max(2,shown.length));
 $('#num span').textContent=l.done?'Zikr terminé':hold?'Étape terminée':l.n===Infinity?'sans limite':`sur ${l.n.toLocaleString('fr-FR')}`;
 $('#num').classList.toggle('near',!!c.alert&&rem<=c.alert);
 $('#bars').innerHTML=z.steps.map((x,i)=>`<i style="flex:${x.n===Infinity?1:x.n}"><b style="width:${x.n===Infinity?0:l.done||i<l.i?100:i>l.i?0:l.c/x.n*100}%"></b></i>`).join('');
 $('#where').textContent=l.done?'Taqabbal Allah. Tu peux recommencer ou choisir un autre zikr.':[z.steps.length>1&&`Étape ${l.i+1} sur ${z.steps.length}`,z.rep>1&&`série ${l.r+1} sur ${z.rep}`,z.steps[l.i+1]&&`ensuite ${z.steps[l.i+1].n} × ${z.steps[l.i+1].ph||z.steps[l.i+1].ar}`].filter(Boolean).join(', ')||'Tire une perle vers le bas, ou touche l’écran';
 $('#plan').innerHTML=z.k==='free'?'':z.steps.map((x,i)=>`<div class="${i===l.i&&!l.done?'on':''}"><b>${x.n}</b><span>${esc((c.text==='ar'?x.ar||x.ph:x.ph||x.ar))}</span></div>`).join('');
 $('#stage').setAttribute('aria-label',`Compter un grain. ${dn?'Reste':'Compté'} ${dn?rem:l.c}`);
 $('#lang').textContent=c.text==='ar'?'ع':c.text==='ph'?'Aa':'ع A';$('#lang').setAttribute('aria-label','Texte : '+{ar:'arabe',ph:'phonétique',both:'les deux'}[c.text]);$('#lang').hidden=z.k==='free';
 $('#qvoice').setAttribute('aria-pressed',c.voice!=='off');$('#qvib').setAttribute('aria-pressed',c.vibBead);
 $('#auto').innerHTML=l.done?ico('reset-i')+'Recommencer':auto?ico('pause')+'Pause':ico('play')+'Mode auto';
 $('#undo').disabled=$('#reset').disabled=!pos();aim()}

/* ---------- Mes zikrs ---------- */
function vZikrs(){const c=cfg(),L=zikrs(),g0=prog();
 $('#zikrs').innerHTML=`<div class="in"><div class="row sp"><h1>Mes zikrs</h1><div class="row"><button class="btn" data-a="import">Importer</button><button class="btn go" data-a="new">${ico('plus')}Créer</button></div></div>
 ${L.length?L.map(z=>{const p=g0.p[z.k]||0,t=total(z);return`<section class="card zk"><div><h2>${esc(z.name)}</h2><p class="mut">${pl(t,'grain')}${z.rep>1?`, ${z.rep} séries`:''}${p&&p<t?`, en cours : ${p} sur ${t}`:''}</p></div>
 <ul>${z.steps.map(s=>`<li><b>${s.n}</b><span${!(c.text==='ph'&&s.ph)&&s.ar?' class="ar" lang="ar" style="font-size:20px"':''}>${esc(c.text==='ph'?s.ph||s.ar:s.ar||s.ph)}</span></li>`).join('')}</ul>
 <div class="row"><button class="btn go" data-a="pick" data-k="${esc(z.k)}">${p&&p<t?'Reprendre':'Commencer'}</button><button class="btn" data-a="edit" data-k="${esc(z.k)}">Modifier</button><button class="btn" data-a="share" data-k="${esc(z.k)}">Partager</button><button class="ic" data-a="del" data-k="${esc(z.k)}" aria-label="Supprimer ${esc(z.name)}">${ico('bin')}</button></div></section>`}).join('')
 :`<section class="card empty"><canvas></canvas><h2>Compose ton premier zikr</h2><p>Écris ce que tu dois dire et combien de fois, puis ajoute l’étape suivante. Le chapelet suivra ton ordre.</p><button class="btn go" data-a="new">${ico('plus')}Créer un zikr</button></section>`}
 <section class="card zk"><div><h2>Chapelet libre</h2><p class="mut">Compter sans texte, jusqu’au nombre de ton choix.</p></div>
 <div class="seg">${[33,99,100,0].map(n=>`<button data-a="target" data-n="${n}" aria-pressed="${c.target===n}">${n||'Sans limite'}</button>`).join('')}</div>
 <label class="f">Autre nombre<input type="number" id="target" min="1" max="100000" inputmode="numeric" value="${c.target||''}"></label>
 <div><button class="btn go" data-a="pick" data-k="free">Ouvrir</button></div></section></div>`;
 const e=$('#zikrs .empty canvas');if(e)strip(e,c.mat,9)}

/* ---------- Éditeur ---------- */
let draft=null,recd=null;
const blank=()=>({id:uid(),ph:'',ar:'',tr:'',n:33});
const keep=()=>{store.draft=draft;saveLS()};
function vEdit(){const d=draft;$('#editeur').innerHTML=`<div class="in"><h1>${d.isNew?'Nouveau zikr':'Modifier le zikr'}</h1>
 <label class="f">Nom du zikr<input type="text" id="z-name" maxlength="80" value="${esc(d.name)}" placeholder="Zikr du matin"></label>
 ${d.steps.map((s,i)=>`<section class="card st" data-i="${i}"><div class="row sp"><h2>Étape ${i+1}</h2><div class="row"><button class="ic" data-a="up" ${i?'':'disabled'} aria-label="Monter l’étape">${ico('up')}</button><button class="ic" data-a="down" ${i<d.steps.length-1?'':'disabled'} aria-label="Descendre l’étape">${ico('down')}</button><button class="ic" data-a="rm" ${d.steps.length>1?'':'disabled'} aria-label="Supprimer l’étape">${ico('bin')}</button></div></div>
 <div class="two"><label class="f">Texte en phonétique<textarea id="ph-${s.id}" data-f="ph" rows="2" maxlength="600" placeholder="Alhamdulillah">${esc(s.ph)}</textarea></label>
 <label class="f">Texte en arabe<textarea id="ar-${s.id}" data-f="ar" class="ar" lang="ar" dir="rtl" rows="2" maxlength="600" placeholder="الحمد لله">${esc(s.ar)}</textarea></label></div>
 <label class="f">Traduction, si tu veux<input type="text" id="tr-${s.id}" data-f="tr" maxlength="300" value="${esc(s.tr)}"></label>
 <div class="row sp"><div class="f"><label for="n-${s.id}" style="font-weight:500;font-size:15px">Nombre de fois</label><div class="nb"><button class="ic" data-a="less" aria-label="Moins">${ico('minus')}</button><input type="number" id="n-${s.id}" data-f="n" min="1" max="100000" inputmode="numeric" value="${s.n}"><button class="ic" data-a="more" aria-label="Plus">${ico('plus')}</button></div></div></div>
 <div><p style="font-weight:500;font-size:15px;margin-bottom:6px">Ta voix pour cette étape</p><div class="row"><button class="btn" data-a="rec">${ico('mic')}${recd?.id===s.id?'Arrêter':recKeys.has(s.id)?'Refaire':'Enregistrer'}</button>${recKeys.has(s.id)?`<button class="btn" data-a="hear">${ico('play')}Écouter</button><button class="ic" data-a="norec" aria-label="Effacer l’enregistrement">${ico('bin')}</button>`:`<label class="btn" style="cursor:pointer">Choisir un fichier audio<input type="file" accept="audio/*" data-up hidden></label>`}</div></div></section>`).join('')}
 <div><button class="btn" data-a="add">${ico('plus')}Ajouter une étape</button></div>
 <label class="f">Répéter tout le zikr (nombre de séries)<input type="number" id="z-rep" min="1" max="1000" inputmode="numeric" value="${d.rep}"></label>
 <p id="z-err" role="alert" style="color:var(--act);font-weight:600" hidden></p>
 <div class="row"><button class="btn go" data-a="save">Enregistrer le zikr</button><button class="btn" data-a="cancel">Annuler</button></div></div>`}
function openEdit(z){draft=z?{...clone(z),isNew:false}:{k:'z-'+uid(),name:'',rep:1,steps:[blank()],isNew:true};keep();show('editeur');$('#editeur').scrollTop=0}
function saveZ(){const e=$('#z-err'),i=draft.steps.findIndex(s=>!s.ph.trim()&&!s.ar.trim());
 if(i>=0){e.textContent=`Écris le texte de l’étape ${i+1}, en phonétique ou en arabe.`;e.hidden=false;$('#ph-'+draft.steps[i].id).focus();return}
 const steps=draft.steps.map(s=>({id:s.id,ph:s.ph.trim(),ar:s.ar.trim(),tr:s.tr.trim(),n:int(s.n,1,1e5)})),old=items()[draft.k],rep=int(draft.rep,1,1000);
 const f=z=>z&&JSON.stringify([z.rep,z.steps.map(s=>[s.id,s.n])]),z={k:draft.k,t:'z',name:draft.name.trim()||steps[0].ph||steps[0].ar,rep,steps,at:old?.at||Date.now()};
 if(old&&f(old)!==f(z)&&prog().p[z.k]){const g=prog();put({...g,p:{...g.p,[z.k]:0}})}
 put(z);draft=null;keep();show('zikrs');toast('Zikr enregistré','Commencer',()=>choose(z.k))}
async function gotSound(k){delete cut[k];try{await loadMine(k)}catch(e){await tx('readwrite',s=>s.delete('son-'+k));recKeys.delete('son-'+k);delete recs['son-'+k];throw e}setCfg({[MINE[k][1]]:'mine'});safe(snd[k]);toast('Ton son est prêt')}
const redraw=()=>{if(view==='editeur')vEdit();else if(view==='reglages')show(view)};
async function record(id,k){if(recd){recd.m.stop();return}
 let st;try{st=await navigator.mediaDevices.getUserMedia({audio:k?{echoCancellation:false,noiseSuppression:false,autoGainControl:false}:true})}catch{toast('Micro indisponible ici. Choisis plutôt un fichier audio.');return}
 try{const m=new MediaRecorder(st),ch=[];recd={m,id};m.ondataavailable=e=>ch.push(e.data);
 m.onstop=async()=>{st.getTracks().forEach(t=>t.stop());recd=null;try{await saveRec(id,new Blob(ch,{type:m.mimeType}));if(k)await gotSound(k);else if(cfg().voice!=='rec')toast('Voix enregistrée','L’utiliser',()=>setCfg({voice:'rec',lastVoice:'rec'}))}catch{toast(k?'Aucun son entendu. Recommence plus près du micro.':'L’enregistrement n’a pas pu être gardé')}redraw()};
 m.start();setTimeout(()=>{if(recd?.m===m)m.stop()},k?6000:20000);redraw()}catch{st.getTracks().forEach(t=>t.stop());recd=null;toast('Enregistrement impossible sur cet appareil')}}

/* ---------- Partage : texte lisible, réimportable ---------- */
const line=s=>String(s||'').replace(/[|\n\r]+/g,' ').trim();
const toText=z=>[`Zikr : ${line(z.name)}`,...z.steps.map(s=>`${s.n} × ${[s.ph,s.ar,s.tr].map(line).join(' | ').replace(/[ |]+$/,'')}`),`Séries : ${z.rep}`].join('\n');
function fromText(t){const z={name:'',rep:1,steps:[]};for(const l of t.split(/\r?\n/)){let m;
 if(m=l.match(/^\s*(\d+)\s*[×x*]\s*(.+)$/i)){let[ph='',ar='',tr='']=m[2].split('|').map(s=>s.trim());if(!ar&&/[\u0600-\u06ff]/.test(ph)){ar=ph;ph=''}if(ph||ar)z.steps.push({id:uid(),n:int(m[1],1,1e5),ph:ph.slice(0,600),ar:ar.slice(0,600),tr:tr.slice(0,300)})}
 else if(m=l.match(/^\s*zikr\s*:\s*(.+)$/i))z.name=m[1].trim().slice(0,80);else if(m=l.match(/^\s*séries\s*:\s*(\d+)/i))z.rep=int(m[1],1,1000)}
 return z.steps.length?z:null}
const allFrom=t=>t.split(/(?=^\s*zikr\s*:)/im).map(fromText).filter(Boolean);
function dialog(h){const d=$('#dlg');d.innerHTML=`<form method="dialog">${h}</form>`;d.showModal()}

/* ---------- Suivi ---------- */
function byDay(){const o={};for(const d of Object.values(items()))if(d.t==='d')for(const k in d.z)o[d.date]=(o[d.date]||0)+d.z[k].n;return o}
function vSuivi(){const o=byDay(),t=o[day()]||0,goal=cfg().goal,D=[],now=new Date();
 for(let i=13;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-i);D.push({d,k:day(d),n:o[day(d)]||0})}
 const max=Math.max(1,...D.map(x=>x.n)),by={};let all=0,streak=0;
 for(const d of Object.values(items()))if(d.t==='d')for(const k in d.z){const e=by[k]=by[k]||{name:'',n:0,done:0};e.name=items()[k]?.name||d.z[k].name;e.n+=d.z[k].n;e.done+=d.z[k].done;all+=d.z[k].n}
 for(let i=t?0:1;;i++){if(o[day(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i))])streak++;else break}
 const R=Object.values(by).filter(x=>x.n).sort((a,b)=>b.n-a.n);
 $('#suivi').innerHTML=`<div class="in"><h1>Suivi</h1><section class="card set"><div class="row sp" style="align-items:flex-end"><div><div class="big">${t.toLocaleString('fr-FR')}</div><p>${t>1?'grains':'grain'} aujourd’hui${goal?`, objectif ${goal.toLocaleString('fr-FR')}`:''}</p></div><p class="mut">${streak?`${pl(streak,'jour')} de suite`:'Ta série de jours commence au premier grain'}<br>${pl(all,'grain')} en tout</p></div>
 ${goal?`<div class="meter"><i style="width:${Math.min(100,t/goal*100)}%"></i></div>`:''}<label class="f">Objectif par jour (0 pour aucun)<input type="number" id="goal" min="0" max="1000000" inputmode="numeric" value="${goal}"></label></section>
 <section class="card set"><h2>14 derniers jours</h2><div class="days">${D.map((x,i)=>`<div class="${i===13?'now':''}" title="${esc(x.d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}))} : ${x.n}"><i style="height:${x.n/max*78}%"></i><span>${x.d.getDate()}</span></div>`).join('')}</div></section>
 <section class="card set"><h2>Par zikr</h2>${R.length?R.map(x=>`<div class="hz"><span>${esc(x.name)}</span><span class="mut">${x.n.toLocaleString('fr-FR')}, terminé ${x.done} fois</span><div class="meter"><i style="width:${x.n/R[0].n*100}%"></i></div></div>`).join(''):'<p class="mut">Tes totaux apparaîtront ici dès que tu auras compté.</p>'}</section></div>`}

/* ---------- Réglages ---------- */
const seg=(k,o)=>`<div class="seg">${o.map(([v,l])=>`<button data-a="cfg" data-c="${k}" data-v="${v}" aria-pressed="${String(cfg()[k])===String(v)}">${l}</button>`).join('')}</div>`;
const opt=(t,h,c)=>`<div class="opt"><div>${t}${h?`<p class="mut">${h}</p>`:''}</div>${c}</div>`;
const sw=(k,l)=>`<input type="checkbox" class="sw" id="s-${k}" data-s="${k}" aria-label="${l}" ${cfg()[k]?'checked':''}>`;
let dl=window.claude?null:{async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}};
function vRegl(){const c=cfg(),vs=voices(c.vlang),hasV=!!ss||!!tts;
 $('#reglages').innerHTML=`<div class="in"><h1>Réglages</h1>
 <section class="card set"><h2>Les grains</h2><div class="mats">${Object.entries(MAT).map(([k,m])=>`<button data-a="cfg" data-c="mat" data-v="${k}" aria-pressed="${c.mat===k}"><canvas data-m="${k}"></canvas>${m[0]}</button>`).join('')}</div></section>
 <section class="card set"><h2>Texte et affichage</h2>${opt('Texte du zikr','',seg('text',[['ar','Arabe'],['ph','Phonétique'],['both','Les deux']]))}${opt('Montrer la traduction','',sw('trans','Montrer la traduction'))}${opt('Ambiance','',seg('theme',[['auto','Automatique'],['light','Claire'],['dark','Sombre']]))}</section>
 <section class="card set"><h2>Comptage</h2>${opt('Mes zikrs','',seg('dirZ',[['up','1, 2, 3…'],['down','10, 9, 8…']]))}${opt('Chapelet libre','',seg('dirF',[['up','1, 2, 3…'],['down','10, 9, 8…']]))}${opt('Son avant la fin','Un petit son prévient quand il reste ce nombre de grains.',seg('alert',[[0,'Aucun'],[3,'3'],[5,'5'],[10,'10']]))}
 <label class="f"><span>Rythme du mode auto : <span id="o-tempo">${c.tempo.toLocaleString('fr-FR')}</span> s par grain</span><input type="range" id="tempo" data-r="tempo" min="0.8" max="10" step="0.1" value="${c.tempo}"></label></section>
 <section class="card set"><h2>Voix</h2>${opt('La voix dit',hasV?'':'Cet appareil ne propose pas de voix. Ta voix enregistrée fonctionne.',seg('voice',[['off','Rien'],['num','Les nombres'],['txt','Le zikr'],['rec','Ma voix']]))}${opt('Annoncer chaque étape','Dire le texte au début de l’étape.',sw('announce','Annoncer chaque étape'))}${opt('Nombres en','',seg('vlang',[['fr','Français'],['ar','Arabe']]))}
 ${vs.length>1?`<label class="f">Choix de la voix<select id="voiceURI"><option value="">Automatique</option>${vs.map(v=>`<option value="${esc(v.voiceURI)}" ${v.voiceURI===store.voiceURI?'selected':''}>${esc(v.name)}</option>`).join('')}</select></label>`:c.vlang==='ar'&&!vs.length?'<p class="mut">Aucune voix arabe trouvée sur cet appareil. Tu peux en installer une dans ses réglages de synthèse vocale.</p>':''}
 <label class="f"><span>Vitesse de la voix : <span id="o-vrate">${c.vrate.toLocaleString('fr-FR')}</span></span><input type="range" id="vrate" data-r="vrate" min="0.6" max="1.8" step="0.1" value="${c.vrate}"></label><div><button class="btn" data-a="testv">${ico('play')}Écouter la voix</button></div></section>
 <section class="card set"><h2>Sons et vibrations</h2>${opt('Son à chaque grain','',sw('tick','Son à chaque grain'))}${opt('Son des perles','Touche un nom pour l’écouter.',seg('bead',[...Object.entries(PERLES).map(([k,v])=>[k,v[0]]),...(recKeys.has('son-tick')?[['mine','Mon son']]:[])]))}${opt('Vibration à chaque grain',navigator.vibrate?'':'Cet appareil ne permet pas la vibration.',sw('vibBead','Vibration à chaque grain'))}${opt('Vibration avant la fin et en fin d’étape','',sw('vibEnd','Vibration avant la fin et en fin d’étape'))}
 <label class="f"><span>Volume : <span id="o-vol">${Math.round(c.vol*100)}</span> %</span><input type="range" id="vol" data-r="vol" min="0" max="1" step="0.05" value="${c.vol}"></label><div class="row"><button class="btn" data-a="snd" data-n="near">Son avant la fin</button><button class="btn" data-a="snd" data-n="step">Fin d’étape</button><button class="btn" data-a="snd" data-n="end">Fin du zikr</button></div></section>
 <section class="card set"><h2>Mes propres sons</h2><p class="mut">Enregistre le bruit de ton vrai chapelet, ou choisis un fichier audio. Le silence du début est coupé.</p>${Object.entries(MINE).map(([k,m])=>{const id='son-'+k,h=recKeys.has(id),on=recd?.id===id;return`<div style="display:grid;gap:8px"><p style="font-weight:500">${m[0]}</p><div class="row"><button class="btn${on?' go':''}" data-a="sndrec" data-n="${k}">${ico('mic')}${on?'Arrêter':h?'Refaire':'Enregistrer'}</button><label class="btn" style="cursor:pointer">Fichier<input type="file" accept="audio/*" data-snd="${k}" hidden></label>${h?`<button class="ic" data-a="sndhear" data-n="${k}" aria-label="Écouter mon son">${ico('play')}</button><button class="ic" data-a="snddel" data-n="${k}" aria-label="Effacer mon son">${ico('bin')}</button>`:''}</div>${h&&k!=='tick'?seg(m[1],[['base','Son de base'],['mine','Mon son']]):''}</div>`}).join('')}</section>
 <section class="card set"><h2>Rappels chaque jour</h2><p class="mut">Les rappels passent par l’agenda de ton téléphone : ils sonnent même quand l’application est fermée. Pour en retirer un, supprime-le dans l’agenda.</p>${c.rem.map((t,i)=>`<div class="row"><input type="time" id="rem-${i}" data-t="${i}" value="${esc(t)}" aria-label="Heure du rappel ${i+1}" style="width:150px"><button class="ic" data-a="remdel" data-n="${i}" aria-label="Retirer ce rappel">${ico('bin')}</button></div>`).join('')}<div class="row"><button class="btn" data-a="remadd">${ico('plus')}Ajouter une heure</button>${dl&&c.rem.length?'<button class="btn go" data-a="ics">Mettre dans mon agenda</button>':''}</div>${dl?'':'<p class="mut">L’ajout à l’agenda n’est pas disponible dans cet affichage.</p>'}</section>
 <section class="card set"><h2>Tes données</h2><p>${synced?'Tes zikrs et ton suivi sont enregistrés dans ton compte et te suivent sur tes appareils.':'Tes zikrs et ton suivi sont enregistrés sur cet appareil.'} Tes enregistrements restent sur l’appareil où tu les as faits.</p>${zikrs().length?'<div><button class="btn" data-a="shareall">Copier tous mes zikrs</button></div>':''}<claude-share></claude-share></section></div>`;
 document.querySelectorAll('[data-m]').forEach(x=>strip(x,x.dataset.m,1))}
async function ics(){const z=n=>String(n).padStart(2,'0'),d=new Date(),D=day(d).replace(/-/g,''),st=d.toISOString().replace(/[-:]|\.\d+/g,'');
 const t=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mon chapelet//FR',...cfg().rem.flatMap(h=>{const[a,b]=h.split(':');return['BEGIN:VEVENT',`UID:${uid()}${uid()}@chapelet`,`DTSTAMP:${st}`,`DTSTART:${D}T${z(a)}${z(b)}00`,'DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Zikr','TRANSP:TRANSPARENT','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Zikr','TRIGGER:PT0M','END:VALARM','END:VEVENT']}),'END:VCALENDAR',''].join('\r\n');
 try{await dl.save({filename:'rappels-zikr.ics',data:new Blob([t],{type:'text/calendar'})});toast('Ouvre le fichier pour l’ajouter à ton agenda')}catch{toast('Le fichier n’a pas été enregistré')}}

/* ---------- Navigation et actions ---------- */
let view='chapelet',tt=0;
const V={chapelet(){lastTxt=null;paint();layout();aim(true)},zikrs:vZikrs,editeur:vEdit,suivi:vSuivi,reglages:vRegl};
function show(v){if(v!=='chapelet'){stopAuto();hush()}if(v==='editeur'&&!draft)v='zikrs';view=v;const y=$('#'+v).scrollTop;document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!==v);
 document.querySelectorAll('nav button').forEach(b=>b.dataset.go===(v==='editeur'?'zikrs':v)?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));V[v]();$('#'+v).scrollTop=y}
function toast(t,act,fn){const e=$('#toast');clearTimeout(tt);e.textContent=t;e.style.paddingRight=act?'':'20px';if(act){const b=document.createElement('button');b.textContent=act;b.onclick=()=>{e.hidden=true;fn()};e.append(b)}e.hidden=false;tt=setTimeout(()=>e.hidden=true,5500)}
function theme(){const m=cfg().theme;m==='auto'?delete document.documentElement.dataset.mode:document.documentElement.dataset.mode=m;colors()}
const sIdx=e=>+e.closest('[data-i]').dataset.i;
const A={
 new(){openEdit()},edit(b){openEdit(items()[b.dataset.k])},pick(b){choose(b.dataset.k)},save:saveZ,
 cancel(){draft=null;keep();show('zikrs')},
 del(b){const z=items()[b.dataset.k],p=prog();if(p.cur===z.k)put({...p,cur:'free'});put({...z,del:true});show('zikrs');toast('Zikr supprimé','Annuler',()=>{put({...z,del:false});show('zikrs')})},
 target(b){setTarget(+b.dataset.n);show('zikrs')},
 share(b){dialog(`<h2>Partager ce zikr</h2><p>Copie ce texte et envoie-le. Il se lit tel quel, et on peut le coller dans Importer.</p><textarea id="sh" rows="7" readonly>${esc(toText(items()[b.dataset.k]))}</textarea><div class="row"><button class="btn go" type="button" data-a="copy">Copier</button><button class="btn">Fermer</button></div>`)},
 shareall(){dialog(`<h2>Copier tous mes zikrs</h2><p>Garde ce texte en sauvegarde, ou colle-le dans Importer sur un autre appareil.</p><textarea id="sh" rows="9" readonly>${esc(zikrs().map(toText).join('\n\n'))}</textarea><div class="row"><button class="btn go" type="button" data-a="copy">Copier</button><button class="btn">Fermer</button></div>`)},
 async copy(){try{await navigator.clipboard.writeText($('#sh').value);$('#dlg').close();toast('Zikr copié')}catch{$('#sh').select();toast('Sélectionné : copie-le avec ton clavier ou le menu')}},
 import(){dialog(`<h2>Importer un zikr</h2><p>Colle le texte reçu, ou écris une étape par ligne.</p><textarea id="im" rows="7" placeholder="Zikr : Zikr du soir&#10;10 × Alhamdulillah&#10;11 × Astaghfirullah"></textarea><p id="im-err" role="alert" style="color:var(--act);font-weight:600" hidden>Aucune étape trouvée. Écris par exemple : 10 × Alhamdulillah</p><div class="row"><button class="btn go" type="button" data-a="doimport">Importer</button><button class="btn">Annuler</button></div>`)},
 doimport(){const L=allFrom($('#im').value);if(!L.length){$('#im-err').hidden=false;return}L.forEach((z,i)=>put({...z,k:'z-'+uid(),t:'z',name:z.name||z.steps[0].ph||z.steps[0].ar,at:Date.now()+i}));$('#dlg').close();show('zikrs');toast(L.length>1?L.length+' zikrs importés':'Zikr importé')},
 add(){const s=blank();draft.steps.push(s);keep();vEdit();$('#ph-'+s.id).focus()},
 rm(b){const i=sIdx(b),s=draft.steps.splice(i,1)[0],d=draft;keep();vEdit();toast('Étape supprimée','Annuler',()=>{if(draft===d){d.steps.splice(i,0,s);keep();vEdit()}})},
 up(b){const i=sIdx(b);draft.steps.splice(i-1,0,draft.steps.splice(i,1)[0]);keep();vEdit()},down(b){const i=sIdx(b);draft.steps.splice(i+1,0,draft.steps.splice(i,1)[0]);keep();vEdit()},
 less(b){bump(b,-1)},more(b){bump(b,1)},
 rec(b){safe(()=>audio());record(draft.steps[sIdx(b)].id)},hear(b){sayRec(draft.steps[sIdx(b)])},async norec(b){const id=draft.steps[sIdx(b)].id;try{await tx('readwrite',s=>s.delete(id))}catch{}recKeys.delete(id);delete recs[id];vEdit()},
 cfg(b){const k=b.dataset.c;let v=b.dataset.v;if(k==='alert')v=+v;setCfg({[k]:v,...(k==='voice'&&v!=='off'?{lastVoice:v}:{})});if(k==='bead')safe(snd.tick);if(k==='nearS')safe(snd.near);if(k==='stepS')safe(snd.step);if(k==='theme')theme();show('reglages')},
 testv(){sayNum(3)},
 sndrec(b){safe(()=>audio());record('son-'+b.dataset.n,b.dataset.n)},
 async sndhear(b){try{const n=audio().createBufferSource();n.buffer=await loadMine(b.dataset.n);n.connect(master);n.start()}catch{toast('Ce son ne peut pas être lu')}},
 async snddel(b){const k=b.dataset.n,id='son-'+k,c=MINE[k][1];try{await tx('readwrite',s=>s.delete(id))}catch{}recKeys.delete(id);delete recs[id];delete cut[k];if(cfg()[c]==='mine')setCfg({[c]:k==='tick'?'nacre':'base'});show('reglages')},snd(b){safe(snd[b.dataset.n])},
 remadd(){setCfg({rem:[...cfg().rem,'12:00']});show('reglages')},remdel(b){setCfg({rem:cfg().rem.filter((_,i)=>i!==+b.dataset.n)});show('reglages')},ics};
function setTarget(n){const g=prog();setCfg({target:n});put({...g,p:{...g.p,free:0}})}
function bump(b,d){const i=sIdx(b),s=draft.steps[i];s.n=int((+s.n||0)+d,1,1e5);$('#n-'+s.id).value=s.n;keep()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-go]');if(!b||b.disabled)return;if(b.dataset.go){show(b.dataset.go);return}A[b.dataset.a](b)});
document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='z-name')draft.name=t.value;else if(t.id==='z-rep')draft.rep=t.value;else if(t.dataset.f)draft.steps[sIdx(t)][t.dataset.f]=t.value;
 else if(t.dataset.r){const k=t.dataset.r;setCfg({[k]:+t.value});$('#o-'+k).textContent=k==='vol'?Math.round(t.value*100):(+t.value).toLocaleString('fr-FR');return}else return;keep()});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset.s)setCfg({[t.dataset.s]:t.checked});else if(t.id==='target'){setTarget(t.value?int(t.value,1,1e5):0);show('zikrs')}
 else if(t.id==='goal'){setCfg({goal:int(t.value||0,0,1e6)});show('suivi')}else if(t.id==='voiceURI'){store.voiceURI=t.value;saveLS();sayNum(3)}
 else if(t.dataset.t&&t.value){const r=[...cfg().rem];r[+t.dataset.t]=t.value;setCfg({rem:r})}
 else if(t.dataset.snd&&t.files[0]){const k=t.dataset.snd;if(t.files[0].size>5e6)return toast('Fichier trop lourd : 5 Mo au maximum');try{await saveRec('son-'+k,t.files[0]);await gotSound(k)}catch{toast('Ce fichier audio ne peut pas être lu')}redraw()}
 else if('up'in t.dataset&&t.files[0]){const id=draft.steps[sIdx(t)].id;if(t.files[0].size>5e6)return toast('Fichier trop lourd : 5 Mo au maximum');try{await saveRec(id,t.files[0]);toast('Voix ajoutée')}catch{toast('Ce fichier audio ne peut pas être lu')}if(view==='editeur')vEdit()}});
$('#undo').onclick=undo;$('#reset').onclick=()=>reset();$('#auto').onclick=()=>{if(auto){stopAuto();hush()}else if(here().done)reset(false);else startAuto()};
$('#name').onclick=()=>show('zikrs');
$('#lang').onclick=()=>{const o=['ph','ar','both'];setCfg({text:o[(o.indexOf(cfg().text)+1)%3]});paint()};
$('#qvoice').onclick=()=>{const c=cfg();if(c.voice!=='off')hush();setCfg({voice:c.voice==='off'?c.lastVoice:'off'});paint();toast(cfg().voice==='off'?'Voix coupée':'Voix activée')};
$('#qvib').onclick=()=>{setCfg({vibBead:!cfg().vibBead});paint();if(cfg().vibBead)vib(30);toast(cfg().vibBead?'Vibration activée':'Vibration désactivée')};
document.addEventListener('keydown',e=>{if(view!=='chapelet'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('dialog'))return;
 if(e.key==='ArrowDown'){e.preventDefault();$('#stage').click()}else if(e.key==='Backspace'){e.preventDefault();undo()}else if((e.key===' '||e.key==='Enter')&&!e.target.closest('button')){e.preventDefault();$('#stage').click()}});
const ro=new ResizeObserver(()=>{if(view==='chapelet'){layout();aim(true)}});ro.observe($('#stage'));
const re=()=>{colors();if(view==='chapelet')run()};
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',re);
const mo=new MutationObserver(re);mo.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
ss?.addEventListener?.('voiceschanged',()=>{if(view==='reglages'&&!document.activeElement?.matches('select,input'))show(view)});
document.fonts?.ready.then(()=>{if(view==='chapelet'){layout();aim(true)}});
if(window.claude?.use){claude.use('tts').then(t=>tts=t).catch(()=>{});claude.use('downloads').then(d=>{dl=d;if(view==='reglages')show(view)}).catch(()=>{})}
window.claude?.hot?.snapshot?.(()=>({draft}));
const boot=d=>{draft=d?.draft||store.draft||null;theme();show(draft?'editeur':'chapelet');connect()};
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}
