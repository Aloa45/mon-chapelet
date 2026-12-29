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
  this.ok=this.gl0();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false});cv.addEventListener('webglcontextrestored',()=>{this.zero();this.ok=this.gl0();this.taille(this.w,this.h,this.o)})}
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
    o=vec4(min(.6,.046*pow(d,.70))*max(.12,s)*v*m.z,0.,0.,1.);}`);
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
 taille(w,h,o){this.w=w;this.h=h;this.o=o;if(!this.ok||!w||!h)return;const g=this.g,k=Math.min(2,self.devicePixelRatio||1)*this.q,W=Math.round(w*k),H=Math.round(h*k);this.cv.width=W;this.cv.height=H;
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
  if(!this.ok)return;const g=this.g,B=this.bf,C=this.M+1,s=B[this.reli],d=B[1-this.reli];
  g.useProgram(this.p0);g.uniform4fv(this.U.p0V,V);g.uniform4f(this.U.p0e,t%1000,dt,v0,br);g.uniform4f(this.U.p0f,am,this.fs%6.28318,0,0);g.uniform4f(this.U.p0r,p.h,p.c,p.e,0);
  g.bindVertexArray(s.va);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,this.tf);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,d.b);g.enable(g.RASTERIZER_DISCARD);g.beginTransformFeedback(g.POINTS);g.drawArrays(g.POINTS,0,(this.nb<this.T?Math.min(this.T,this.nb+1):this.T)*C);g.endTransformFeedback();g.disable(g.RASTERIZER_DISCARD);g.bindBufferBase(g.TRANSFORM_FEEDBACK_BUFFER,0,null);g.bindTransformFeedback(g.TRANSFORM_FEEDBACK,null);g.bindVertexArray(null);this.reli=1-this.reli;
  /* la braise émet de nouveaux anneaux de fumée */
  const pas=this.vie/this.T;this.acc+=dt;g.bindBuffer(g.ARRAY_BUFFER,d.b);while(this.acc>=pas){this.acc-=pas;this.tete=this.nb?(this.tete+1)%this.T:0;this.nb=Math.min(this.T,this.nb+1);this.tot++;const R=.0042*p.l,a0=t*.35-this.acc*.35,ca=Math.cos(a0),sa=Math.sin(a0),X=this.anneau,y=(v0+p.g*.45)*this.acc;
   for(let i=0;i<C;i++){const a=i%this.M/this.M*6.28318,m=1+.16*Math.sin(3*a+t*.7)+.08*Math.sin(5*a-t*1.1),x=Math.cos(a)*R*m,z=Math.sin(a)*R*p.p*m;X[i*3]=x*ca-z*sa;X[i*3+1]=y;X[i*3+2]=x*sa+z*ca}g.bufferSubData(g.ARRAY_BUFFER,this.tete*C*12,X)}g.bindBuffer(g.ARRAY_BUFFER,null)}
 dessin(){if(!this.ok||!this.w||this.nb<4)return;const g=this.g,U=this.U,T=this.T,nb=this.nb,W=this.cv.width,H=this.cv.height,E=this.o.ech*H,dm=this.demi?1:.22;
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);g.useProgram(this.p1);
  g.uniform4f(U.p1u,2*E/W,2*E/H,this.o.x*2-1,1-this.o.y*2);g.uniform3i(U.p1n,this.tete,this.tot%60000,0);g.uniform1f(U.p1s,this.acc/(this.vie/T));g.uniform3f(U.p1m,E*E,nb<T?nb/T:1.1,this.dens*dm);
  g.bindVertexArray(this.bf[this.reli].va);const l=this.M*6,a=(this.tete-nb+1+T)%T,n=nb-1,n1=Math.min(n,T-a);g.drawElements(g.TRIANGLES,n1*l,g.UNSIGNED_INT,a*l*4);if(n>n1)g.drawElements(g.TRIANGLES,(n-n1)*l,g.UNSIGNED_INT,0);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.BLEND);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tx);g.generateMipmap(g.TEXTURE_2D);
  g.useProgram(this.p2);g.bindVertexArray(this.vide);g.uniform1i(U.p2s,0);g.uniform4f(U.p2px,1/W,1/H,Math.max(.6,E/900),0);g.uniform3f(U.p2c,...this.coul);g.uniform4f(U.p2q,1-this.o.y,this.o.ech,this.o.f0,this.o.f1);g.uniform4f(U.p2m,1/dm,this.nuit,this.o.x,0);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.bindVertexArray(null)}
 marche(){if(this.raf||!this.ok)return;let der=0,r=0,n=0;const f=t=>{const h=this.q<.9?1/30:1/60;this.raf=requestAnimationFrame(f);const d=der?t-der:16;der=t;const a=performance.now();r=Math.min(.05,r+d/1000);while(r>=h*.98){this.pas(h);r-=h}this.dessin();this.lent=this.lent*.95+(performance.now()-a)*.05;
   /* appareil modeste : on allège l'image plutôt que de saccader */
   if(d<200){this.moy=this.moy*.97+d*.03;if(++n>90&&this.moy>27&&this.q>.5){n=0;this.q*=.8;this.moy=16;this.taille(this.w,this.h,this.o)}}};this.raf=requestAnimationFrame(f)}
 pause(){cancelAnimationFrame(this.raf);this.raf=0}
 avance(s){for(let i=0;i<s*60;i++)this.pas(1/60)}
};
