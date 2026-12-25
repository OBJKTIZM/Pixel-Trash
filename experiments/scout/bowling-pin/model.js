import * as THREE from "three";

const SIDES = 14, W = 1024, BODY = 860, SPLIT = -1.62;
// turned profile: [height, radius], foot to crown
const P = [[0,.027],[.030,.0415],[.072,.0545],[.118,.0605],[.172,.0500],[.220,.0318],[.258,.0232],[.318,.0322],[.356,.0282],[.373,.0180]];
const H = .380;
const PTS = [...P, [H, 0]];
const T = [0];
for (let i = 1; i < PTS.length; i++) T.push(T[i-1] + Math.hypot(PTS[i][0]-PTS[i-1][0], PTS[i][1]-PTS[i-1][1]));
const L = T[T.length-1];
const TH0 = Math.PI/2 + Math.PI/SIDES;   // a flat face lies downward, seam underneath

// ---- noise
const hash = (x,y,z) => { let h = Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(z,1274126177); h = Math.imul(h ^ (h>>>13), 1103515245); return ((h ^ (h>>>16))>>>0)/4294967295; };
function noise(x,y,z){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z); let a=x-X,b=y-Y,c=z-Z;
  a=a*a*(3-2*a); b=b*b*(3-2*b); c=c*c*(3-2*c);
  const l=(p,q,t)=>p+(q-p)*t, h=(i,j,k)=>hash(X+i,Y+j,Z+k);
  return l(l(l(h(0,0,0),h(1,0,0),a),l(h(0,1,0),h(1,1,0),a),b), l(l(h(0,0,1),h(1,0,1),a),l(h(0,1,1),h(1,1,1),a),b), c);
}
const fbm=(x,y,z,f)=>noise(x*f,y*f,z*f)*.57+noise(x*f*2.3,y*f*2.3,z*f*2.3)*.29+noise(x*f*5.1,y*f*5.1,z*f*5.1)*.14;
const smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
const mix=(c,d,t)=>{for(let i=0;i<3;i++)c[i]+=(d[i]-c[i])*t;};
const rgb=h=>[h>>16&255,h>>8&255,h&255];
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

const BASE=rgb(0x898373), YEL=rgb(0x806f49), GREY=rgb(0x656055), RED=rgb(0x66322b), DIRT=rgb(0x55483a),
      SCUFF=rgb(0x3b3833), WOOD=rgb(0x716658), WOODD=rgb(0x50463a), WOODL=rgb(0x857a69), CRACK=rgb(0x40352a);

// colour of the pin at height s, angle th, radius r
function paint(s,th,r){
  const x=r*Math.sin(th), z=r*Math.cos(th), y=s;
  const c=BASE.slice();
  mix(c,YEL,(1-smooth(.05,.22,s))*(.4+fbm(x,y,z,14)*.3));
  mix(c,GREY,smooth(.4,.8,fbm(x+3,y,z,18))*.12);
  const grain=(noise(x*900,y*900,z*900)-.5)*13+(noise(x*120,y*120,z*120)-.5)*7;
  // two faded neck rings
  for(const m of [.2465,.2675]){
    const d=Math.abs(s-m)+(fbm(x,y,z,260)-.5)*.0016;
    const a=1-smooth(.0042,.0055,d);
    if(a>0) mix(c,RED,a*(.93-smooth(.5,.8,fbm(x,y+7,z,75))*.5));
  }
  // scuffs: one soft grey band of tiny faint dabs
  const band=Math.exp(-(((s-.137+(fbm(x,y,z,35)-.5)*.012)/.017)**2));
  if(band>.02) mix(c,GREY,band*(.55+smooth(.45,.75,noise(x*330,y*520,z*330))*.3+smooth(.5,.8,noise(x*170+9,y*260,z*170))*.2));
  // dirt at the foot, one soft band
  const dl=.034+(fbm(x,y,z,40)-.5)*.022;
  mix(c,DIRT,(1-smooth(dl-.016,dl+.018,s))*(.7+fbm(x,y,z,200)*.2));
  for(let i=0;i<3;i++)c[i]+=grain;

  // flake off the belly: bare grey maple
  const u=wrap(th-(-.92))*r, v=s-.126;
  const e=Math.hypot(u/.031,(v+u*.35)/.044) + (fbm(x,y,z,48)-.5)*.5 + (fbm(x,y,z,240)-.5)*.12;
  {
    if(e<1){
      const w=WOOD.slice();
      const gx=wrap(th+.92)*27+(noise(x*30,y*14,z*30)-.5)*5;
      const g=noise(gx,s*22,3.3), g2=noise(gx*2.6,s*55,9.1);
      mix(w,WOODD,smooth(.52,.8,g)*.85+smooth(.6,.85,g2)*.3);
      mix(w,WOODL,smooth(.55,.8,noise(gx*.6+20,s*16,1.7))*.7);
      const n=(noise(x*700,y*700,z*700)-.5)*12;
      for(let i=0;i<3;i++)w[i]+=n;
      // shadow under the upper lip of the coating
      mix(w,CRACK,smooth(.62,.98,e)*smooth(-.3,.6,-u/.031)*.85);
      return w;
    }
  }
  // one hairline split along the grain, from the foot
  const end=.110;
  if(s<end){
    const k=s/end, px=Math.PI*2*r/W;
    const du=wrap(th-SPLIT)*r - (noise(s*45,2.2,0)-.5)*.0016;
    const hw=px*1.3*Math.pow(1-k,.5);
    mix(c,CRACK,(1-smooth(hw-px*.5,hw+px*.6,Math.abs(du)))*(1-smooth(.75,1,k)));
  }
  return c;
}

function rAt(t){
  let i=1; while(i<T.length-1 && T[i]<t) i++;
  const f=(t-T[i-1])/(T[i]-T[i-1]);
  return [PTS[i-1][0]+(PTS[i][0]-PTS[i-1][0])*f, PTS[i-1][1]+(PTS[i][1]-PTS[i-1][1])*f];
}

const CAP={x:150,y:942,R:74};
function texture(){
  const cv=document.createElement("canvas"); cv.width=cv.height=W;
  const g=cv.getContext("2d");
  g.fillStyle="#6c6252"; g.fillRect(0,0,W,W);
  const img=g.getImageData(0,0,W,W), D=img.data;
  const put=(px,py,c)=>{const o=(py*W+px)*4;D[o]=c[0];D[o+1]=c[1];D[o+2]=c[2];D[o+3]=255;};
  for(let py=0;py<BODY+8;py++){
    const t=Math.max(0,Math.min(L,(1-(py+.5)/BODY)*L));
    const [s,r]=rAt(t);
    for(let px=0;px<W;px++) put(px,py,paint(s,TH0+(px+.5)/W*Math.PI*2,Math.max(r,.001)));
  }
  // foot: end grain, grime, the split running in
  const r0=PTS[0][1];
  for(let py=CAP.y-CAP.R-4;py<CAP.y+CAP.R+4;py++) for(let px=CAP.x-CAP.R-4;px<CAP.x+CAP.R+4;px++){
    const x=(px-CAP.x)/CAP.R*r0, z=(py-CAP.y)/CAP.R*r0, r=Math.hypot(x,z), th=Math.atan2(x,z);
    const c=BASE.slice(); mix(c,DIRT,.7+fbm(x,0,z,110)*.45);
    mix(c,SCUFF,(1-smooth(.004,.022,r+(fbm(x,1,z,90)-.5)*.02))*.45);
    const du=wrap(th-SPLIT)*r, k=1-r/r0;
    mix(c,CRACK,(1-smooth(.0002,.0008,Math.abs(du)))*(1-smooth(.35,.8,k)));
    put(px,py,c);
  }
  g.putImageData(img,0,0);
  const tex=new THREE.CanvasTexture(cv);
  tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=8;
  return tex;
}

function geometry(){
  const pos=[],nor=[],uv=[],idx=[];
  const vert=(p,n,u,v)=>{pos.push(...p);nor.push(...n);uv.push(u,v);return pos.length/3-1;};
  const vAt=t=>1-(BODY-t/L*BODY)/W;
  const segN=i=>{const ds=PTS[i+1][0]-PTS[i][0], dr=PTS[i+1][1]-PTS[i][1], l=Math.hypot(ds,dr);return [ds/l,-dr/l];}; // [radial, axial]
  const NS=[14,14,14,14,10,10,10,10,8,8];
  const ring=P.map(([s,r],i)=>{
    const a=segN(Math.max(0,i-1)), b=segN(i);
    let nr=a[0]+b[0], ny=a[1]+b[1]; const l=Math.hypot(nr,ny); nr/=l; ny/=l;
    const row=[], n=NS[i];
    for(let j=0;j<=n;j++){
      const th=TH0+j/n*Math.PI*2;
      row.push(vert([r*Math.sin(th),s,r*Math.cos(th)],[nr*Math.sin(th),ny,nr*Math.cos(th)],j/n,vAt(T[i])));
    }
    return row;
  });
  // join neighbouring rings, whatever their side counts
  for(let i=0;i<P.length-1;i++){
    const A=ring[i],B=ring[i+1],n=A.length-1,m=B.length-1;
    let j=0,k=0;
    while(j<n||k<m){
      if(k>=m || (j<n && (j+1)/n<=(k+1)/m)){ idx.push(A[j],A[j+1],B[k]); j++; }
      else { idx.push(A[j],B[k+1],B[k]); k++; }
    }
  }
  const last=ring[P.length-1], top=NS[P.length-1];
  for(let j=0;j<top;j++) idx.push(last[j],last[j+1],vert([0,H,0],[0,1,0],(j+.5)/top,vAt(L)));
  const cap=[];
  for(let j=0;j<SIDES;j++){
    const th=TH0+j/SIDES*Math.PI*2, x=Math.sin(th), z=Math.cos(th);
    cap.push(vert([P[0][1]*x,0,P[0][1]*z],[0,-1,0],(CAP.x+CAP.R*x)/W,1-(CAP.y+CAP.R*z)/W));
  }
  for(let k=1;k<SIDES-1;k++) idx.push(cap[0],cap[k+1],cap[k]);
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  return g;
}

export default function make(){
  const geo=geometry();
  // lay it down so belly and head both touch
  const N=[14,14,14,14,10,10,10,10,8,8];
  const sup=n=>Math.max(...Array.from({length:n},(_,j)=>Math.cos(TH0+j/n*Math.PI*2-Math.PI/2)));
  const Q=P.map(([s,r],i)=>[s,r*sup(N[i])]);
  let lo=0, hi=.4;
  for(let n=0;n<40;n++){
    const a=(lo+hi)/2;
    const low=f=>Math.min(...Q.filter(f).map(([s,r])=>-s*Math.sin(a)-r*Math.cos(a)));
    if(low(p=>p[0]<.2) < low(p=>p[0]>=.2)) lo=a; else hi=a;
  }
  geo.rotateZ(-Math.PI/2-lo);
  geo.rotateY(-18*Math.PI/180);
  geo.computeBoundingBox();
  const b=geo.boundingBox;
  geo.translate(-(b.min.x+b.max.x)/2, -b.min.y, -(b.min.z+b.max.z)/2);
  const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:texture(),roughness:.68,metalness:0}));
  mesh.name="pin";
  const group=new THREE.Group(); group.name="bowling pin"; group.add(mesh);
  return group;
}
