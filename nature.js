/* Sons de nature calculés échantillon par échantillon, en stéréo.
   Chaque son est une longue boucle sans raccord : tout ce qui dépasse la fin revient au début.
   nature(nom, fréquence) -> [gauche, droite]. Utilisé par la page et comme Worker. */
self.nature=function(nom,R){
 const DUR={pluie:34,oiseaux:76,feu:46}[nom],N=Math.round(R*DUR),L=new Float32Array(N),D=new Float32Array(N),T=Math.PI*2;
 let s=nom.length*7919+1;const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 const U=(a,b)=>a+(b-a)*rnd(),X=(a,b)=>a*Math.pow(b/a,rnd()),noise=()=>{const a=new Float32Array(N);for(let i=0;i<N;i++)a[i]=rnd()*2-1;return a};
 /* filtre appliqué deux fois au même bruit : le second passage part du bon état, donc la boucle est parfaite */
 const biq=(a,type,f,q=.707)=>{const w=T*Math.min(f,R*.45)/R,c=Math.cos(w),al=Math.sin(w)/2/q,a0=1+al;let b0,b1,b2;if(type==='lp'){b1=1-c;b0=b2=b1/2}else if(type==='hp'){b1=-1-c;b0=b2=-b1/2}else{b0=al;b1=0;b2=-al}
  b0/=a0;b1/=a0;b2/=a0;const a1=-2*c/a0,a2=(1-al)/a0;let z1=0,z2=0;const warm=Math.min(N,R*2|0);
  for(let i=N-warm;i<N;i++){const x=a[i],y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y}
  for(let i=0;i<N;i++){const x=a[i],y=b0*x+z1;z1=b1*x-a1*y+z2;z2=b2*x-a2*y;a[i]=y}return a};
 /* variation lente et périodique, entre 0 et 1 */
 const lent=(n,p=1.2)=>{const h=[];let t=0;for(let k=1;k<=n;k++){const g=Math.pow(k,-p*.5);h.push([k,g,rnd()*T]);t+=g*g}t=1/Math.sqrt(t);
  const M=2048,v=new Float32Array(M+1);for(let j=0;j<=M;j++){let y=0;for(const[k,g,f]of h)y+=g*Math.sin(T*k*j/M+f);v[j]=.5+.5*Math.tanh(y*t*1.1)}
  return i=>{const x=i/N*M,j=x|0;return v[j]+(v[j+1]-v[j])*(x-j)}};
 const mix=(a,l,r,m)=>{for(let i=0;i<N;i++){const y=m?a[i]*m(i):a[i];L[i]+=y*l;D[i]+=y*r}};
 const mod=i=>(i%N+N)%N;
 /* place un petit son : volume et léger retard selon le côté */
 const pose=(b,n,at,g,pan,A=L,B=D)=>{const p=(pan+1)*Math.PI/4,l=g*Math.cos(p),r=g*Math.sin(p),dl=pan>0?Math.round(pan*R*.0005):0,dr=pan<0?Math.round(-pan*R*.0005):0;
  let i=mod(at+dl),j=mod(at+dr);for(let k=0;k<n;k++){A[i]+=b[k]*l;B[j]+=b[k]*r;if(++i===N)i=0;if(++j===N)j=0}};
 /* espace : réseau de huit retards croisés, amorti dans l'aigu */
 const espace=(A,B,sec,lp,wet)=>{const ms=[29.7,37.1,41.1,43.7,53.3,61.9,67.7,79.3],d=ms.map(x=>Math.round(x*R/1000)),q=d.map(n=>new Float32Array(n)),g=d.map(n=>Math.pow(.001,n/R/sec)),z=new Float32Array(8),p=new Int32Array(8),k=1-Math.exp(-T*lp/R),o=new Float32Array(8);
  const warm=Math.min(N,R*(sec*1.3)|0);for(let t=-warm;t<N;t++){const i=t<0?t+N:t;let S=0;for(let j=0;j<8;j++){z[j]+=(q[j][p[j]]-z[j])*k;o[j]=z[j]*g[j];S+=o[j]}S*=.25;
   for(let j=0;j<8;j++){q[j][p[j]]=(j&1?B[i]:A[i])+o[j]-S;if(++p[j]===d[j])p[j]=0}
   if(t>=0){L[i]+=(o[0]+o[2]-o[4]+o[6])*wet;D[i]+=(o[1]-o[3]+o[5]+o[7])*wet}}};

 if(nom==='pluie'){
  const v1=lent(9),v2=lent(14);
  /* nappe : l'averse au loin, plus douce dans l'aigu */
  for(const[l,r]of[[1,.18],[.18,1]]){mix(biq(biq(noise(),'hp',350),'lp',2600,.6),l*.085,r*.085,i=>.75+.5*v1(i));mix(biq(biq(noise(),'hp',3200),'lp',9500,.6),l*.03,r*.03,i=>.6+.8*v2(i))}
  mix(biq(biq(noise(),'lp',210),'hp',45),.16,.16,i=>.6+.8*v1(i));
  const b=new Float32Array(R*.14|0),goutte=(at,g,loin,fois=1)=>{const f=X(900,5200)*(1-loin*.35),dec=X(.0012,.006),n=Math.min(b.length,(dec*7+.002)*R|0),imp=X(.0004,.0014)*R,up=U(.02,.35);let ph=rnd()*T,lp=0;const k=1-Math.exp(-T*(9500-6000*loin)/R);
   for(let i=0;i<n;i++){const t=i/R;ph+=T*f*(1+up*t/dec*.2)/R;const y=Math.sin(ph)*Math.exp(-t/dec)*.55+(rnd()*2-1)*Math.exp(-i/imp)*.9;lp+=(y-lp)*k;b[i]=lp*Math.min(1,i/6)}pose(b,n,at,g,U(-1,1)*(1-loin*.3));
   /* les gouttes lointaines se ressemblent : chacune sert plusieurs fois, ailleurs et à un autre volume */
   for(let j=1;j<fois;j++)pose(b,n,rnd()*N|0,.018*Math.pow(rnd(),2)+.004,U(-.7,.7))};
  for(let i=0;i<DUR*45;i++)goutte(rnd()*N|0,.018*Math.pow(rnd(),2)+.004,1,20);
  for(let i=0;i<DUR*170;i++)goutte(rnd()*N|0,Math.min(.16,.016/Math.pow(rnd()+.02,.55)),U(0,.7));
  /* gouttes qui tombent dans une flaque : la bulle d'air monte en hauteur */
  const S1=new Float32Array(N),S2=new Float32Array(N);
  for(let i=0;i<DUR*3.2;i++){const f=X(480,1500),dec=U(.012,.034),n=Math.min(b.length,dec*6*R|0);let ph=0;for(let j=0;j<n;j++){const t=j/R;ph+=T*f*(1+t/dec*U(.13,.15))/R;b[j]=Math.sin(ph)*Math.exp(-t/dec)*Math.min(1,j/(R*.0012))}
   const at=rnd()*N|0,g=X(.018,.075),p=U(-.8,.8);pose(b,n,at,g,p);pose(b,n,at,g*.5,p,S1,S2)}
  espace(S1,S2,.7,3800,.5);
 }

 if(nom==='feu'){
  const v1=lent(26,.7),v2=lent(60,.5),v3=lent(11);
  const br=biq(biq(noise(),'lp',120),'hp',32);mix(br,.3,.3,i=>.35+.9*v1(i));
  for(const[l,r]of[[1,.35],[.35,1]]){mix(biq(biq(noise(),'lp',420),'hp',90),l*.085,r*.085,i=>.2+1.1*v1(i)*v2(i));mix(biq(noise(),'bp',780,.5),l*.03,r*.03,i=>.25+v2(i));mix(biq(biq(noise(),'hp',3800),'lp',11000),l*.0055,r*.0055,i=>.3+v3(i))}
  const b=new Float32Array(R*.2|0),S1=new Float32Array(N),S2=new Float32Array(N);
  /* une étincelle : fibre de bois qui cède, bruit très bref coloré par une ou deux résonances */
  const crac=(at,g,gros,pan)=>{const f=X(1300,7200)*(gros?.55:1),q=gros?2.2:X(1,5),dec=gros?X(.003,.009):X(.0004,.0028),n=Math.min(b.length,(dec*9+.004)*R|0),w=T*f/R,rr=Math.exp(-w/2/q),a1=2*rr*Math.cos(w),a2=-rr*rr,gn=(1-rr)*2.2,f2=U(170,420);let y1=0,y2=0;
   for(let i=0;i<n;i++){const t=i/R,x=(rnd()*2-1)*Math.exp(-t/dec),y=x*gn+a1*y1+a2*y2;y2=y1;y1=y;b[i]=y+x*.28+(gros?Math.sin(T*f2*t)*Math.exp(-t/.013)*.55*Math.min(1,i/30):0)}
   pose(b,n,at,g,pan);pose(b,n,at,g*(gros?.5:.3),pan,S1,S2)};
  for(let i=0;i<DUR*26;i++)crac(rnd()*N|0,.012+.05*Math.pow(rnd(),3),0,U(-.7,.7));
  for(let i=0;i<DUR*1.5;i++){const c=rnd()*N,m=3+rnd()*22|0,p=U(-.6,.6),e=X(.05,.55),g=X(.05,.2);for(let j=0;j<m;j++)crac(c+Math.pow(rnd(),1.6)*e*R|0,g*Math.pow(rnd(),1.4)+.012,0,p+U(-.12,.12))}
  for(let i=0;i<DUR*.8;i++){const at=rnd()*N|0,p=U(-.5,.5),g=X(.14,.42);crac(at,g,1,p);for(let j=0,m=rnd()*7|0;j<m;j++)crac(at+U(.01,.16)*R|0,g*U(.08,.35),0,p+U(-.1,.1))}
  espace(S1,S2,.38,3200,.55);
 }

 if(nom==='oiseaux'){
  /* feuillage et vent léger */
  const v1=lent(8),v2=lent(20);for(const[l,r]of[[1,.3],[.3,1]]){mix(biq(biq(noise(),'lp',900),'hp',140),l*.075,r*.075,i=>.4+v1(i));mix(biq(biq(noise(),'hp',2200),'lp',7000),l*.015,r*.015,i=>.2+1.2*v1(i)*v2(i))}
  const S1=new Float32Array(N),S2=new Float32Array(N),b=new Float32Array(R*.9|0);
  /* une note : hauteur glissée entre des points, souffle, harmoniques douces */
  const note=(o,t0,dur,pts,g,{h2=.1,h3=.03,trem=0,tf=30,vib=0,vf=25}={})=>{const n=Math.min(b.length,dur*R|0),at=Math.min(.012,dur*.25)*R,re=Math.min(.05,dur*.5)*R,m=pts.length-1;let ph=rnd()*T;
   for(let i=0;i<n;i++){const x=i/n*m,j=Math.min(m-1,x|0),u=x-j,e=u*u*(3-2*u),f=pts[j]*Math.pow(pts[j+1]/pts[j],e)*(1+vib*Math.sin(T*vf*i/R));ph+=T*f/R;
    const A=Math.min(1,i/at),B=Math.min(1,(n-i)/re),env=A*A*(3-2*A)*B*B*(3-2*B)*(1-trem*(.5+.5*Math.sin(T*tf*i/R)));b[i]=(Math.sin(ph)+h2*Math.sin(2*ph+.4)+h3*Math.sin(3*ph))*env}
   const a=o.t+t0*R|0;pose(b,n,a,g*o.g*(1-o.loin*.75),o.pan);pose(b,n,a,g*o.g*(.35+o.loin*.5),o.pan*.6,S1,S2)};
  const J=(f,p=.03)=>f*U(1-p,1+p);
  const chant={
   merle(o){let t=0;const k=o.k||1;for(let i=0,m=4+rnd()*4|0;i<m;i++){const f=o.g0[(o.i++*3+i)%o.g0.length]*k,d=U(.12,.34),c=rnd();note(o,t,d,c<.35?[f,f*1.18,f*1.06]:c<.65?[f*1.2,f,f*.97]:c<.85?[f,f*1.02,f*.99]:[f*.9,f*1.25,f*.95],U(.7,1),{h2:.05,h3:.012,vib:c>.85?.018:.003,vf:U(18,30)});t+=d+U(.02,.11)}
    if(rnd()<.6)for(let i=0,m=3+rnd()*6|0;i<m;i++){const f=X(3600,6200)*k,d=U(.025,.07);note(o,t,d,[f,f*U(.75,1.3)],U(.18,.4),{h2:.04});t+=d+U(.008,.035)}return t},
   mesange(o){let t=0;const f=J(o.f,.01);for(let i=0,m=4+rnd()*4|0;i<m;i++){note(o,t,.095,[f*1.04,f,f*.995],.8,{h2:.09});note(o,t+.125,.13,[f*.79,f*.765,f*.76],1,{h2:.09});t+=.31}return t},
   pinson(o){let t=0,f=J(5000),d=.105;for(let i=0;i<9;i++){note(o,t,d*.62,[f*1.16,f*.8],.45+.05*i,{h2:.06});t+=d;f*=.945;d*=.94}note(o,t,.06,[3900,3000],.9);note(o,t+.08,.17,[2700,4700,3500],1,{h2:.07});return t+.25},
   rouge(o){let t=0;for(let i=0,m=9+rnd()*9|0;i<m;i++){const f=X(2800,6400),c=rnd(),d=c<.3?U(.12,.28):U(.035,.1);note(o,t,d,c<.3?[f,f*1.03,f*.96]:[f*U(.8,1.25),f,f*U(.7,1.3)],U(.35,.9),{h2:.05,trem:c<.3&&rnd()<.5?.7:0,tf:U(24,42)});t+=d+U(.012,.07)}return t},
   ramier(o){const f=o.f;let t=0;for(let k=0;k<2;k++){for(const[d,g,a]of[[.26,.6,.97],[.52,1,1.05],[.42,.8,1],[.2,.5,.96],[.26,.55,.97]]){note(o,t,d,[f*a*.97,f*a,f*a*.96],g,{h2:.16,h3:.05,vib:.006,vf:22});t+=d+.09}t+=.25}return t}};
  const gam=[1760,1980,2093,2349,2637,2217,2489];
  const troupe=[{c:'merle',pan:-.55,g:.105,loin:.15,rep:[5,9],g0:gam,i:0},{c:'merle',pan:.75,g:.07,loin:.75,rep:[7,13],g0:gam,i:4,k:1.07},{c:'rouge',pan:.35,g:.05,loin:.35,rep:[8,14]},{c:'mesange',pan:-.8,g:.042,loin:.5,rep:[11,19],f:4350},{c:'pinson',pan:.6,g:.052,loin:.45,rep:[10,17]},{c:'rouge',pan:-.25,g:.034,loin:.9,rep:[9,16]},{c:'ramier',pan:.15,g:.06,loin:.85,rep:[17,26],f:505}];
  for(const o of troupe){o.i=o.i||0;let t=U(.5,o.rep[1]*.6);const deb=t;while(t<DUR+deb-4){o.t=t*R;t+=chant[o.c](o)+U(...o.rep)*.72}}
  espace(S1,S2,1.5,4200,.5);
 }

 /* volume égal d'un son à l'autre, crêtes arrondies sans saturation */
 let e=0;for(let i=0;i<N;i++)e+=L[i]*L[i]+D[i]*D[i];const k={pluie:.085,oiseaux:.05,feu:.07}[nom]/Math.sqrt(e/2/N),doux=x=>{const a=Math.abs(x);return a<.5?x:Math.sign(x)*(.5+.4*Math.tanh((a-.5)/.4))};
 for(let i=0;i<N;i++){L[i]=doux(L[i]*k);D[i]=doux(D[i]*k)}
 return[L,D]};
if(typeof document==='undefined'&&typeof postMessage==='function')onmessage=e=>{const{nom,R}=e.data;try{const[l,r]=self.nature(nom,R);postMessage({nom,l,r},[l.buffer,r.buffer])}catch(x){postMessage({nom,err:String(x)})}};
