/* Lumière et matière des perles, pixel par pixel. Chargé par la page et par un worker, pour ne jamais bloquer le doigt. */
{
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
function perle(mat,S,v,b=1){const Y=Math.max(4,Math.round(S*b)),D=new Uint8ClampedArray(S*Y*4),R=S/2-1,Ry=Y/2-1,gold=mat==='or',T=TEX[mat]||TEX.nacre,a=v*2.1+.4,ca=Math.cos(a),sa=Math.sin(a),out=c=>255*Math.pow(1-Math.exp(-1.7*c),1/1.75);
 for(let j=0,o=0;j<Y;j++)for(let i=0;i<S;i++,o+=4){const x=(i+.5-S/2)/R,y=(j+.5-Y/2)/Ry,q=x*x+y*y,d=Math.sqrt(q),al=cl((1-d)*Math.min(R,Ry)*(b<1?1.4:1)+.6);if(!al)continue;
  const z=Math.sqrt(Math.max(.0004,1-Math.min(q,.9996)));let nx=x,ny=y/b,nz=z;
  if(gold){const th=Math.atan2(x,z),band=b<1?1:sm(.16,.22,Math.abs(y))*sm(.97,.8,Math.abs(y));nx+=.42*Math.sin(th*(b<1?22:18))*band;if(b===1)ny+=.9*(sm(.13,.17,Math.abs(y))-sm(.17,.23,Math.abs(y)))*Math.sign(y)}
  const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const rx=2*nz*nx,ry=2*nz*ny,rz=2*nz*nz-1,ao=.3+.7*sm(0,.6,z);let r,g,u;
  if(gold){const e=Math.min(3,env(rx,ry,rz,.1)*1.5)*(.22+.78*sm(.02,.42,Math.abs(ry+.1)))*(.35+.65*sm(0,.45,z))+.05;r=e;g=Math.pow(e,1.18)*.56;u=Math.pow(e,1.6)*.17}
  else{const m=T(x*ca-z*sa+v*5+11,y+v*3+7,x*sa+z*ca+13,nz),L=nx*K1[0]+ny*K1[1]+nz*K1[2],df=.1-.07*ny+1.3*Math.pow(cl(L*.86+.14),1.5),tr=Math.pow(cl(nx*.5+ny*.66+nz*.36),2.4)*.62+.05,f=m[3]+(1-m[3])*.55*Math.pow(1-nz,5),e=env(rx,ry,rz,m[4])*f;
   r=(m[0]*df+m[5]*tr)*ao+e;g=(m[1]*df+m[6]*tr)*ao+e*.98;u=(m[2]*df+m[7]*tr)*ao+e*.95}
  D[o]=out(r);D[o+1]=out(g);D[o+2]=out(u);D[o+3]=255*al}
 return D}
self.perle=perle;
/* Encensoir en or, tourné comme une vraie coupe : profil lissé, lancer de rayons, cendre, bâton et braise. Repère 100 x 160. */
self.encensoir=function(S){const k=S/160,W=Math.round(100*k),H=S,D=new Uint8ClampedArray(W*H*4),st=.15,ct=Math.sqrt(1-st*st),PY=118.5,
  P=[[0,118.2],[20,118.4],[33.4,118.7],[34.4,114.5],[35.2,112.4],[36.8,111.700],[38.4,112.7],[38.1,114.8],[37.1,116.2],[37.9,118.5],[37.6,123],[35.2,129.5],[30.5,135.8],[23.5,140.8],[15.5,144],[9,145.6],[6.6,146.8],[8.8,148],[9,149],[6.8,150.2],[8,151.5],[13.5,153],[20.5,154],[23.4,155],[23.6,156.2],[22,156.800],[0,156.800]],Q=[];
 for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)],sharp=i<2||i>24;for(let t=0;t<1;t+=.25){if(sharp&&t)break;const h=n=>.5*(2*b[n]+(c[n]-a[n])*t+(2*a[n]-5*b[n]+4*c[n]-d[n])*t*t+(3*b[n]-a[n]-3*c[n]+d[n])*t*t*t);Q.push(sharp?b:[Math.max(0,h(0)),h(1)])}}Q.push(P[P.length-1]);
 /* carte des distances au profil */
 const gx=176,gy=208,G=new Float32Array(gx*gy),x0=-1,y0=108,u=.25;for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const x=x0+i*u,y=y0+j*u;let m=1e9,c=1;for(let n=0,l=Q.length-1;n<Q.length;l=n++){const a=Q[n],b=Q[l],ex=b[0]-a[0],ey=b[1]-a[1],wx=x-a[0],wy=y-a[1],axe=a[0]<.01&&b[0]<.01,t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey||1)),dx=wx-ex*t,dy=wy-ey*t;if(!axe)m=Math.min(m,dx*dx+dy*dy);const A=y>=a[1],B=y<b[1],C=ex*wy>ey*wx;if(A&&B&&C||!A&&!B&&!C)c=-c}G[j*gx+i]=(x<0?-1:c)*Math.sqrt(m)}
 const sd=(R,y)=>{const a=cl((R-x0)/u,0,gx-1.01),b=cl((y-y0)/u,0,gy-1.01),i=a|0,j=b|0,p=a-i,q=b-j,o=j*gx+i;return mx(mx(G[o],G[o+1],p),mx(G[o+gx],G[o+gx+1],p),q)+Math.max(0,R-42)+Math.max(0,y0-y)+Math.max(0,y-159)};
 const out=c=>Math.pow(1-Math.exp(-1.7*c),1/1.75),ss=2,Lx=-.5,Ly=-.62,Lz=.6;
 for(let j=0,o=0;j<H;j++)for(let i=0;i<W;i++,o+=4){let r=0,g=0,b=0,A=0;for(let q=0;q<ss*ss;q++){const X0=(i+(q%ss+.5)/ss)/k-50,Y0=(j+((q/ss|0)+.5)/ss)/k,X=X0/.4,Y=158-(158-Y0)/.4;let cr=0,cg=0,cb=0,al=0;
   /* ombre douce sous le pied */
   {const e=Math.hypot(X/30,(Y-156.500)/4.2);al=.3*sm(1,.1,e)}
   if(Y>106){/* rayon : la caméra regarde un peu de haut */
    let t=0,hit=0,x=X,y=0,z=0;const yb=PY+(Y-PY)*ct-45*st,zb=(Y-PY)*st+45*ct;for(let n=0;n<70;n++){y=yb+t*st;z=zb-t*ct;const d=sd(Math.hypot(x,z),y);if(d<.03){hit=1;break}t+=Math.max(.04,d*.8);if(t>95)break}
    if(hit){al=1;const R=Math.hypot(x,z)||1e-4,e=.3,dr=sd(R+e,y)-sd(R-e,y),dy=sd(R,y+e)-sd(R,y-e),an=Math.atan2(x,z);let nx=dr*x/R,ny=dy,nz=dr*z/R;
     if(R<33.600&&y<119.600){/* cendre : grains gris, creux et bosses, lueur près du bâton */
      const n1=fbm(x*.4,3,z*.16),n2=noise3(x*1.6,7,z*.5),n3=noise3(x*4.5,9,z*1.1),h=.30+.34*n1+.26*n2*n2+.22*(n3-.5),mo=sm(9,0,R),lu=(.55+.45*sm(20,-34,x))*sm(35,27,R),gl=Math.exp(-R*R*.010)*.05;cr=h*.74*lu*(1+.35*mo)+gl*1.6;cg=h*.69*lu*(1+.35*mo)+gl*.5;cb=h*.65*lu*(1+.35*mo)+gl*.1}
     else{/* or ciselé : pétales sur la panse, perlage sous le bord */
      const tg0=R>35.6?1:0,pet=sm(121,125,y)*sm(143,137,y),tg=sm(115.300,116,y)*sm(117.400,116.700,y),ft=sm(152,153,y)*sm(155,154.200,y),c1=Math.cos(an),s1=Math.sin(an),pa=an*9,arc=Math.abs(Math.sin(pa)),bo=(.50*Math.sin(pa*2)*pet+.75*Math.sin(an*52)*tg*tg0+.40*Math.sin(an*20)*ft);nx+=bo*c1;nz-=bo*s1;ny+=pet*.35*(sm(.5,1,arc)-.4);
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;/* repère caméra */const cy=ny*ct+nz*st,cz=nz*ct-ny*st,rx=2*cz*nx,ry=2*cz*cy,rz=2*cz*cz-1,gr=.94+.12*noise3(x*1.4,y*1.4,z*1.4),oc=(.35+.65*sm(-.05,.5,cz))*(R<13&&y>143?.55+.45*sm(5,12,R):1)*(R<35.500&&y<119?.35+.65*sm(118.500,112.500,y):1);
      const v=Math.min(3.2,env(rx,ry,rz,.16)*1.35+.55*Math.pow(cl(nx*Lx+cy*Ly+cz*Lz),6))*(.25+.75*sm(.02,.5,Math.abs(ry+.12)))*oc*gr+.045;/* bronze sombre et patiné : il ne doit pas attirer l'œil */const w=.03+Math.min(v,1.5)*.13;cr=w;cg=w*.70;cb=w*.46}}}
   /* bâton : tige de bambou, pâte d'encens grenue, anneau de braise, cendre qui se courbe */
   if(Y0<142.200){const nu=Y0>124,cou=Y0<7.6?(7.6-Y0):0,cx=.020*cou*cou+.05*cou*0,rg=(nu?.52:.98)*(Y0<7.6?.92+.10*(noise3(X0*2,Y0*2.2,3)-.5)*4:1)+(nu?0:.10*(noise3(X0*3,Y0*1.8,1)-.5)),d=X0-cx;
    if(Y0>1.6+.5*noise3(X0*4,1,1)&&Math.abs(d)<rg){const a=d/rg,nz=Math.sqrt(1-a*a),li=.16+.95*Math.pow(cl(a*-.62+nz*.62),1.300)+.22*sm(.6,1,a),n=noise3(d*5+9,Y0*4.500,nz*4),n2=noise3(d*2,Y0*.9,5);al=1;
     if(Y0<7){const h=(.42+.42*n+.18*n2)*li*(n>.78?.55:1);cr=h*.95+.10*sm(4,7,Y0);cg=h*.93+.03*sm(4,7,Y0);cb=h*.93}
     else if(Y0<9.600){const c=sm(9.600,8.600,Y0+n*.8)*sm(6.700,7.500,Y0+n2*.6),f=.35+1.5*n*n;cr=c*(2.4*f+.7)+.05;cg=c*(.95*f*f+.10)+.03;cb=c*.16*f+.02}
     else if(nu){const h=li*(.75+.35*noise3(d*7,Y0*.35,2));cr=.52*h;cg=.31*h;cb=.14*h}
     else{const h=li*(.55+.75*n)*(.75+.4*n2)*mx(.35,1,sm(9.500,14,Y0)),gl=.35*Math.exp(-(Y0-9.500)*.55);cr=.25*h+gl;cg=.125*h+gl*.28;cb=.070*h+gl*.04}}}
   r+=out(cr)*al;g+=out(cg)*al;b+=out(cb)*al;A+=al}
  if(A){D[o]=255*r/A;D[o+1]=255*g/A;D[o+2]=255*b/A;D[o+3]=255*A/ss/ss}}
 return{D,W,H}};
if(typeof document==='undefined')onmessage=e=>{const{id,mat,S,v,b}=e.data;if(mat==='encensoir'){const r=encensoir(S);return postMessage(r,[r.D.buffer])}const D=perle(mat,S,v,b);postMessage({id,D},[D.buffer])};
}
