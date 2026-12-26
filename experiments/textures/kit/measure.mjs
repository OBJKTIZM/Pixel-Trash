// How much of an object's surface is still plain, slightly changed or covered, the kit's version beside the older ones.
// plain: the colour moved by under 0.05 (OKLab) from the clean one. slight: 0.05 to 0.10. covered: more. The three add up to 1.
// moved: how far the average colour of the plain points went, times 100: a wash shows here.
//   node experiments/textures/kit/measure.mjs                          every object in sources.json
//   node experiments/textures/kit/measure.mjs "oil drum" toaster       only these
// It only prints. Add --save=<name> to write results/<name>.json too; a file that is there already is left alone unless you add --replace.
import { open } from "../tools/headless.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const here = (p) => new URL(`../${p}`, import.meta.url), sources = JSON.parse(readFileSync(here("sources.json"))), words = process.argv.slice(2);
const names = words.filter((w) => !w.startsWith("--")), save = words.find((w) => w.startsWith("--save="))?.slice(7), file = save && here(`results/${save}.json`);
for (const n of names) if (!sources[n]) { console.error(`"${n}" is not in sources.json. It has: ${Object.keys(sources).join(", ")}`); process.exit(1); }
if (file && existsSync(file) && !words.includes("--replace")) { console.error(`results/${save}.json is there already. Pick another name, or add --replace.`); process.exit(1); }
const s = await open("/experiments/tiers/tools/stage.html", "window.stage?.ready");
const code = `(async (path, cleanPath) => {
 const THREE = await import("three"), m = await import(path), mc = await import(cleanPath);
 const get = async (clean) => { reseed(); const g = await (clean ? mc : m).default("lowest", clean ? { clean: true } : {}); g.updateMatrixWorld(true); return g; };
 const worn = await get(false), clean = await get(true);
 const px = (g) => { const out = []; g.traverse((o) => { if (!o.isMesh) return; for (const mt of [].concat(o.material)) { const c = mt.map?.image; if (!c) { out.push(null); continue; } out.push({ d: c.getContext("2d").getImageData(0,0,c.width,c.height).data, w: c.width, h: c.height, flip: mt.map.flipY }); break; } }); return out; };
 const A = px(worn), B = px(clean);
 const lin = (v) => { v/=255; return v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4; };
 const lab = (r,g,b) => { r=lin(r);g=lin(g);b=lin(b); const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b); return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]; };
 let i=0, tot=0, h=[0,0,0,0], sa=[0,0,0], sb=[0,0,0], v=new THREE.Vector3(), out={meshes:A.length};
 worn.traverse((o) => { if (!o.isMesh) return; const a=A[i], b=B[i]; i++; if(!a||!b) return;
  const p=o.geometry.attributes.position, uv=o.geometry.attributes.uv, ix=o.geometry.index, n=(ix?ix.count:p.count)/3;
  for(let t=0;t<n;t++){ const id=[0,1,2].map(k=>ix?ix.getX(t*3+k):t*3+k), P=id.map(k=>new THREE.Vector3().fromBufferAttribute(p,k).applyMatrix4(o.matrixWorld));
   const area=P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0])).length()/2; if(!area) continue; const N=400;
   for(let q=0;q<N;q++){ let r1=(q+.5)/N, r2=(q*0.6180339887)%1; const sr=Math.sqrt(r1), w=[1-sr,sr*(1-r2),sr*r2]; let u=0,vv=0; id.forEach((k,j)=>{u+=w[j]*uv.getX(k);vv+=w[j]*uv.getY(k);});
    const at=(c)=>{const x=Math.min(c.w-1,Math.max(0,Math.floor((u-Math.floor(u))*c.w))), yy=vv-Math.floor(vv), y=Math.min(c.h-1,Math.max(0,Math.floor((c.flip?1-yy:yy)*c.h))); const z=(y*c.w+x)*4; return [c.d[z],c.d[z+1],c.d[z+2],c.d[z+3]];};
    const ca=at(a), cb=at(b); if(ca[3]<128) continue; const la=lab(...ca), lb=lab(...cb), d=Math.hypot(la[0]-lb[0],la[1]-lb[1],la[2]-lb[2]);
    const W=area/N; tot+=W; if(d<0.05){h[1]+=W; for(let j=0;j<3;j++){sa[j]+=la[j]*W;sb[j]+=lb[j]*W;}} if(d<0.10)h[2]+=W; } } });
 if (tot === h[1] && !sa.some((v,j)=>Math.abs(v-sb[j])>1e-9)) return null;
 return { plain:+(h[1]/tot).toFixed(3), slight:+((h[2]-h[1])/tot).toFixed(3), covered:+(1-h[2]/tot).toFixed(3), moved:+(100*Math.hypot(...sa.map((v,j)=>(v-sb[j])/h[1]))).toFixed(2) };
})`;
const out = {};
try {
  for (const n of names.length ? names : Object.keys(sources)) { const mine = `/experiments/textures/${n.replaceAll(" ", "-")}/model.js`; out[n] = {};
    for (const [way, path] of [...sources[n].old.map((o) => [o.name, o.module]), ["Kit", mine]]) {
      const own = readFileSync(here(`../..${path}`), "utf8").includes("clean");   // a model that never mentions clean can't be built clean
      let m = own && await s.evaluate(`${code}("${path}", "${path}")`);
      if (!m) { m = await s.evaluate(`${code}("${path}", "${mine}")`); m.against = "the kit's clean one: this model can't be built clean"; }
      out[n][way] = m; console.log(n.padEnd(14), way.padEnd(10), Object.entries(m).map(([k, v]) => `${k} ${v}`).join("  "));
    } }
} finally { s.stop(); }
if (file) writeFileSync(file, JSON.stringify(out, null, 1) + "\n");
process.exit(0);
