// Draws the Pixel Trash bag logo from a small 3D mesh and writes the two SVGs.
// Run: node make-logo.mjs <folder>   (no installs needed)
import fs from "fs";
const sub=(a,b)=>a.map((v,i)=>v-b[i]),cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const rot=([x,y,z],ya,p)=>{let c=Math.cos(ya),s=Math.sin(ya);[x,z]=[c*x+s*z,-s*x+c*z];c=Math.cos(p);s=Math.sin(p);[y,z]=[c*y-s*z,s*y+c*z];return[x,y,z]};
const L=nm([-.6,.75,.5]);
const ring=(n,y,r,ph,ox=0,sz=1)=>Array.from({length:n},(_,i)=>{const a=(i+ph)/n*2*Math.PI;return[ox+Math.sin(a)*r,y,Math.cos(a)*r*sz]});
function bag({n=7,base=.56,belly=[.42,1],sh=[1.05,.72],neck=[1.5,.15],lean=0,jit=.1,seed=4,ph=0,ear=1,spread=1}){
 let sd=seed;for(let i=0;i<5;i++)sd=(sd*16807)%2147483647;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647-.5;
 const j=R=>R.map(v=>[v[0]+rnd()*jit,v[1]+rnd()*jit*1.3,v[2]+rnd()*jit]);
 const R=[ring(n,0,base,ph),j(ring(n,belly[0],belly[1],ph+.5,lean*.2)),j(ring(n,sh[0],sh[1],ph+1,lean*.7)),ring(n,neck[0],neck[1],ph+1.5,lean)];
 const f=[];for(let k=0;k<3;k++)for(let i=0;i<n;i++){const m=(i+1)%n,A=R[k],B=R[k+1];f.push({p:[A[i],A[m],B[i]]},{p:[A[m],B[m],B[i]]})}
 const y=neck[0],E=(s,q)=>[lean+s*q[0]*spread*(q[3]?1:1),y+q[1]*ear,q[2]];
 const tuft=(q,tn,s)=>{const P=q.map(([a,b,z])=>[lean+a*spread,y+b*ear,z]);const[a0,u,t,m,c]=P;[[a0,c,t],[c,m,t],[u,m,c],[a0,u,c]].forEach((p,i)=>f.push({p,two:1,bias:2+(s==0?-.4:0),ear:s,tone:tn[i]}))};
 tuft([[-.02,.06,.12],[-.19,-.12,.2],[-.5,.58,-.05],[-.72,.22,.08],[-.32,.2,.26]],[.0,.18,.62,.36],-1);
 tuft([[.02,.06,.12],[.19,-.12,.2],[.6,.5,-.05],[.76,.12,.08],[.36,.15,.26]],[.38,.58,.92,.7],1);
 const k=[[-.2,-.1,.2],[.2,-.1,.2],[0,.1,.16],[0,-.19,.22],[0,-.03,.3]].map(([a,b,z])=>[lean+a,y+b,z]);
 for(const[p,tone]of[[[k[0],k[4],k[2]],.18],[[k[0],k[3],k[4]],.42],[[k[3],k[1],k[4]],.8],[[k[4],k[1],k[2]],.6]])f.push({p,two:1,bias:3,tone,knot:1});
 return f}
// wire(cx,cy,face) says which faces are drawn as lines
function render(faces,{yaw=.2,pit=.2,wire=null,sw=1,yel=null,all=0}={}){
 const V=faces.map(f=>{const p=f.p.map(v=>rot(v,yaw,pit));let N=nm(cr(sub(p[1],p[0]),sub(p[2],p[0])));if(N[2]<=.001){if(!f.two)return null;N=N.map(v=>-v)}
  const t=f.tone??Math.max(0,Math.min(1,1-(dot(N,L)+.3)/1.22+(Math.sin(p[0][0]*37+p[1][1]*53+p[2][0]*29)*.06)));return{...f,p,t,z:p.reduce((a,v)=>a+v[2],0)/3+(f.bias||0)}}).filter(Boolean).sort((a,b)=>a.z-b.z);
 const xs=V.flatMap(o=>o.p.map(v=>v[0])),ys=V.flatMap(o=>o.p.map(v=>v[1])),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),k=(62-sw)/Math.max(x1-x0,y1-y0);
 const P=v=>[(32+(v[0]-(x0+x1)/2)*k).toFixed(1),(32-(v[1]-(y0+y1)/2)*k).toFixed(1)].join(" ");
 let s="",edges=new Set();
 for(const o of V){const c=[0,1].map(i=>o.p.reduce((a,v)=>a+v[i],0)/3);const u=(c[0]-x0)/(x1-x0),v=(c[1]-y0)/(y1-y0);
  if(wire&&(!o.knot||all)&&wire(u,v,o)){o.p.forEach((a,i)=>{const e=[P(a),P(o.p[(i+1)%3])].sort().join("L");edges.add(e)})}
  else s+=`<path style="--t:${Math.round(o.t*100)}%" d="M${o.p.map(P).join("L")}Z"/>`}
 const knot=V.filter(o=>o.knot).map(o=>`<path style="--t:${Math.round(o.t*100)}%" d="M${o.p.map(P).join("L")}Z"/>`).join("");
 return s+(edges.size?`<path class="w" style="stroke-width:${sw}" d="${[...edges].map(e=>"M"+e).join("")}"/>`+knot:"")}
const D=bag({n:5,ph:.2,base:.58,belly:[.45,1.04],sh:[1.08,.68],neck:[1.48,.16],jit:.02,seed:3,ear:1.05});
// colour: mix in oklab, as in the previews
const lin=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4,gam=c=>c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055;
const toOk=h=>{const[r,g,b]=[1,3,5].map(i=>lin(parseInt(h.slice(i,i+2),16)/255));const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]};
const fromOk=([L,a,b])=>{const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return"#"+[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(v=>Math.round(Math.max(0,Math.min(1,gam(v)))*255).toString(16).padStart(2,"0")).join("")};
const mix=(lo,hi,t)=>{const A=toOk(lo),B=toOk(hi);return fromOk(A.map((v,i)=>v*t+B[i]*(1-t)))};
const solid=(hi,lo)=>render(D).replace(/style="--t:(\d+)%"/g,(_,t)=>{const c=mix(lo,hi,t/100);return`fill="${c}" stroke="${c}"`});
const head=(t,extra="")=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64"${extra}><title>${t}</title>`;
const yellow=head("Pixel Trash",' stroke-width=".3" stroke-linejoin="round"')+solid("#ffe66b","#8f6600")+"</svg>\n";
const lines=head("Pixel Trash",' fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"')+render(D,{wire:()=>true,sw:1.4}).replace(/<path style="[^"]*" d="[^"]*"\/>/g,"").replace(/<path class="w" style="stroke-width:[\d.]+"/,'<path stroke-width="1.4"')+"</svg>\n";
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(out+"/pixel-trash-bag-yellow.svg",yellow);fs.writeFileSync(out+"/pixel-trash-bag-lines.svg",lines);
console.log(yellow.length,lines.length);
