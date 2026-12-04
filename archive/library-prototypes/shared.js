// Shared by the navigation prototypes. Reads window.LIBRARY from data.js.
(function(){
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Objects with a sample spec in the editor, plus any edited in this browser.
const SEEDED=new Set(['drink can','CRT console TV','portable TV','paper cup','egg carton','chip bag','aerosol can','plastic flamingo'].map(slug));
let edited={};try{edited=JSON.parse(localStorage.getItem('pixel-trash-library-browser-v1'))?.edits||{}}catch(e){}

const groups=window.LIBRARY.groups.map((G,gi)=>{
  const g={id:slug(G.name),name:G.name,i:gi,cats:[]};
  g.cats=G.cats.map((C,ci)=>{
    const c={id:slug(C.name),name:C.name,i:ci,group:g,objs:[]};
    c.objs=C.objects.map((n,oi)=>({id:slug(n),name:cap(n),src:n,i:oi,cat:c,group:g}));
    return c;
  });
  return g;
});
const cats=groups.flatMap(g=>g.cats);
const objects=cats.flatMap(c=>c.objs);
objects.forEach(o=>{o.started=SEEDED.has(o.id)||!!edited[o.id]});
const count=g=>g.cats.reduce((a,c)=>a+c.objs.length,0);

// ---- Search
// Other names people search by. A sample: the library has no "also called" field yet.
const ALSO={'drink can':['soda can','pop can','beer can','tallboy'],'refrigerator':['fridge','icebox'],'couch':['sofa','settee'],'loveseat':['sofa'],
'CRT console TV':['television','tube TV'],'CRT tabletop TV':['television','tube TV'],'flat-panel TV':['television','flatscreen'],'portable TV':['television'],
'cardboard box':['carton'],'filled trash bag':['garbage bag','bin bag'],'dumpster':['skip','garbage bin'],'metal trash can':['garbage can','bin'],
'plastic trash can':['garbage can','bin'],'shopping cart':['trolley'],'car tire':['tyre'],'truck tire':['tyre'],'cigarette butt':['stub'],
'oil drum':['barrel','55 gallon drum'],'five-gallon bucket':['pail'],'flip phone':['cell phone','mobile'],'smartphone':['cell phone','mobile'],
'washing machine':['washer'],'clothes dryer':['dryer'],'range':['stove','cooker'],'traffic cone':['pylon'],'arcade cabinet':['video game'],
'VHS tape':['videotape'],'paper cup':['coffee cup'],'foam cup':['styrofoam cup'],'foam plate':['styrofoam plate'],'foam packing block':['styrofoam'],
'plastic drink bottle':['soda bottle','water bottle'],'mattress':['bed'],'hubcap':['wheel cover'],'propane tank':['gas bottle'],
'hard hat':['helmet'],'shotgun shell':['ammo'],'ammo can':['ammo box'],'wheelbarrow':['barrow'],'boombox':['ghetto blaster','stereo'],
'plastic flamingo':['lawn flamingo','pink flamingo'],'garden gnome':['lawn gnome'],'mobile home skirting':['trailer skirting']};
objects.forEach(o=>{o.also=ALSO[o.src]||[]});

const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const words=s=>norm(s).split(/[^a-z0-9]+/).filter(Boolean);
objects.forEach(o=>{o.w=words(o.src);o.wa=o.also.map(words);o.wc=words(o.cat.name);o.wg=words(o.group.name)});
cats.forEach(c=>{c.w=words(c.name)});groups.forEach(g=>{g.w=words(g.name)});

// How well one query word matches a list of words: whole word > start of word > inside a word.
function hit(t,ws){
  let b=0;for(const w of ws){if(w===t||w===t+'s'||w+'s'===t)return 1;if(w.startsWith(t))b=Math.max(b,.8);else if(t.length>2&&w.includes(t))b=Math.max(b,.4)}
  return b;
}
function scoreObj(o,ts){
  let s=0,via='';
  for(const t of ts){
    const n=hit(t,o.w)*3,a=Math.max(0,...o.wa.map(w=>hit(t,w)))*2.6,c=hit(t,o.wc)*1.1,g=hit(t,o.wg)*.8;
    const m=Math.max(n,a,c,g);if(!m)return null;
    if(a>n&&a===m)via=o.also.find((x,i)=>hit(t,o.wa[i])>0);
    // The last word names the thing: "beer bottle" is a bottle, "bottle cap" is a cap.
    s+=m+(n===m&&hit(t,o.w.slice(-1))>=.8?.5:0);
  }
  return {s:s-o.src.length/200,via};
}
function search(q){
  const ts=words(q);if(!ts.length)return null;
  const all=t=>x=>ts.every(t=>hit(t,x.w)>0);
  const gs=groups.filter(all()),cs=cats.filter(all());
  const os=[];objects.forEach(o=>{const r=scoreObj(o,ts);if(r)os.push({o,...r})});
  os.sort((a,b)=>b.s-a.s);
  return {ts,gs,cs,os};
}
function mark(name,ts){
  // Underline the start of each word that a query word matches.
  return name.split(/(\s+|-)/).map(part=>{
    const w=norm(part),t=ts.filter(t=>w.startsWith(t)).sort((a,b)=>b.length-a.length)[0];
    return t?`<mark>${esc(part.slice(0,t.length))}</mark>${esc(part.slice(t.length))}`:esc(part);
  }).join('');
}


const PAGES=[["browse.html","Browse"],["browse-big.html","Big list"],["search.html","Search"],["columns.html","Columns"],["../../library/browser/editor.html","Spec editor"]];
function top(here,extra){
  const el=document.getElementById('top');if(!el)return;
  el.innerHTML=`<a class="brand" href="../../library/browser/index.html">Pixel Trash library</a>${extra||''}<nav>${PAGES.map(([h,t])=>`<a href="${h}"${h===here?' aria-current="page"':''}>${t}</a>`).join('')}</nav>`;
}
const editor=o=>'../../library/browser/editor.html#o='+o.id;

window.PT={slug,cap,esc,groups,cats,objects,count,top,editor,search,mark,words,
  find:id=>objects.find(o=>o.id===id)};
})();
