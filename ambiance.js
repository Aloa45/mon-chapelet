/* Ambiance : sons relaxants et Coran, par-dessus le chapelet. Chargé après app.js, dont il utilise les fonctions. */
const SOUR=`1|Al-Fatihah|الفاتحة
6|Al-An'am|الأنعام
8|Al-Anfal|الأنفال
12|Yusuf|يوسف
13|Ar-Ra'd|الرعد
14|Ibrahim|إبراهيم
15|Al-Hijr|الحجر
17|Al-Isra|الإسراء
18|Al-Kahf|الكهف
19|Maryam|مريم
20|Ta-Ha|طه
21|Al-Anbiya'|الأنبياء
22|Al-Hajj|الحج
25|Al-Furqan|الفرقان
29|Al-'Ankabut|العنكبوت
30|Ar-Rum|الروم
31|Luqman|لقمان
32|As-Sajdah|السجدة
34|Saba'|سبأ
35|Fatir|فاطر
36|Ya-Sin|يس
37|As-Saffat|الصافات
38|Sad|ص
39|Az-Zumar|الزمر
40|Ghafir|غافر
41|Fussilat|فصلت
42|Ash-Shura|الشورى
43|Az-Zukhruf|الزخرف
44|Ad-Dukhan|الدّخان
45|Al-Jathiya|الجاثية
46|Al-Ahqaf|الأحقاف
47|Muhammad|محمد
49|Al-Hujurat|الحجرات
50|Qaf|ق
51|Az-Zariyat|الذاريات
52|At-Tur|الطور
53|An-Najm|النجم
54|Al-Qamar|القمر
55|Ar-Rahman|الرحمن
56|Al-Waqi'ah|الواقعة
57|Al-Hadid|الحديد
61|As-Saff|الصف
63|Al-Munafiqun|المنافقون
67|Al-Mulk|الملك
68|Al-Qalam|القلم
69|Al-Haqqah|الحاقة
70|Al-Ma'arij|المعارج
71|Nuh|نوح
72|Al-Jinn|الجن
73|Al-Muzzammil|المزمل
74|Al-Muddaththir|المدثر
75|Al-Qiyamah|القيامة
76|Al-Insan|الإنسان
77|Al-Mursalat|المرسلات
78|An-Naba'|النبأ
79|An-Nazi'at|النازعات
80|Abasa|عبس
81|At-Takwir|التكوير
82|Al-Infitar|الإنفطار
83|Al-Mutaffifin|المطففين
84|Al-Inshiqaq|الإنشقاق
85|Al-Buruj|البروج
86|At-Tariq|الطارق
87|Al-A'la|الأعلى
88|Al-Ghashiyah|الغاشية
89|Al-Fajr|الفجر
90|Al-Balad|البلد
91|Ash-Shams|الشمس
92|Al-Lail|الليل
93|Ad-Duha|الضحى
94|Ash-Sharh|الشرح
95|At-Tin|التين
96|Al-'Alaq|العلق
97|Al-Qadr|القدر
98|Al-Baiyinah|البينة
99|Az-Zalzalah|الزلزلة
100|Al-'Adiyat|العاديات
101|Al-Qari'ah|القارعة
102|At-Takathur|التكاثر
103|Al-'Asr|العصر
104|Al-Humazah|الهمزة
105|Al-Fil|الفيل
106|Quraish|قريش
107|Al-Ma'un|الماعون
108|Al-Kauthar|الكوثر
109|Al-Kafirun|الكافرون
110|An-Nasr|النصر
111|Al-Masad|المسد
112|Al-Ikhlas|الإخلاص
113|Al-Falaq|الفلق
114|An-Nas|الناس`.split('\n').map(x=>x.split('|')).map(([n,f,a])=>({n:+n,f,a}));

/* ---------- Mélange : pluie, oiseaux, feu, ondes binaurales ---------- */
const NAT={pluie:['Pluie','Sur les feuilles, au petit matin','rain'],oiseaux:['Oiseaux','Forêt au printemps','bird'],feu:['Feu de cheminée','Bois qui crépite','fire'],bin:['Sons binauraux','À écouter avec un casque','wave']};
const OND={sommeil:['Sommeil',2.5],meditation:['Méditation',6],detente:['Détente',10]};
const lanes={},pistes={};let bus=null,fin=0,minT=0;
const ambOn=()=>Object.keys(NAT).filter(k=>lanes[k]);
/* sur iPhone, le bouton silencieux couperait ces sons sans cette ligne */
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}};
/* longs enregistrements de terrain (sons/*.mp3), lus au fil de l’eau : rien n’est chargé d’avance */
const SONS={pluie:20975565,oiseaux:25083861,feu:26060205},CS='sons-1',fichier=k=>new URL('sons/'+k+'.mp3',document.baseURI).href;let gardes=new Set(),sdl=null,sP=0;
async function listerSons(){try{if(window.caches)gardes=new Set((await(await caches.open(CS)).keys()).map(r=>r.url.match(/(\w+)\.mp3/)[1]))}catch{}majAmb()}
/* une piste par son, branchée une seule fois sur le mélangeur */
function piste(k){if(pistes[k])return pistes[k];const e=new Audio();e.loop=true;e.preload='auto';const p=pistes[k]={e,n:audio().createMediaElementSource(e)};return p}
async function joue(k,l){const{e,n}=piste(k);n.disconnect();n.connect(l.g);l.e=e;
 if(!e.src||e.error){let u=fichier(k);if(gardes.has(k))try{const r=await(await caches.open(CS)).match(u);if(r)u=URL.createObjectURL(await r.blob())}catch{}
  e.src=u;/* départ à un endroit différent à chaque fois */e.addEventListener('loadedmetadata',()=>{if(isFinite(e.duration))e.currentTime=Math.random()*e.duration*.9},{once:true})}
 await e.play()}
async function garderSons(){if(sdl){sdl.abort();return}if(!window.caches)return toast('Cet appareil ne permet pas de garder les sons');sdl=new AbortController();sP=0;majAmb();
 try{const c=await caches.open(CS),L=Object.keys(SONS).filter(k=>!gardes.has(k)),tot=L.reduce((a,k)=>a+SONS[k],0);let fait=0;
  for(const k of L){const r=await fetch(fichier(k),{signal:sdl.signal});if(!r.ok)throw Error(r.status);const rd=r.body.getReader(),P=[];let n=0;
   for(;;){const{done,value}=await rd.read();if(done)break;P.push(value);n+=value.length;const p=Math.min(99,Math.floor((fait+n)/tot*100));if(p!==sP){sP=p;const b=$('#s-dl');if(b)b.textContent=`Annuler (${p} %)`}}
   if(n!==SONS[k])throw Error('incomplet');fait+=n;await c.put(fichier(k),new Response(new Blob(P,{type:'audio/mpeg'}),{headers:{'content-type':'audio/mpeg'}}));gardes.add(k)}
  toast('Les trois sons sont gardés : ils marchent sans internet')}
 catch(e){if(e.name!=='AbortError')toast(e.name==='QuotaExceededError'?'Plus assez de place sur cet appareil':'Le téléchargement n’a pas abouti. Réessaie avec une bonne connexion')}
 sdl=null;majAmb()}
function ondes(sortie){const a=audio(),t=a.currentTime,G=[],osc=(f,g,vers)=>{const o=a.createOscillator(),v=a.createGain();o.frequency.value=f;v.gain.value=g;o.connect(v).connect(vers);o.start(t);G.push(o);return o};
 const m=a.createChannelMerger(2),g=a.createGain(),d=a.createGain(),o=a.createGain();g.connect(m,0,0);d.connect(m,0,1);o.gain.value=1;m.connect(o).connect(sortie);
 const b=(OND[cfg().onde]||OND.meditation)[1],P=[[144,.34],[216,.17],[288,.07]].map(([f,v])=>{osc(f-b/2,v,g);return[osc(f+b/2,v,d),f]});
 /* respiration lente du son, environ six par minute */
 osc(.1,.16,o.gain);osc(72,.12,g);osc(72,.12,d);
 return{stop:x=>G.forEach(n=>{try{n.stop(x)}catch{}}),onde(b2){P.forEach(([x,f])=>x.frequency.setTargetAtTime(f-b/2+b2,audio().currentTime,.6))}}}
const niveau=(k,v)=>v*v*{bin:.5,pluie:4,oiseaux:5,feu:5}[k];
async function lane(k,on){
 if(!on){const l=lanes[k];delete lanes[k];if(l?.g){const t=ac.currentTime;l.g.gain.cancelScheduledValues(t);l.g.gain.setTargetAtTime(0,t,.35);l.src?.stop(t+2.2);if(l.e)setTimeout(()=>{if(!lanes[k])l.e.pause()},2000)}return}
 if(lanes[k])return;const a=audio(),l=lanes[k]={};session('playback');
 try{if(!bus){bus=a.createDynamicsCompressor();bus.threshold.value=-9;bus.ratio.value=6;bus.attack.value=.004;bus.release.value=.3;bus.connect(a.destination)}
  l.g=a.createGain();l.g.gain.value=0;l.g.connect(bus);
  if(k==='bin')l.src=ondes(l.g);else{l.attend=true;majAmb();await joue(k,l);l.attend=false;if(lanes[k]!==l)return}
  l.g.gain.cancelScheduledValues(0);l.g.gain.setTargetAtTime(niveau(k,cfg().amb[k]),a.currentTime,.8)
 }catch(e){if(lanes[k]===l)delete lanes[k];if(e.name!=='AbortError')toast(navigator.onLine?'Ce son ne se charge pas pour le moment':'Pas d’internet : garde d’abord les sons sur ton téléphone')}
 majAmb()}
const memo=()=>setCfg({mix:ambOn()});

/* ---------- Coran ---------- */
const CDN='https://cdn.mp3quran.net/audio/hazza-balushi/r1/',url=n=>CDN+String(n).padStart(3,'0')+'.mp3',CAISSE='coran-1';
const enLigne=!window.claude,qa=enLigne?new Audio():null;let gardees=new Set(),dlN=0,dlP=0,dlA=null,qBlob='',qVoulu=false,qCharge=0;
const qs=()=>store.q&&SOUR.some(s=>s.n===store.q.n)?store.q:{n:1,t:0},sour=n=>SOUR.find(s=>s.n===n);
const qJoue=()=>!!qa&&qVoulu;window.coranJoue=()=>qJoue()&&cfg().qquiet;
const mmss=s=>{if(!isFinite(s))return'–:–';s|=0;const h=s/3600|0,m=(s%3600)/60|0,x=String(s%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${x}`:`${m}:${x}`};
async function caisse(){return window.caches?caches.open(CAISSE):null}
async function lister(){try{const c=await caisse();if(c)gardees=new Set((await c.keys()).map(r=>+r.url.match(/(\d+)\.mp3/)[1]))}catch{}majAmb()}
let qSrc=0;
async function charge(n,t){const j=++qCharge;qSrc=0;store.q={n,t};saveLS();let u=url(n);
 if(gardees.has(n))try{const r=await(await caisse()).match(url(n));if(r){const b=await r.blob();if(j!==qCharge)return false;u=URL.createObjectURL(b)}}catch{}
 if(j!==qCharge)return false;if(qBlob)URL.revokeObjectURL(qBlob);qBlob=u.startsWith('blob:')?u:'';qa.src=u;qa.volume=cfg().qvol;qSrc=n;
 if(t)qa.addEventListener('loadedmetadata',()=>{if(j===qCharge)qa.currentTime=t},{once:true});return true}
async function qPlay(n,t){if(!qa)return;const q=qs();n=n||q.n;if(cfg().qquiet)hush();session('playback');qVoulu=true;majAmb();
 try{if(qSrc!==n||t!==undefined){if(!gardees.has(n)){/* le geste de l’utilisateur doit lancer la lecture tout de suite */}if(!await charge(n,t??(n===q.n?q.t:0)))return}
  await qa.play();titre()}catch(e){if(e.name==='AbortError')return;qVoulu=false;majAmb();toast(e.name==='NotAllowedError'?'Touche encore Lecture pour écouter':navigator.onLine?'Cette sourate ne se charge pas pour le moment':'Pas d’internet : choisis une sourate gardée sur ton téléphone')}}
function qPause(){qVoulu=false;if(qa)qa.pause();garde();majAmb()}
function garde(){if(qa&&qSrc&&qa.currentTime>0&&!qa.ended){store.q={n:qSrc,t:Math.floor(qa.currentTime)};saveLS()}}
function qSaut(d){const L=!navigator.onLine&&gardees.size?SOUR.filter(s=>gardees.has(s.n)):SOUR,n=qs().n;let i=L.findIndex(s=>s.n===n);if(i<0)i=d>0?L.findIndex(s=>s.n>n)-1:L.length;
 const s=L[(i+d+L.length)%L.length].n;if(qVoulu)qPlay(s,0);else{store.q={n:s,t:0};saveLS();qSrc=0;qa.removeAttribute('src');majAmb()}}
function titre(){const m=navigator.mediaSession;if(!m||!window.MediaMetadata)return;const s=sour(qs().n);m.metadata=new MediaMetadata({title:'Sourate '+s.f,artist:'Hazza Al Balushi',album:'Mon chapelet',artwork:[{src:'icon-512.png',sizes:'512x512',type:'image/png'}]});
 const h={play:()=>qPlay(),pause:qPause,previoustrack:()=>qSaut(-1),nexttrack:()=>qSaut(1)};for(const k in h)try{m.setActionHandler(k,h[k])}catch{}}
if(qa){qa.preload='auto';let der=0;
 qa.ontimeupdate=()=>{const n=Date.now();if(n-der>5000){der=n;garde()}temps()};
 qa.ondurationchange=temps;qa.onplaying=qa.onwaiting=()=>majAmb();
 qa.onpause=()=>{if(!qa.ended&&qVoulu&&!qa.seeking&&qa.readyState>2){qVoulu=false;garde();majAmb()}};
 qa.onended=()=>{const m=cfg().qrep;if(m==='une')return qPlay(qs().n,0);if(m==='stop'){qVoulu=false;store.q={n:qs().n,t:0};qSrc=0;saveLS();return majAmb()}qSaut(1)};
 addEventListener('pagehide',garde);lister()}
function temps(){if(view!=='ambiance'||!$('#q-pos'))return;const q=qs(),d=qSrc===q.n?qa.duration:NaN,t=qSrc===q.n&&qa.currentTime?qa.currentTime:q.t;$('#q-t').textContent=mmss(t);$('#q-d').textContent=mmss(d);const r=$('#q-pos');r.disabled=!isFinite(d);if(!r.dataset.pris){r.max=isFinite(d)?d:1;r.value=isFinite(d)?t:0}}
async function telecharge(n){if(dlN)return toast('Un téléchargement est déjà en cours');const c=await caisse().catch(()=>null);if(!c)return toast('Cet appareil ne permet pas de garder les sourates');
 dlN=n;dlP=0;dlA=new AbortController();majAmb();
 try{const r=await fetch(url(n),{signal:dlA.signal});if(!r.ok)throw Error(r.status);const tot=+r.headers.get('content-length'),rd=r.body.getReader(),P=[];let k=0;
  for(;;){const{done,value}=await rd.read();if(done)break;P.push(value);k+=value.length;const p=tot?Math.floor(k/tot*100):0;if(p!==dlP){dlP=p;const e=$('#q-dl');if(e)e.lastChild.textContent=`Annuler (${p} %)`}}
  if(tot&&k!==tot)throw Error('incomplet');await c.put(url(n),new Response(new Blob(P,{type:'audio/mpeg'}),{headers:{'content-type':'audio/mpeg'}}));gardees.add(n);toast(`${sour(n).f} : gardée, tu peux l’écouter sans internet`)}
 catch(e){if(e.name!=='AbortError')toast(e.name==='QuotaExceededError'?'Plus assez de place sur cet appareil':'Le téléchargement n’a pas abouti. Réessaie avec une bonne connexion')}
 dlN=0;dlA=null;majAmb()}

/* ---------- Écran ---------- */
function vAmb(){const c=cfg(),q=qs(),s=sour(q.n),jo=qJoue(),on=ambOn(),g=gardees.has(q.n);
 $('#ambiance').innerHTML=`<div class="in"><div class="row sp"><h1>Ambiance</h1>${on.length||jo?`<button class="btn" id="a-stop" data-a="ambstop">${ico('pause')}Tout arrêter</button>`:''}</div>
 <p class="mut">Choisis tes sons, puis retourne au chapelet : tout continue de jouer pendant que tu comptes.</p>
 <section class="card set"><div><h2>Coran</h2><p class="mut">Récitation avec tajwid de Hazza Al Balushi</p></div>${enLigne?`
  <div class="q-t"><span class="ar" lang="ar">${esc(s.a)}</span><span>Sourate ${s.n}, ${esc(s.f)}</span></div>
  <div><input type="range" id="q-pos" min="0" max="1" step="1" value="0" aria-label="Position dans la sourate" disabled><div class="row sp mut"><span id="q-t"></span><span id="q-d"></span></div></div>
  <div class="q-c"><button class="ic" data-a="qprev" aria-label="Sourate précédente">${ico('prev')}</button><button class="btn go" id="q-jeu" data-a="qjeu">${ico(jo?'pause':'play')}${jo?(qa.readyState<3?'Chargement…':'Pause'):'Écouter'}</button><button class="ic" data-a="qnext" aria-label="Sourate suivante">${ico('next')}</button></div>
  <label class="f">Choisir une sourate<select id="q-s">${SOUR.map(x=>`<option value="${x.n}"${x.n===q.n?' selected':''}>${x.n}. ${esc(x.f)}  ${esc(x.a)}${gardees.has(x.n)?'  ✓':''}</option>`).join('')}</select></label>
  ${opt('À la fin de la sourate','',seg('qrep',[['suite','Suivante'],['une','Répéter'],['stop','Arrêter']]))}
  <label class="f"><span>Volume du Coran : <span id="o-qvol">${Math.round(c.qvol*100)}</span> %</span><input type="range" id="qvol" min="0" max="1" step="0.01" value="${c.qvol}"></label>
  ${opt('Taire la voix du compteur','Pendant que le Coran joue, les nombres ne sont pas dits.',sw('qquiet','Taire la voix du compteur pendant le Coran'))}
  <div class="row">${dlN===q.n?`<button class="btn" id="q-dl" data-a="qannul"><span>Annuler (${dlP} %)</span></button>`:g?`<button class="btn" data-a="qoubli">${ico('bin')}Retirer du téléphone</button>`:`<button class="btn" data-a="qgarde">${ico('down')}Garder pour écouter sans internet</button>`}</div>
  <p class="mut">91 sourates disponibles, ✓ celles gardées sur cet appareil. Audio diffusé par mp3quran.net.</p>`
 :`<p>Le Coran ne peut pas jouer dans cette version privée. Il est dans la version du site : <a href="https://aloa45.github.io/mon-chapelet/">aloa45.github.io/mon-chapelet</a></p>`}</section>
 <section class="card set"><h2>Encens</h2>${opt('Allumer l’encens','Une fumée fine s’élève à côté de ton chapelet. Douze mouvements se suivent, dans un ordre qui change.',sw('encens','Allumer l’encens'))}${opt('Fumée','',seg('fumee',[['douce','Légère'],['dense','Plus dense']]))}<div><button class="btn go" data-a="zen">${ico('zen')}Contempler en grand</button></div></section>
 <section class="card set"><h2>Sons relaxants</h2>${Object.entries(NAT).map(([k,m])=>{const l=lanes[k];return`<div class="son${l?' on':''}"><button data-a="son" data-n="${k}" aria-pressed="${!!l}"><span class="rond">${ico(m[2])}</span><span><b>${m[0]}</b><span class="mut">${l?.attend?'Chargement…':m[1]}</span></span></button><input type="range" data-amb="${k}" min="0" max="1" step="0.01" value="${c.amb[k]}" aria-label="Volume : ${m[0]}"></div>`}).join('')}
  ${!window.caches||!enLigne?'':Object.keys(SONS).every(k=>gardes.has(k))?'<p class="mut">✓ Pluie, oiseaux et feu sont gardés sur cet appareil : ils marchent sans internet.</p>':`<div><button class="btn" id="s-dl" data-a="songarde">${sdl?`Annuler (${sP} %)`:`${ico('down')}Garder hors ligne (${Math.round(Object.keys(SONS).reduce((a,k)=>a+(gardes.has(k)?0:SONS[k]),0)/1e6)} Mo)`}</button></div>`}
  <p class="mut">Vrais enregistrements de terrain, libres de droits : pluie et oiseaux par Øivind Weingaarde et mike, feu par Piotrek Zyla, Matt Todd, Heckfricker et Hoerma.</p>
  ${opt('Ondes binaurales','Chaque oreille reçoit une note un peu différente. Ne les écoute pas en conduisant.',`<div class="seg">${Object.entries(OND).map(([k,o])=>`<button data-a="onde" data-n="${k}" aria-pressed="${c.onde===k}">${o[0]}</button>`).join('')}</div>`)}</section>
 <section class="card set">${opt('Arrêt automatique',fin?`Tout s’arrêtera à ${new Date(fin).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}.`:'Le son baisse doucement puis s’arrête.',`<div class="seg">${[0,15,30,60].map(n=>`<button data-a="minut" data-n="${n}" aria-pressed="${minT===n}">${n===60?'1 h':n?n+' min':'Jamais'}</button>`).join('')}</div>`)}</section></div>`;
 if(enLigne){temps();qa.volume=c.qvol;/* iPhone : le volume d’une piste ne se règle pas depuis une page */if(c.qvol<1&&qa.volume===1){const l=$('#qvol').closest('label');l.outerHTML='<p class="mut">Pour le volume du Coran, utilise les boutons de ton téléphone, puis ajuste les autres sons ci-dessous.</p>'}}}
function majAmb(){const on=ambOn().length||qJoue();$('#qamb').setAttribute('aria-pressed',!!on);
 if(view!=='ambiance')return;const f=document.activeElement;if(f&&f.matches('#ambiance select,#ambiance input[type=range]')&&f.matches(':active'))return;
 const k=f&&f.closest('#ambiance')?[f.id&&'#'+f.id,f.dataset.a&&`#ambiance [data-a=${f.dataset.a}]${f.dataset.n?`[data-n="${f.dataset.n}"]`:''}`].find(Boolean):'',y=$('#ambiance').scrollTop;vAmb();$('#ambiance').scrollTop=y;if(k)$(k)?.focus({preventScroll:true})}
function toutArreter(){const q=qJoue();setCfg({mix:ambOn(),mixq:q});ambOn().forEach(k=>lane(k,false));if(q)qPause();minuterie(0);majAmb()}
let minH=0,baisse=0;
function minuterie(n){clearInterval(minH);minT=n;fin=n?Date.now()+n*6e4:0;if(baisse){baisse=0;for(const k of ambOn())lanes[k].g?.gain.setTargetAtTime(niveau(k,cfg().amb[k]),ac.currentTime,.3);if(qa)qa.volume=cfg().qvol}
 if(n)minH=setInterval(()=>{const r=fin-Date.now();if(r<=0){toutArreter();if(qa)qa.volume=cfg().qvol;return}
  if(r<2e4){baisse=1;const x=r/2e4;for(const k of ambOn())lanes[k].g?.gain.setTargetAtTime(niveau(k,cfg().amb[k])*x,ac.currentTime,.5);if(qa)qa.volume=cfg().qvol*x}},1000)}
V.ambiance=vAmb;
Object.assign(A,{son(b){const k=b.dataset.n;lane(k,!lanes[k]);memo();majAmb()},onde(b){setCfg({onde:b.dataset.n});lanes.bin?.src?.onde?.(OND[b.dataset.n][1]);if(!lanes.bin){lane('bin',true);memo()}majAmb()},
 songarde:garderSons,ambstop:toutArreter,minut(b){minuterie(+b.dataset.n);majAmb()},qjeu(){qJoue()?qPause():qPlay()},qprev(){qSaut(-1)},qnext(){qSaut(1)},qgarde(){telecharge(qs().n)},qannul(){dlA?.abort()},
 async qoubli(){const n=qs().n;try{await(await caisse()).delete(url(n))}catch{}gardees.delete(n);majAmb();toast('Sourate retirée de cet appareil')}});
$('#ambiance').addEventListener('input',e=>{const t=e.target;if(t.dataset.amb){const k=t.dataset.amb,v=+t.value;setCfg({amb:{...cfg().amb,[k]:v}});lanes[k]?.g?.gain.setTargetAtTime(niveau(k,v),ac.currentTime,.06)}
 else if(t.id==='qvol'){qa.volume=+t.value;setCfg({qvol:+t.value});$('#o-qvol').textContent=Math.round(t.value*100)}else if(t.id==='q-pos'){t.dataset.pris=1;$('#q-t').textContent=mmss(+t.value)}});
$('#ambiance').addEventListener('change',e=>{const t=e.target;if(t.id==='q-pos'){delete t.dataset.pris;qa.currentTime=+t.value;garde()}else if(t.id==='q-s'){t.blur();qPlay(+t.value,0)}});
/* bouton du chapelet : relance ou arrête le dernier mélange, sans quitter le comptage */
$('#qamb').onclick=()=>{if(ambOn().length||qJoue()){toutArreter();toast('Ambiance arrêtée','Régler',()=>show('ambiance'));return}
 const c=cfg(),q=c.mixq&&qa;if(!c.mix.length&&!q)return show('ambiance');c.mix.forEach(k=>NAT[k]&&lane(k,true));if(q)qPlay();majAmb();toast('Ambiance relancée','Régler',()=>show('ambiance'))};
/* au retour d’un appel ou de l’écran verrouillé, le son reprend */
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ambOn().length){audio();for(const k of ambOn())lanes[k].e?.paused&&lanes[k].e.play().catch(()=>{})}});
majAmb();
if(enLigne)listerSons();

/* ---------- Encens : à côté du chapelet, ou en plein écran ---------- */
let fum=null,zfum=null,zlock=null;
const teinte=f=>{const n=sombre(),h=palette()[n?'sombre':'clair'],q=x=>[1,3,5].map(i=>parseInt((x.length<5?'#'+[...x.slice(1)].map(c=>c+c).join(''):x).slice(i,i+2),16)/255),a=q(h.ink),m=q(h.mut);f.coul=n?a.map(v=>v*.55+.95*.45):m.map((v,i)=>v*.8+a[i]*.1+.06);f.nuit=n?1:.45;f.dens=(cfg().fumee==='dense'?1.75:1)*(n?1:.78)};
function pose(b,x,y,h){b.style.cssText=`left:${x-h*.3125}px;top:${y-h*.05}px;width:${h*.625}px;height:${h}px`;coupe(b.firstElementChild,h)}
/* l'encensoir est calculé une seule fois par taille, en arrière-plan */
function coupe(c,h){const S=Math.min(720,Math.ceil(h*dpr()/16)*16);if(c.fait===S)return;c.fait=S;const met=({D,W,H})=>{if(c.fait!==S)return;c.width=W;c.height=H;c.getContext('2d').putImageData(new ImageData(D,W),0,0)},ici=()=>setTimeout(()=>met(encensoir(S)),30);try{const w=new Worker('perles.js');w.onmessage=e=>{w.terminate();met(e.data)};w.onerror=()=>{w.terminate();ici()};w.postMessage({mat:'encensoir',S})}catch{ici()}}
window.encensMaj=()=>{const on=cfg().encens&&view==='chapelet'&&$('#contempler').hidden;$('#encens').hidden=!on;if(!on){fum?.pause();return}
 const r=$('#stage').getBoundingClientRect(),w=r.width,h=r.height;if(!w||!h)return;if(!fum){try{fum=new Fumee($('#fum'))}catch{fum=null}if(!fum?.ok){$('#encens').hidden=true;return}}
 const bh=Math.min(h*.27,190),x=geo?24+(geo.xm-geo.d*.5-34)/2:w*.35,y=h-bh*.94-10;pose($('#baton'),x,y,bh);teinte(fum);const k=[w,h,x,y].map(Math.round).join();if(fum.cle!==k){fum.cle=k;fum.taille(w,h,{x:x/w,y:y/h,ech:Math.min(.95,w/h*1.25),f0:.70,f1:.93})}fum.marche()};
function zen(on){const z=$('#contempler');z.hidden=!on;if(!on){zfum?.pause();zlock?.release?.().catch(()=>{});zlock=null;encensMaj();return}
 const w=innerWidth,h=innerHeight,c=$('#zdec'),k=dpr(),g=c.getContext('2d'),n=sombre(),p=palette()[n?'sombre':'clair'];c.width=w*k;c.height=h*k;g.scale(k,k);const q=g.createRadialGradient(w/2,h*.45,10,w/2,h*.5,Math.max(w,h)*.7);q.addColorStop(0,p.arch);q.addColorStop(1,p.arch2);g.fillStyle=q;g.fillRect(0,0,w,h);if(palette().decor){g.save();palette().decor(g,w,h,p,n);g.restore()}
 try{zfum=zfum||new Fumee($('#zfum'))}catch{zfum=null}if(!zfum?.ok){z.hidden=true;return toast('La fumée ne peut pas s’afficher sur cet appareil')}
 const bh=Math.min(h*.24,230),y=h-bh-18;pose($('#zbat'),w/2,y+bh*.05,bh);teinte(zfum);zfum.taille(w,h,{x:.5,y:(y+bh*.05)/h,ech:Math.min(.86,w/h*1.5),f0:.86,f1:1});fum?.pause();zfum.marche();$('#zfin').focus({preventScroll:true});
 try{navigator.wakeLock?.request('screen').then(l=>$('#contempler').hidden?l.release():zlock=l,()=>{})}catch{}}
A.zen=()=>zen(true);$('#contempler').onclick=()=>zen(false);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#contempler').hidden)zen(false)});
addEventListener('resize',()=>{if(!$('#contempler').hidden)zen(true)});new ResizeObserver(()=>encensMaj()).observe($('#stage'));
encensMaj();
