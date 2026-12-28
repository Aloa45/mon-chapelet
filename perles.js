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
if(typeof document==='undefined')onmessage=e=>{const{id,mat,S,v,b}=e.data,D=perle(mat,S,v,b);postMessage({id,D},[D.buffer])};
}
