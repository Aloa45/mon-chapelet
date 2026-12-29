/* Fumée d'encens.
   L'air chaud qui monte de la braise est simulé par une centaine de tourbillons qui s'entraînent les uns les autres (méthode des vortex) :
   le filet reste lisse, devient instable, puis s'enroule de lui-même, comme dans la réalité.
   Un voile de 34 000 points, déplacé par la carte graphique, est porté par cet air. Sa densité vient de son étirement réel :
   étalé il devient transparent, replié sur lui-même il redevient lumineux. Douze mouvements d'air se fondent l'un dans l'autre. */
self.MOUVEMENTS={
 // s,f : balancement (force, rythme) ; v,fv : pulsation ; g : vigueur du jet ; n : amortissement ; b : brise ; h : relief ; c : cisaillement du voile ; p : aplatissement ; l : largeur
 fil:      {nom:'Fil calme',        e:0.55,s:.006,f:.20,v:.02,fv:.5, g:.074,n:9,  b:0,    h:.25,c:.6, p:.35,l:1},
 onde:     {nom:'Ondulation',       e:0.72,s:.034,f:.34,v:.02,fv:.4, g:.082,n:5,  b:0,    h:.35,c:.7, p:.35,l:1.1},
 volutes:  {nom:'Volutes',          e:0.85,s:.026,f:.60,v:.05,fv:.6, g:.108,n:1.4,b:0,    h:.45,c:.9, p:.5, l:1.1},
 spirale:  {nom:'Spirale',          e:0.75,s:.030,f:.48,v:.02,fv:.5, g:.092,n:2.5,b:0,    h:1.1,c:.5, p:.3, l:1.1},
 champi:   {nom:'Champignon',       e:0.7,s:.003,f:.25,v:.75,fv:.42,g:.104,n:1.4,b:0,    h:.45,c:.3, p:.9, l:1.7},
 soie:     {nom:'Voile de soie',    e:1.05,s:.020,f:.26,v:.10,fv:.3, g:.086,n:3.5,b:.004, h:.8, c:1.5,p:.08,l:2.0},
 tresse:   {nom:'Tresse',           e:0.85,s:.024,f:.82,v:.10,fv:.8, g:.100,n:2,  b:0,    h:1.2,c:1.1,p:.12,l:1.8},
 brise:    {nom:'Brise douce',      e:0.9,s:.022,f:.45,v:.08,fv:.5, g:.092,n:2,  b:.022, h:.5, c:.9, p:.4, l:1.2},
 retour:   {nom:'Brise qui tourne', e:0.9,s:.026,f:.38,v:.08,fv:.4, g:.094,n:2,  b:-.020,h:.6, c:.9, p:.4, l:1.3},
 jumelles: {nom:'Boucles jumelles', e:0.7,s:.003,f:.30,v:.55,fv:.70,g:.112,n:1.2,b:0,    h:.5, c:.35,p:.6, l:1.6},
 souffle:  {nom:'Respiration',      e:0.85,s:.012,f:.18,v:.50,fv:.20,g:.090,n:2.5,b:0,    h:.5, c:.6, p:.5, l:1.5},
 nuage:    {nom:'Nuage léger',      e:1,s:.022,f:.95,v:.25,fv:1.1,g:.112,n:1,  b:.004, h:.9, c:1.2,p:.4, l:1.6}};
self.Fumee=class{
 constructor(cv){this.cv=cv;this.M=56;this.T=600;this.N=128;this.vie=8.6;this.t=Math.random()*100;this.raf=0;this.noms=Object.keys(MOUVEMENTS);this.file=[];this.p={...MOUVEMENTS.fil};this.cible='fil';this.reste=8;
  this.V=new Float32Array(this.N*4);this.age=new Float32Array(this.N).fill(1e3);this.vi=0;this.te=0;this.zero();this.coul=[.93,.91,.95];this.dens=1;this.nuit=1;this.q=1;this.moy=16;this.lent=0;
  this.ok=true;if(!cv){this.cpu=true;return this.tableaux()}let g=false;if(!self.SANS_GPU)try{g=this.gl0()}catch{}if(!g)return this.secours();
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.secours()})}
 /* sans carte graphique utilisable, la même fumée est calculée par le processeur */
 secours(){if(this.cpu)return;this.cpu=true;self.SANS_GPU=true;this.q=1;this.moy=16;this.g=null;const n=this.cv.cloneNode();this.cv.replaceWith(n);this.cv=n;const va=this.raf;this.pause();this.tableaux();
  /* dans un worker, pour ne jamais gêner le doigt */
  try{const w=this.wk=new Worker('fumee.js');w.onmessage=e=>{const{W,H,b,l,nb}=e.data;if(n.width!==W||n.height!==H){n.width=W;n.height=H}n.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b),W,H),0,0);this.lent=l;this.vus=nb};w.onerror=()=>{w.terminate();this.wk=null;const m=this.raf;this.raf=0;if(this.w)this.taille(this.w,this.h,this.o);if(m)this.marche()}}catch{this.wk=null}
  if(this.w)this.taille(this.w,this.h,this.o);if(va)this.marche()}
 tableaux(){this.M=24;this.T=260;this.zero();const k=this.M*this.T;this.X=new Float32Array(k);this.Y=new Float32Array(k);this.Z=new Float32Array(k);this.L=new Float32Array(514);for(let i=0;i<514;i++)this.L[i]=1-Math.exp(-i/64)}
 dit(go){const{w,h,o,coul,dens,nuit}=this;this.wk.postMessage({w,h,o,coul,dens,nuit,go})}
 /* la fumée est-elle vraiment visible ? */
 visible(){const g=this.g,W=this.cv.width,H=this.cv.height,x=Math.max(0,Math.round(W*(this.o.x-.12))),w=Math.min(W-x,Math.round(W*.24)),y=Math.round(H*(1-this.o.y)),h=Math.round(Math.min(H-y,this.o.ech*H*.16)),D=new Uint8Array(w*h*4);if(w<1||h<1)return true;g.readPixels(x,y,w,h,g.RGBA,g.UNSIGNED_BYTE,D);let n=0;for(let i=3;i<D.length;i+=4)if(D[i]>16&&D[i]<250)n++;return n>h*.4&&n<w*h*.8&&!g.getError()}
 zero(){this.tete=0;this.nb=0;this.acc=0;this.tot=0;this.reli=0}
 gl0(){const g=this.g=this.cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:!!self.TEST});if(!g)return false;
  this.demi=!!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'));
  const S=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,'#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n'+s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},P=(v,f,tf)=>{const p=g.createProgram();g.attachShader(p,S(g.VERTEX_SHADER,v));g.attachShader(p,S(g.FRAGMENT_SHADER,f));g.bindAttribLocation(p,0,'a');if(tf)g.transformFeedbackVaryings(p,[tf],g.INTERLEAVED_ATTRIBS);g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p};
  /* 1. l'air porte le voile */
  this.p0=P(`in vec3 a;out vec3 o;uniform vec4 V[${this.N}];uniform vec4 e;uniform vec4 f;uniform vec4 r;
   vec2 air(vec2 p){vec2 u=vec2(0.);for(int i=0;i<${this.N};i++){vec4 v=V[i];vec2 d=p-v.xy;float s=dot(d,d)+1e-9;u+=vec2(-d.y,d.x)*(v.z*(1.-exp(-s*v.w))/s);}return u;}
   void main(){float t=e.x,h=smoothstep(0.,.5,a.y),z=a.z,m=smoothstep(.02,.22,a.y)*(1.-smoothstep(.3,.6,a.y));
    vec2 u=air(a.xy+vec2(.35,1.)*z*r.y);
    float hz=r.x*smoothstep(.05,.4,a.y);float w=hz*air(vec2(z+a.x*.3,a.y+.055)).x;
    u.x+=e.w*h+f.x*m*sin(f.y-a.y*11.)+h*(.010*sin(a.y*9.1-t*1.1+z*13.)+.008*sin(z*43.+a.y*15.-t*1.3)+.006*sin(a.y*31.+z*19.+t*.7));
    u.y+=e.z+h*(.009*sin(a.x*29.+z*23.+t*.6)+.006*sin(a.x*51.-z*37.-t*.9));
    w+=hz*f.x*2.*m*cos(f.y-a.y*11.)+h*(.010*cos(a.y*8.3-t*.9+a.x*12.)+.008*sin(a.x*39.+a.y*12.+t*.8));
    /* le voile s'ouvre en profondeur, puis se replie */
    w+=z*r.z*1.3*smoothstep(.03,.34,a.y)*(1.-smoothstep(.07,.19,abs(z)));
    o=a+vec3(u,w)*e.y;}`,'out vec4 c;void main(){c=vec4(0.);}','o');
  /* 2. densité : quantité de fumée par pixel, d'après l'étirement du voile */
  this.p1=P(`in vec3 a;out vec3 k;uniform vec4 u;uniform ivec3 n;uniform float s;void main(){int j=gl_VertexID/${this.M+1},i=gl_VertexID%${this.M+1};int q=(n.x-j+${this.T})%${this.T};k=vec3(float(i)/${this.M}.,(float(q)+s)/${this.T}.,float(n.y-q)/${this.T}.);
    gl_Position=vec4(vec2((a.x*.94+a.z*.42)*mix(.42,1.,smoothstep(0.,.09,a.y)),a.y+a.z*.10)*(1.+a.z*.4)*u.xy+u.zw,0.,1.);}`,
   `in vec3 k;out vec4 o;uniform vec3 m;void main(){vec2 x=dFdx(k.xy),y=dFdy(k.xy);float d=abs(x.x*y.y-x.y*y.x)*m.x;float b=k.z*6.283,a=k.x*6.28318;
    float s=1.+.30*sin(7.*a+b*2.1)+.26*sin(13.*a-b*3.7+1.)+.22*sin(23.*a+b*6.1+sin(b*2.3)*2.)+.16*sin(41.*a-b*4.3);
    float v=min(1.,(1.-k.y)*3.2)*min(1.,k.y*70.)*min(1.,(m.y-k.y)*26.)*(.86+.14*sin(b*1.7)*sin(b*.61));
    o=vec4(min(.6,.046*pow(max(d,1e-6),.70))*max(.12,s)*v*m.z,0.,0.,1.);}`);
  /* 3. la fumée diffuse en vieillissant, s'éclaire d'un côté et se fait de l'ombre */
  this.p2=P('out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}',`in vec2 v;out vec4 o;uniform sampler2D s;uniform vec4 px;uniform vec3 c;uniform vec4 q;uniform vec4 m;
   float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   float flou(vec2 p,float R){float L=max(0.,log2(R*.55)),d=0.,k=0.;for(int i=0;i<18;i++){float f=float(i)+.5,r=sqrt(f/18.),a=f*2.39996;float g=exp(-r*r*1.9);d+=textureLod(s,p+vec2(cos(a),sin(a))*r*R*px.xy,L).r*g;k+=g;}return d/k;}
   void main(){float y=clamp((v.y-q.x)/q.y,0.,1.3),e=px.z;
    float d=mix(flou(v,(1.5+y*y*3.5)*e),flou(v,(5.+y*40.)*e),.16+.38*y)*m.x;
    float om=0.;for(int i=1;i<6;i++)om+=textureLod(s,v+vec2(-.62,.78)*float(i)*7.*e*px.xy,2.5+log2(e)).r;om*=m.x;
    d*=1.-smoothstep(q.z,q.w,v.y);float a=1.-exp(-d*1.25),l=exp(-om*.55);
    vec3 fine=c*vec3(.80,.92,1.10),t=mix(fine,c,smoothstep(.05,.6,a));t*=mix(.62,1.10,l);
    vec2 b=(v-vec2(m.z,q.x))/vec2(px.x,px.y)/e;t+=vec3(.55,.20,.03)*exp(-dot(b,b)*.004)*m.y;
    a=clamp(a*.93+(h(gl_FragCoord.xy*.017)-.5)/200.*step(.004,a),0.,1.);o=vec4(min(t,1.)*a,a);}`);
  const C=this.M+1,I=new Uint32Array(this.T*this.M*6);let n=0;for(let j=0;j<this.T;j++)for(let i=0;i<this.M;i++){const a=j*C+i,b=((j+1)%this.T)*C+i;I[n++]=a;I[n++]=a+1;I[n++]=b;I[n++]=a+1;I[n++]=b+1;I[n++]=b}
  const ib=g.createBuffer();this.bf=[0,1].map(()=>{const va=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(va);g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,this.T*C*12,g.DYNAMIC_COPY);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,3,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,ib);return{va,b}});g.bufferData(g.ELEMENT_ARRAY_BUFFER,I,g.STATIC_DRAW);g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null);
  this.tf=g.createTransformFeedback();this.vide=g.createVertexArray();this.tx=g.createTexture();this.fb=g.createFramebuffer();this.anneau=new Float32Array(C*3);
  this.U={};for(const[p,L]of[['p0','Vefr'],['p1','unsm'],['p2',['s','px','c','q','m']]])for(const n of L)this.U[p+n]=g.getUniformLocation(this[p],n);return true}
 /* o : {x,y} position de la braise en fraction, ech : hauteur du panache en fraction, f0/f1 : zone où la fumée s'efface */
 taille(w,h,o){this.w=w;this.h=h;this.o=o;if(!w||!h)return;if(this.wk)return this.dit(!!this.raf);if(this.cpu)return this.tailleCPU();const g=this.g,k=Math.min(2,self.devicePixelRatio||1)*this.q,W=Math.round(w*k),H=Math.round(h*k);this.cv.width=W;this.cv.height=H;
  g.bindTexture(g.TEXTURE_2D,this.tx);if(this.demi)g.texImage2D(g.TEXTURE_2D,0,g.R16F,W,H,0,g.RED,g.HALF_FLOAT,null);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,W,H,0,g.RGBA,g.UNSIGNED_BYTE,null);
  for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tx,0);
  if(this.demi&&g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){this.demi=false;return this.taille(w,h,o)}g.bindFramebuffer(g.FRAMEBUFFER,null);if(this.nb)this.dessin()}
 suivant(){if(!this.file.length){this.file=this.noms.filter(n=>n!==this.cible);for(let i=this.file.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[this.file[i],this.file[j]]=[this.file[j],this.file[i]]}}this.cible=this.file.pop();this.reste=14+Math.random()*9}
 pas(dt){const c=MOUVEMENTS[this.cible],p=this.p,t=this.t+=dt,N=this.N,V=this.V,A=this.age,f=1-Math.exp(-dt/2.4);for(const k of['e','s','f','v','fv','g','n','b','h','c','p','l'])p[k]+=(c[k]-p[k])*f;
  if(!this.fixe&&(this.reste-=dt)<0)this.suivant();
  /* rythmes jamais parfaitement réguliers */
  const ir=1+.35*Math.sin(t*.37)*Math.sin(t*.23+2);this.fs=(this.fs||0)+dt*6.283*p.f*ir;this.fv=(this.fv||0)+dt*6.283*p.fv*ir;
  const am=p.s*(.75+.35*Math.sin(t*.41+1)*Math.sin(t*.19)),br=p.b*(.75+.25*Math.sin(t*.31))+.004*Math.sin(t*.17+1),v0=.072;
  /* le jet d'air chaud : deux rangées de tourbillons opposés */
  const ec=.13;this.te+=dt;if(this.te>=ec){this.te-=ec;const G=p.g*ec*(v0+p.g*.5)/6.2832*(1+p.v*Math.sin(this.fv)),d=.0165;for(const s of[-1,1]){const i=this.vi;this.vi=(i+1)%N;V[i*4]=s*d+(Math.random()-.5)*.0005;V[i*4+1]=0;V[i*4+2]=-s*G;A[i]=0}}
  const vx=this.vx||(this.vx=new Float32Array(N)),vy=this.vy||(this.vy=new Float32Array(N)),sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  for(let i=0;i<N;i++){A[i]+=dt;if(A[i]>30){V[i*4+2]=0;V[i*4+3]=1e3}else V[i*4+3]=1/(0.000520+p.n*1.1e-5*A[i])}
  vx.fill(0);vy.fill(0);for(let i=0;i<N;i++){if(!V[i*4+2])continue;const x=V[i*4],y=V[i*4+1];for(let j=0;j<i;j++){const G=V[j*4+2];if(!G)continue;const a=x-V[j*4],b=y-V[j*4+1],s=a*a+b*b+1e-9,w=.5*(V[i*4+3]+V[j*4+3]),k=(1-Math.exp(-s*w))/s,g=V[i*4+2];vx[i]-=b*k*G;vy[i]+=a*k*G;vx[j]+=b*k*g;vy[j]-=a*k*g}
   const h=sm(0,.5,y),m=sm(.02,.22,y)*(1-sm(.3,.6,y));vx[i]+=br*h+am*m*Math.sin(this.fs-y*11)+h*(.010*Math.sin(y*9.1-t*1.1)+.006*Math.sin(y*31+t*.7));vy[i]+=v0}
  for(let i=0;i<N;i++){V[i*4]+=vx[i]*dt;V[i*4+1]+=vy[i]*dt;if(A[i]>9)V[i*4+2]*=1-dt*.8}
  if(this.cpu)return this.pasCPU(dt,am,br,v0);const g=this.g,B=this.bf,C=this.M+1,s=B[this.reli],d=B[1-this.reli];
  g.useProgram(this.p0);g.uniform4fv(this.U.p0V,V);g.uniform4f(this.U.p0e,t%1000,dt,v0,br);g.uniform4f(this.U.p0f,am,this.fs%6.28318,0,0);g.uniform4f(this.U.p0r,p.h,p.c,p.e,0);
  g.bindVertexArray(s.va);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,this.tf);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,d.b);g.enable(g.RASTERIZER_DISCARD);g.beginTransformFeedback(g.POINTS);g.drawArrays(g.POINTS,0,(this.nb<this.T?Math.min(this.T,this.nb+1):this.T)*C);g.endTransformFeedback();g.disable(g.RASTERIZER_DISCARD);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,null);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,null);g.bindVertexArray(null);this.reli=1-this.reli;
  /* la braise émet de nouveaux anneaux de fumée */
  const pas=this.vie/this.T;this.acc+=dt;g.bindBuffer(g.ARRAY_BUFFER,d.b);while(this.acc>=pas){this.acc-=pas;this.tete=this.nb?(this.tete+1)%this.T:0;this.nb=Math.min(this.T,this.nb+1);this.tot++;const R=.0042*p.l,a0=t*.35-this.acc*.35,ca=Math.cos(a0),sa=Math.sin(a0),X=this.anneau,y=(v0+p.g*.45)*this.acc;
   for(let i=0;i<C;i++){const a=i%this.M/this.M*6.28318,m=1+.16*Math.sin(3*a+t*.7)+.08*Math.sin(5*a-t*1.1),x=Math.cos(a)*R*m,z=Math.sin(a)*R*p.p*m;X[i*3]=x*ca-z*sa;X[i*3+1]=y;X[i*3+2]=x*sa+z*ca}g.bufferSubData(g.ARRAY_BUFFER,this.tete*C*12,X)}g.bindBuffer(g.ARRAY_BUFFER,null)}
 dessin(){if(!this.w||this.nb<4)return;if(this.cpu)return this.dessinCPU();const g=this.g,U=this.U,T=this.T,nb=this.nb,W=this.cv.width,H=this.cv.height,E=this.o.ech*H,dm=this.demi?1:.22;
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.useProgram(this.p1);
  g.uniform4f(U.p1u,2*E/W,2*E/H,this.o.x*2-1,1-this.o.y*2);g.uniform3i(U.p1n,this.tete,this.tot%60000,0);g.uniform1f(U.p1s,this.acc/(this.vie/T));g.uniform3f(U.p1m,E*E,nb<T?nb/T:1.1,this.dens*dm);
  g.bindVertexArray(this.bf[this.reli].va);const l=this.M*6,a=(this.tete-nb+1+T)%T,n=nb-1,n1=Math.min(n,T-a);g.drawElements(g.TRIANGLES,n1*l,g.UNSIGNED_INT,a*l*4);if(n>n1)g.drawElements(g.TRIANGLES,(n-n1)*l,g.UNSIGNED_INT,0);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.BLEND);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tx);g.generateMipmap(g.TEXTURE_2D);
  g.useProgram(this.p2);g.bindVertexArray(this.vide);g.uniform1i(U.p2s,0);g.uniform4f(U.p2px,1/W,1/H,Math.max(.6,E/900),0);g.uniform3f(U.p2c,...this.coul);g.uniform4f(U.p2q,1-this.o.y,this.o.ech,this.o.f0,this.o.f1);g.uniform4f(U.p2m,1/dm,this.nuit,this.o.x,0);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.bindVertexArray(null)}
 marche(){if(this.wk){this.raf=1;return this.dit(true)}if(this.raf)return;let der=0,r=0,n=0,vus=0,fr=0;const f=t=>{this.raf=requestAnimationFrame(f);const h=this.cpu||this.q<.9?1/30:1/60,d=der?t-der:16;der=t;const a=performance.now();r=Math.min(.1,r+Math.min(d,500)/1000);let k=0;while(r>=h*.98){this.pas(h);r-=h;k++}if(!k)return;this.dessin();this.lent=this.lent*.95+(performance.now()-a)*.05;
   if(!this.cpu&&++fr%40===0&&vus<3&&this.nb>90){if(this.visible())vus=3;else if(++vus===3)return this.secours()}
   /* appareil modeste : on allège l'image plutôt que de saccader */
   if(d<6000){this.moy=this.moy*.92+Math.min(d,400)*.08;if(++n>(this.moy>90?3:50)&&this.moy>(this.cpu?48:27)){n=0;if(!this.cpu&&this.moy>45&&this.q<.6)return this.secours();if(this.q>.45){this.q*=.75;this.moy=16;this.taille(this.w,this.h,this.o)}}
    else if(n>360&&this.moy<18.5&&this.q<1&&(this.rem=(this.rem||0)+1)<6){n=0;this.q=Math.min(1,this.q/.75);this.taille(this.w,this.h,this.o)}}};this.raf=requestAnimationFrame(f)}
 pause(){if(this.wk){this.raf=0;return this.w&&this.dit(false)}cancelAnimationFrame(this.raf);this.raf=0}
 /* ---------- Calcul sans carte graphique ---------- */
 tailleCPU(){const{w,h}=this,k=Math.min(1.5,Math.sqrt(120000/(w*h)))*this.q,W=Math.round(w*k),H=Math.round(h*k);if(this.cv){this.cv.width=W;this.cv.height=H;this.c2=this.cv.getContext('2d')}this.im=new ImageData(W,H);this.F=new Float32Array(W*H);const a=this.w4=Math.ceil(W/4)+1,b=this.h4=Math.ceil(H/4)+1;this.G1=new Float32Array(a*b);this.G2=new Float32Array(a*b);if(this.nb>3)this.dessin()}
 pasCPU(dt,am,br,v0){const{X,Y,Z,M,T,V,N,p,t}=this,sm=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)},hx=p.h*am*2,fs=this.fs,L=this.L,tb=e=>{const a=e*64,i=a|0;return L[i]+(L[i+1]-L[i])*(a-i)};
  for(let q=0;q<this.nb;q++){const j=((this.tete-q+T)%T)*M;if(Y[j]>1.12&&Y[j+(M>>1)]>1.12)continue;for(let i=j;i<j+M;i++){const x=X[i],y=Y[i],z=Z[i],px=x+.35*z*p.c,py=y+z*p.c;let u=0,v=v0;
    for(let k=0;k<N*4;k+=4){const G=V[k+2];if(!G)continue;const a=px-V[k],b=py-V[k+1],s=a*a+b*b+1e-9,e=s*V[k+3],c=(e>=8?G:G*tb(e))/s;u-=b*c;v+=a*c}
    const h=sm(0,.5,y),m=sm(.02,.22,y)*(1-sm(.3,.6,y)),f=fs-y*11;u+=br*h+am*m*Math.sin(f)+h*(.010*Math.sin(y*9.1-t*1.1+z*13)+.008*Math.sin(z*43+y*15-t*1.3)+.006*Math.sin(y*31+z*19+t*.7));v+=h*(.009*Math.sin(x*29+z*23+t*.6)+.006*Math.sin(x*51-z*37-t*.9));
    const w=hx*m*Math.cos(f)+h*(.014*Math.cos(y*8.3-t*.9+x*12)+.012*Math.sin(x*39+y*12+t*.8))+z*p.e*1.3*sm(.03,.34,y)*(1-sm(.07,.19,Math.abs(z)));X[i]=x+u*dt;Y[i]=y+v*dt;Z[i]=z+w*dt}}
  const pas=this.vie/T;this.acc+=dt;while(this.acc>=pas){this.acc-=pas;this.tete=this.nb?(this.tete+1)%T:0;this.nb=Math.min(T,this.nb+1);this.tot++;const j=this.tete*M,R=.0042*p.l,a0=t*.35,ca=Math.cos(a0),sa=Math.sin(a0);for(let i=0;i<M;i++){const a=i/M*6.28318,m=1+.16*Math.sin(3*a+t*.7),x=Math.cos(a)*R*m,z=Math.sin(a)*R*p.p*m;X[j+i]=x*ca-z*sa;Y[j+i]=(v0+p.g*.45)*this.acc;Z[j+i]=x*sa+z*ca}}}
 dessinCPU(){const{X,Y,Z,M,T,nb,F,G1,G2,w4,h4,im,coul}=this,W=im.width,H=im.height,E=this.o.ech*H,ox=this.o.x*W,oy=this.o.y*H,D=im.data;F.fill(0);G1.fill(0);
  const PX=this.PX||(this.PX=new Float32Array(M*T)),PY=this.PY||(this.PY=new Float32Array(M*T));for(let q=0;q<nb;q++){const j=((this.tete-q+T)%T)*M;for(let i=j;i<j+M;i++){const z=Z[i],y=Y[i],b=Math.min(1,Math.max(0,y/.09)),k=(1+z*.4)*E;PX[i]=ox+(X[i]*.94+z*.42)*(.42+.58*b*b*(3-2*b))*k;PY[i]=oy-(y+z*.10)*k}}
  /* chaque maille du voile dépose sa fumée sur les pixels qu'elle couvre */
  const mE=E*E/(M*T);for(let q=0;q<nb-1;q++){const a=((this.tete-q+T)%T)*M,b=((this.tete-q-1+2*T)%T)*M,k=q/T,seq=(this.tot-q)/T*6.283,v=Math.min(1,(1-k)*3.2)*Math.min(1,k*70+.1)*Math.min(1,(nb-q)/18)*this.dens;
   for(let i=0;i<M;i++){const i2=(i+1)%M,x0=PX[a+i],y0=PY[a+i],x1=PX[a+i2],y1=PY[a+i2],x2=PX[b+i],y2=PY[b+i],x3=PX[b+i2],y3=PY[b+i2],S=Math.abs((x3-x0)*(y2-y1)-(y3-y0)*(x2-x1))*.5;if(S<1e-4)continue;
    const an=i/M*6.28318,st=1+.32*Math.sin(5*an+seq*2.1)+.28*Math.sin(9*an-seq*3.7+1),d=Math.min(.6,.046*Math.pow(mE/S,.70))*Math.max(.15,st)*v,na=Math.min(14,Math.ceil(Math.max(Math.abs(x1-x0)+Math.abs(y1-y0),Math.abs(x3-x2)+Math.abs(y3-y2)))+1),nn=Math.min(14,Math.ceil(Math.max(Math.abs(x2-x0)+Math.abs(y2-y0),Math.abs(x3-x1)+Math.abs(y3-y1)))+1),m=d*S/(na*nn);
    for(let e=0;e<na;e++){const s=(e+.5)/na,ax=x0+(x1-x0)*s,ay=y0+(y1-y0)*s,bx=x2+(x3-x2)*s-ax,by=y2+(y3-y2)*s-ay;for(let g=0;g<nn;g++){const r=(g+.5)/nn,x=ax+bx*r-.5,y=ay+by*r-.5;if(x<0||y<0||x>=W-1||y>=H-1)continue;const xi=x|0,yi=y|0,fx=x-xi,fy=y-yi,o=yi*W+xi,m1=m*(1-fy),m2=m*fy;F[o]+=m1*(1-fx);F[o+1]+=m1*fx;F[o+W]+=m2*(1-fx);F[o+W+1]+=m2*fx}}}}
  /* brume : copie réduite et floutée */
  for(let y=0,o=0;y<H;y++){const r=(y>>2)*w4;for(let x=0;x<W;x++,o++)if(F[o])G1[r+(x>>2)]+=F[o]*.0625}
  for(let n=0;n<3;n++){for(let y=0;y<h4;y++)for(let x=0,o=y*w4;x<w4;x++,o++)G2[o]=(G1[o]*2+(x?G1[o-1]:0)+(x<w4-1?G1[o+1]:0))*.25;for(let y=0,o=0;y<h4;y++)for(let x=0;x<w4;x++,o++)G1[o]=(G2[o]*2+(y?G2[o-w4]:0)+(y<h4-1?G2[o+w4]:0))*.25}
  const lit=(x,y)=>{x=x/4-.375;y=y/4-.375;if(x<0||y<0||x>=w4-1||y>=h4-1)return 0;const i=x|0,j=y|0,a=x-i,b=y-j,o=j*w4+i;return(G1[o]*(1-a)+G1[o+1]*a)*(1-b)+(G1[o+w4]*(1-a)+G1[o+w4+1]*a)*b},[c0,c1,c2]=coul,{f0,f1}=this.o,li=Math.min(H-1,Math.ceil(oy)+2);D.fill(0);
  for(let y=1;y<li;y++){const hy=(oy-y)/E,mel=Math.min(.6,.12+.38*Math.max(0,hy)),flo=Math.min(1,.25+Math.max(0,hy)*1.1);let ef=(1-y/H-f0)/(f1-f0);ef=ef<0?0:ef>1?1:ef;ef=1-ef*ef*(3-2*ef);if(!ef)continue;
   for(let x=1,o=y*W+1;x<W-1;x++,o++){const g=lit(x,y);if(g<.002)continue;const c=F[o],vo=(F[o-1]+F[o+1]+F[o-W]+F[o+W])*.15+(F[o-W-1]+F[o-W+1]+F[o+W-1]+F[o+W+1])*.10,d=((c*(1-flo*.8)+vo*flo*.8)*(1-mel)+g*mel)*ef;if(d<.002)continue;
    const a=(1-Math.exp(-d*1.25))*.93,om=lit(x-W*.03,y-W*.038)+lit(x-W*.06,y-W*.076),l=.62+.48*Math.exp(-om*1.1),u=Math.min(1,Math.max(0,(a-.05)/.5)),k=o*4,dx=(x-ox)/E*900,dy=(y-oy)/E*900,ch=Math.exp(-(dx*dx+dy*dy)*.004)*this.nuit;
    D[k]=255*(c0*(.8+.2*u)*l+.55*ch);D[k+1]=255*(c1*(.92+.08*u)*l+.2*ch);D[k+2]=255*(c2*(1.1-.1*u)*l);D[k+3]=a*255+Math.random()*.9}}
  if(this.c2)this.c2.putImageData(im,0,0)}
 avance(s){for(let i=0;i<s*60;i++)this.pas(1/60)}
};
if(typeof document==='undefined'){const f=new Fumee(null);let go=false,der=0,cle='',l=0,n=0,min=0;const tour=()=>{if(!go){min=0;return}const t=performance.now(),d=der?Math.min(.07,(t-der)/1000):.033;der=t;if(d>.04){f.pas(d/2);f.pas(d/2)}else f.pas(d);f.dessin();const c=performance.now()-t;l=l*.9+c*.1;if(++n>25&&l>38&&f.q>.6){n=0;l=20;f.q*=.8;f.tailleCPU()}
  const{width:W,height:H,data}=f.im,b=data.slice().buffer;postMessage({W,H,b,l,nb:f.nb},[b]);min=setTimeout(tour,Math.max(4,33-c))};
 onmessage=e=>{const m=e.data;f.coul=m.coul;f.dens=m.dens;f.nuit=m.nuit;const k=JSON.stringify([m.w,m.h,m.o]);if(k!==cle){cle=k;f.taille(m.w,m.h,m.o)}go=m.go;if(go&&!min){der=0;min=setTimeout(tour,0)}}}
