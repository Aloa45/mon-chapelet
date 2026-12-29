/* Fumée d'encens. Un voile de fumée en 3D (un fin tube de points émis par la braise) est porté par l'air :
   il monte tout droit, puis des tourbillons invisibles l'enroulent. Là où le voile se replie, il paraît plus dense, comme en vrai.
   Douze mouvements se suivent en se fondant l'un dans l'autre. */
self.MOUVEMENTS={
 //        haut du fil calme, tourbillons : force, taille, rythme(s), sorte ; ondulation : ampleur, vitesse ; torsion ; brise ; forme du fil
 fil:      {nom:'Fil calme',ev:0.42,     h:.56,s:.10,t:.085,e:1.5,k:'alt', o:.010,w:.5, tw:.5, b:0,    p:.35,l:1},
 onde:     {nom:'Ondulation',ev:0.55,    h:.34,s:.11,t:.10, e:1.5,k:'alt', o:.046,w:1.05,tw:.3,b:0,    p:.45,l:1.1},
 volutes:  {nom:'Volutes',ev:0.62,       h:.24,s:.24,t:.085,e:.92,k:'alt', o:.022,w:.9, tw:.4, b:0,    p:.5, l:1},
 spirale:  {nom:'Spirale',ev:0.55,       h:.30,s:.15,t:.095,e:1.2,k:'tour',o:.052,w:1.7,tw:1.6,b:0,    p:.3, l:1, helice:1},
 champi:   {nom:'Champignon',ev:1.5,    h:0.34,s:0.48,t:0.066,e:1.8,k:'rond',o:.008,w:.4, tw:.2, b:0,    p:.8, l:1.7},
 soie:     {nom:'Voile de soie',ev:0.62, h:.36,s:.12,t:.12, e:1.5,k:'tour',o:.040,w:.7, tw:.9, b:.008, p:.10,l:3.2},
 tresse:   {nom:'Tresse',ev:0.5,        h:.36,s:.12,t:.07, e:1.0,k:'alt', o:.030,w:2.9,tw:3.2,b:0,    p:.12,l:2, helice:1},
 brise:    {nom:'Brise douce',ev:0.6,   h:.22,s:.18,t:.09, e:1.1,k:'alt', o:.030,w:.8, tw:.5, b:.030, p:.4, l:1.1},
 retour:   {nom:'Brise qui tourne',ev:0.62,h:.24,s:.17,t:.10,e:1.2,k:'alt',o:.045,w:.6, tw:.6, b:-.026,p:.4, l:1.2},
 jumelles: {nom:'Boucles jumelles',ev:1.4,h:0.32,s:0.34,t:0.056,e:1.6,k:'duo',o:.010,w:.5, tw:.2, b:0,    p:.7, l:1.7},
 souffle:  {nom:'Respiration',ev:1.3,   h:0.38,s:0.36,t:0.08,e:2.1,k:'rond',o:.030,w:.55,tw:.6, b:0,    p:.5, l:1.6,resp:.32},
 nuage:    {nom:'Nuage léger',ev:0.75,   h:.20,s:.17,t:.060,e:.60,k:'tour',o:.030,w:.9, tw:.8, b:.006, p:.4, l:1.4}};
self.Fumee=class{
 constructor(cv){this.cv=cv;this.M=30;this.T=250;this.vie=7.6;this.t=Math.random()*100;this.V=[];this.raf=0;this.noms=Object.keys(MOUVEMENTS);this.file=[];this.p={...MOUVEMENTS.fil};this.cible='fil';this.reste=9;this.prochain=.5;this.cote=1;
  const n=this.M*this.T;this.X=new Float32Array(n);this.Y=new Float32Array(n);this.Z=new Float32Array(n);this.tete=0;this.nb=0;this.acc=0;this.B=new Float32Array(n*3);this.A=new Float32Array((this.M)*(this.T));this.lent=0;this.pair=0;this.coul=[.93,.91,.95];this.dens=1;
  this.ok=this.gl0();cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=false});cv.addEventListener('webglcontextrestored',()=>{this.ok=this.gl0();this.taille(this.w,this.h,this.o)})}
 gl0(){const g=this.g=this.cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,powerPreference:'low-power',preserveDrawingBuffer:!!self.TEST});if(!g)return false;
  this.demi=!!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'));g.getExtension('OES_texture_float_linear');
  const S=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,'#version 300 es\nprecision highp float;'+s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(o));return o},P=(v,f)=>{const p=g.createProgram();g.attachShader(p,S(g.VERTEX_SHADER,v));g.attachShader(p,S(g.FRAGMENT_SHADER,f));g.linkProgram(p);return p};
  this.p1=P('in vec3 a;out float d;uniform vec4 u;void main(){d=a.z;gl_Position=vec4(a.xy*u.xy+u.zw,0.,1.);}','in float d;out vec4 o;uniform float m;void main(){o=vec4(d*m,0.,0.,1.);}');
  /* rendu : le voile se diffuse en montant, puis la densité devient lumière et opacité */
  this.p2=P('out vec2 v;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}',`in vec2 v;out vec4 o;uniform sampler2D s;uniform vec2 px;uniform vec3 c;uniform vec4 q;uniform float m;
   float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
   void main(){float y=clamp((v.y-q.x)/q.y,0.,1.5);float n=h(gl_FragCoord.xy*.017);
    float R=.95+y*y*5.5;float d=texture(s,v).r*.1,k=.1;
    for(int i=0;i<28;i++){float f=float(i)+.5,r=sqrt(f/28.),a=f*2.39996+n*1.1;float g=exp(-r*r*1.6);d+=texture(s,v+vec2(cos(a),sin(a))*r*R*px).r*g*.12;k+=g*.12;}
    d=d/k*m;d*=1.-smoothstep(q.z,q.w,v.y);
    float a=1.-exp(-d);a*=.9;vec3 t=mix(c*vec3(.90,.95,1.03),c,smoothstep(0.,.55,a));
    a=max(0.,a+(n-.5)/255.);o=vec4(min(t,1.)*a,a);}`);
  this.vb=g.createBuffer();this.ib=g.createBuffer();const I=[],M=this.M;for(let j=0;j<this.T-1;j++)for(let i=0;i<M;i++){const a=j*M+i,b=j*M+(i+1)%M;I.push(a,b,a+M,b,b+M,a+M)}
  this.va=g.createVertexArray();g.bindVertexArray(this.va);g.bindBuffer(g.ARRAY_BUFFER,this.vb);g.bufferData(g.ARRAY_BUFFER,this.B.byteLength,g.DYNAMIC_DRAW);const l=g.getAttribLocation(this.p1,'a');g.enableVertexAttribArray(l);g.vertexAttribPointer(l,3,g.FLOAT,false,0,0);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,this.ib);g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint16Array(I),g.STATIC_DRAW);g.bindVertexArray(null);this.vide=g.createVertexArray();
  this.tx=g.createTexture();this.fb=g.createFramebuffer();this.U={};for(const[p,L]of[['p1',['u','m']],['p2',['s','px','c','q','m']]])for(const n of L)this.U[p+n]=g.getUniformLocation(this[p],n);return true}
 /* o : {x,y} position de la braise en fraction, ech : hauteur du panache en fraction, f0/f1 : zone où la fumée s'efface */
 taille(w,h,o){this.w=w;this.h=h;this.o=o;if(!this.ok||!w||!h)return;const g=this.g,k=Math.min(2,self.devicePixelRatio||1),W=Math.round(w*k),H=Math.round(h*k);this.cv.width=W;this.cv.height=H;
  g.bindTexture(g.TEXTURE_2D,this.tx);if(this.demi)g.texImage2D(g.TEXTURE_2D,0,g.R16F,W,H,0,g.RED,g.HALF_FLOAT,null);else g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,W,H,0,g.RGBA,g.UNSIGNED_BYTE,null);
  for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.tx,0);
  if(this.demi&&g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){this.demi=false;return this.taille(w,h,o)}g.bindFramebuffer(g.FRAMEBUFFER,null);if(this.nb)this.dessin()}
 /* enchaîne les mouvements dans un ordre toujours différent */
 suivant(){if(!this.file.length){this.file=this.noms.filter(n=>n!==this.cible);for(let i=this.file.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[this.file[i],this.file[j]]=[this.file[j],this.file[i]]}}this.cible=this.file.pop();this.reste=13+Math.random()*9}
 pas(dt){const c=MOUVEMENTS[this.cible],p=this.p,t=this.t+=dt,f=1-Math.exp(-dt/2.2);for(const k of['ev','h','s','t','e','o','w','tw','b','p','l'])p[k]+=(c[k]-p[k])*f;p.helice=(p.helice||0)+((c.helice||0)-(p.helice||0))*f;p.resp=(p.resp||0)+((c.resp||0)-(p.resp||0))*f;
  if(!this.fixe&&(this.reste-=dt)<0)this.suivant();
  this.fo=(this.fo||0)+dt*p.w*2.2;this.ft=(this.ft||0)+dt*p.tw;const v0=.150*(1+p.resp*Math.sin(t*.95));
  const br=p.b*(.75+.25*Math.sin(t*.31))+.007*Math.sin(t*.17+1)+.005*Math.sin(t*.43);
  /* naissance des tourbillons, là où le fil calme se rompt, au milieu de la fumée */
  if((this.prochain-=dt)<0){this.prochain=p.e*(.75+Math.random()*.5);const y=p.h*(.92+Math.random()*.16),x=this.milieu(y),s=p.s*(.8+Math.random()*.4),r=p.t*(.85+Math.random()*.35);this.cote=-this.cote;
   const n=(sg,dx)=>{const a=(Math.random()-.5)*1.1,b=(Math.random()-.5)*.7;this.V.push({x:x[0]+dx,y,z:x[1],ax:Math.sin(a),ay:Math.sin(b)*.6,az:Math.cos(a)*Math.cos(b)*sg,s,r,a:0,rond:0})};
   if(c.k==='alt')n(this.cote,this.cote*r*.42);else if(c.k==='tour'){const a=Math.random()*6.283;this.V.push({x:x[0]+Math.cos(a)*r*.4,y,z:x[1]+Math.sin(a)*r*.4,ax:Math.cos(a)*.75,ay:Math.random()-.5,az:Math.sin(a)*.9+.25*this.cote,s,r,a:0,rond:0})}
   else if(c.k==='rond')this.V.push({x:x[0],y,z:x[1],s:s*.62,r:r*.85,a:0,rond:1});else{n(1,-r*.75);n(-1,r*.75)}}
  for(const v of this.V){v.a+=dt;v.y+=v0*.93*dt;v.x+=br*this.haut(v.y)*dt;v.r+=.0045*dt;v.f=v.s*Math.min(1,v.a/1.3)*Math.exp(-v.a/5.5)}this.V=this.V.filter(v=>v.y<1.5&&v.a<11);
  const{X,Y,Z,M,T}=this,V=this.V,nv=V.length,wv=p.o,w1=this.fo;
  for(let q=0;q<this.nb;q++){const j=((this.tete-q+T)%T)*M;
   let cx=0,cy=0,cz=0,rr=0;for(let i=j;i<j+M;i++){cx+=X[i];cy+=Y[i];cz+=Z[i]}cx/=M;cy/=M;cz/=M;for(let i=j;i<j+M;i+=5)rr+=Math.abs(X[i]-cx)+Math.abs(Z[i]-cz);rr/=M/5;
   /* le voile s'ouvre en montant : l'air ambiant s'y mélange */
   const ou=1.25*p.ev*this.haut(cy*1.5-p.h*.35)*Math.max(0,1-rr/.16);
   for(let i=j;i<j+M;i++){const x=X[i],y=Y[i],z=Z[i],g=this.haut(y);let u=br*g+(x-cx)*ou,v=v0,w=(z-cz)*ou;
    /* petites ondes lentes de l'air ambiant */
    const g2=g*(1+Math.max(0,y-.35)*2.2);u+=g2*(.012*Math.sin(y*9.1-t*1.1+z*13)+.011*Math.sin(z*41+y*13-t*1.3));w+=g2*(.013*Math.cos(y*8.3-t*.9+x*12)+.010*Math.sin(x*37+y*11+t*.8));v+=g2*(.012*Math.sin(x*31+z*23+t*.6)+.009*Math.sin(x*53-z*37-t*.9));
    for(let k=0;k<nv;k++){const o=V[k],b=y-o.y,R=o.r;if(b>3*R||b<-3*R)continue;const a=x-o.x,c=z-o.z,r2=(a*a+b*b+c*c)/(R*R);if(r2>8)continue;const e=o.f*Math.exp(-r2*.5);
     if(o.rond){const n=e/(R*R);u+=a*b*n;v+=e*(2-(a*a+c*c)/(R*R))*.55;w+=c*b*n}else{const n=e/R;u+=(o.ay*c-o.az*b)*n;v+=(o.az*a-o.ax*c)*n;w+=(o.ax*b-o.ay*a)*n}}
    X[i]=x+u*dt;Y[i]=y+v*dt;Z[i]=z+w*dt}}
  /* la braise émet un nouvel anneau */
  const pas=this.vie/T;this.acc+=dt;while(this.acc>=pas){this.acc-=pas;this.tete=(this.tete+1)%T;this.nb=Math.min(T,this.nb+1);const j=this.tete*M,r=.0034*p.l,a0=this.ft+this.acc,ca=Math.cos(a0),sa=Math.sin(a0),of=this.fo-this.acc*p.w*2.2;
   for(let i=0;i<M;i++){const a=i/M*6.28318,m=1+.18*Math.sin(3*a+t*.7),x=Math.cos(a)*r*m,z=Math.sin(a)*r*p.p*m;X[j+i]=x*ca-z*sa;Z[j+i]=x*sa+z*ca;Y[j+i]=v0*this.acc}
   this.C=this.C||new Float32Array(T*2);this.C[this.tete*2]=Math.sin(of)*wv;this.C[this.tete*2+1]=Math.cos(of)*wv*p.helice}
  /* balancement du fil : chaque anneau garde l'élan reçu à sa naissance */
  if(this.C)for(let q=0;q<this.nb;q++){const h=(this.tete-q+T)%T,j=h*M,g=Math.min(1,q/22)*Math.exp(-q/T*2.6),dx=this.C[h*2]*dt*g*.7,dz=this.C[h*2+1]*dt*g*.85;if(dx||dz)for(let i=j;i<j+M;i++){X[i]+=dx;Z[i]+=dz}}}
 haut(y){const a=Math.max(0,Math.min(1,y/.5));return a*a*(3-2*a)}
 milieu(y){let b=1e9,x=0,z=0;for(let q=0;q<this.nb;q+=3){const j=((this.tete-q+this.T)%this.T)*this.M,d=Math.abs(this.Y[j]-y);if(d<b){b=d;x=(this.X[j]+this.X[j+(this.M>>1)])/2;z=(this.Z[j]+this.Z[j+(this.M>>1)])/2}}return[x,z]}
 dessin(){if(!this.ok||!this.w)return;const g=this.g,{X,Y,Z,A,B,M,T,nb}=this,n=nb;if(n<3)return;
  /* densité = quantité de fumée d'une maille divisée par sa surface vue */
  const idx=q=>((this.tete-q+T)%T)*M,ech=this.o.ech*this.h;
  for(let q=0;q<n-1;q++){const a=idx(q),b=idx(q+1);for(let i=0;i<M;i++){const k=(i+1)%M,pa=1+Z[a+i]*.5,x1=X[b+k]-X[a+i],y1=Y[b+k]-Y[a+i],x2=X[b+i]-X[a+k],y2=Y[b+i]-Y[a+k];A[q*M+i]=Math.abs(x1*y2-y1*x2)*.5*pa}}
  const m0=.44*this.dens;
  for(let q=0;q<n;q++){const a=idx(q),f=q/T,q0=Math.max(0,q-1)*M,q1=Math.min(n-2,q)*M,vie=Math.min(1,(1-f)*4)*(1-.35*f)*Math.min(1,(n-q)/20)*(.55+.45*Math.min(1,q/14));
   for(let i=0;i<M;i++){const h=(i+M-1)%M,s=(A[q0+i]+A[q0+h]+A[q1+i]+A[q1+h])*.25,o=(q*M+i)*3;B[o]=X[a+i]*(1+Z[a+i]*.5);B[o+1]=Y[a+i];B[o+2]=Math.min(.8,m0*Math.pow(3.4e-6/(s+5e-7),.66))*vie}}
  const W=this.cv.width,H=this.cv.height,dm=this.demi?1:.25;g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,W,H);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE);
  g.useProgram(this.p1);g.uniform4f(this.U.p1u,2*ech/this.w,2*ech/this.h,this.o.x*2-1,1-this.o.y*2);g.uniform1f(this.U.p1m,dm);g.bindVertexArray(this.va);g.bindBuffer(g.ARRAY_BUFFER,this.vb);g.bufferSubData(g.ARRAY_BUFFER,0,B.subarray(0,n*M*3));g.drawElements(g.TRIANGLES,(n-1)*M*6,g.UNSIGNED_SHORT,0);
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.disable(g.BLEND);g.useProgram(this.p2);g.bindVertexArray(this.vide);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.tx);g.uniform1i(this.U.p2s,0);const R=ech/this.h/520;g.uniform2f(this.U.p2px,R*this.h/this.w,R);g.uniform3f(this.U.p2c,...this.coul);g.uniform4f(this.U.p2q,1-this.o.y,this.o.ech,this.o.f0,this.o.f1);g.uniform1f(this.U.p2m,1/dm);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.bindVertexArray(null)}
 marche(){if(this.raf||!this.ok)return;let der=0;const f=t=>{this.raf=requestAnimationFrame(f);if(this.lent>9&&(this.pair^=1))return;const dt=der?Math.min(.05,(t-der)/1000):.016;der=t;const a=performance.now();this.pas(dt);this.dessin();this.lent=this.lent*.95+(performance.now()-a)*.05};this.raf=requestAnimationFrame(f)}
 pause(){cancelAnimationFrame(this.raf);this.raf=0}
 avance(s){for(let i=0;i<s*30;i++)this.pas(1/30)}
};
