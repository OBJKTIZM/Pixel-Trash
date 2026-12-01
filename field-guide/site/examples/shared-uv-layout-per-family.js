/* Shared UV layout per family: one can mesh, five label textures, and a check that the UVs really are the same. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { buildGeometry, canParams, compareGeometry, fingerprint, paintLabel } from "./lib/pilota-can.js";
import { el, makeBooth, makeTiles, rng } from "./lib/pilotb-booth.js";
import { STYLE, canvas, counts, geometryBytes, makeView, num, size, textureBytes, texture, tile, turner } from "./lib/b08-kit.js";
import { CANS, Ink, scuff } from "./lib/b08-labels.js";

const SPEC = canParams({ sides: 24, rings: 3, tab: "stay", hole: true, label: "plain" });
const SIZE = 1024, WALL = [0, 0, 1024, 512];        // where pilota-can puts the wall on its sheet
const START = { yaw: 0.5, pitch: 0.16 };

/* One texture: the can's own metal, lid and tab, with a new label on the wall. */
let base = null;
const textures = new Map();
function labelTexture(label) {
  if (textures.has(label.id)) return textures.get(label.id);
  base ??= paintLabel(SPEC);
  const color = canvas(SIZE), orm = canvas(SIZE / 2), c = color.getContext("2d"), o = orm.getContext("2d");
  c.drawImage(base.color, 0, 0); o.drawImage(base.surface, 0, 0, SIZE / 2, SIZE / 2);
  const tall = 0.1118, h = (1000 * tall) / (Math.PI * 0.066);       // the wall's height in the label's own units
  for (const [x, k] of [[c, 1], [o, 0.5]]) { x.save(); x.scale(k, k); x.beginPath(); x.rect(...WALL); x.clip(); x.scale(WALL[2] / 1000, WALL[3] / h); }
  const I = new Ink(c, o);
  label.draw(I, h, rng(31));
  scuff(I, 1000, h, rng(77));
  I.rect(0, 0, 1000, h * 0.014, "#c9ccce", 0.34, 1);
  c.restore(); o.restore();
  const t = { color, orm };
  textures.set(label.id, t);
  return t;
}
/* The same can, with UVs of its own: the wall turned a quarter and moved, the way an unplanned unwrap might come out. */
function ownLayout(g) {
  const out = g.clone(), uv = out.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (v < 0.5 - 1e-6) uv.setXY(i, u * 0.5 + 0.5, v + 0.5);
    else uv.setXY(i, v - 0.5, 1 - u);
  }
  return out;
}
function compareUv(a, b) {
  const A = a.attributes.uv.array, B = b.attributes.uv.array;
  let different = A.length === B.length ? 0 : Math.abs(A.length - B.length);
  for (let i = 0; i < Math.min(A.length, B.length); i++) if (!Object.is(A[i], B[i])) different++;
  return { checked: Math.max(A.length, B.length), different };
}
// Edges where the shape is cut in UV space: used by one triangle only.
function uvEdges(g) {
  const index = g.index.array, seen = new Map();
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { const a = index[t + k], b = index[t + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; seen.set(key, (seen.get(key) || 0) + 1); }
  return [...seen].map(([k, n]) => [...k.split(",").map(Number), n]);
}

function makeCan(booth, g, label, opts) {
  const t = labelTexture(label), map = texture(t.color, { srgb: true, repeat: true }), orm = texture(t.orm, { repeat: true });
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }));
  return { mesh, view: makeView(booth, mesh, { pad: 1.04, frame: { y: 0.0575, reach: 0.036, rise: 0.0585 }, env: 0.95, sunPower: 1.6, ...opts }) };
}

const CSS = `${STYLE}.b8-uv .b8-tiles{--n:5;--h:clamp(220px,46vh,510px);--hm:190px}
.b8-uv .pics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px}
.b8-uv .pics canvas{display:block;width:100%;height:auto;border-radius:8px}
.b8-uv .pics span{display:block;font-size:13px;color:var(--mute);margin-top:4px}
.b8-uv .bad{color:light-dark(#b3261e,#ff9d94)}`;

const lesson = {
  id: "shared-uv-layout-per-family",
  title: "Shared UV layout per family",
  intro: "Five drinks cans. They share one mesh and one UV layout, so only the label texture differs. The layout is drawn over the picked can's texture. Drag to turn them.",
  look: "Pick each can and compare where its label sits on the layout. What has to stay in the same place on every label? Then give the last can a layout of its own and look at what its texture does. If you added forty more brands, what would you need to make, and what would you leave alone? All five brands are invented.",
  controls: [
    { key: "pick", label: "Show the texture of", type: "choice", value: CANS[1].id, options: CANS.map((c) => [c.id, c.name]) },
    { key: "lines", label: "UV layout on the texture", type: "toggle", value: true },
    { key: "own", label: "Layout of the last can", type: "choice", value: "shared", options: [["shared", "Shared"], ["own", "Its own"]] },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-uv" }), row = el("div", { className: "b8-tiles" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const booth = makeBooth(), look = { ...START }, shared = buildGeometry(SPEC), odd = ownLayout(shared), edges = new Map([[shared, uvEdges(shared)], [odd, uvEdges(odd)]]);
    const cans = CANS.map((label) => { const c = makeCan(booth, shared, label), t = tile(label.name); row.append(t.fig); return { label, ...c, t }; });
    const pic = el("canvas", { width: 900, height: 900, role: "img" }), plain = el("canvas", { width: 900, height: 900, role: "img", ariaLabel: "The UV layout alone" }), picCap = el("span"), checks = el("div", { className: "pt-card" });
    wrap.append(row, el("div", { className: "b8-side", style: "--cols:minmax(0,1.25fr) minmax(0,1fr)" },
      el("div", { className: "pt-card" }, el("div", { className: "pics" }, el("div", {}, pic, picCap), el("div", {}, plain, el("span", { textContent: "The layout: wall on top, then lid, bare metal and tab" })))), checks));

    function drawLayout(x, g, S, color, thick) {
      const uv = g.attributes.uv;
      for (const [a, b, n] of edges.get(g)) {
        x.strokeStyle = n === 1 ? "#ffd400" : color; x.lineWidth = n === 1 ? thick * 2.4 : thick;
        x.beginPath(); x.moveTo(uv.getX(a) * S, (1 - uv.getY(a)) * S); x.lineTo(uv.getX(b) * S, (1 - uv.getY(b)) * S); x.stroke();
      }
    }
    const apply = () => {
      const last = cans.at(-1);
      last.mesh.geometry = state.own === "own" ? odd : shared;
      const picked = cans.find((c) => c.label.id === state.pick), S = 900, x = pic.getContext("2d"), y = plain.getContext("2d");
      x.drawImage(labelTexture(picked.label).color, 0, 0, S, S);
      if (state.lines) drawLayout(x, picked.mesh.geometry, S, "rgba(20,24,30,.55)", 1.2);
      pic.ariaLabel = `${picked.label.name}: its texture`;
      picCap.textContent = `${picked.label.name}: its ${SIZE} × ${SIZE} color texture`;
      y.fillStyle = "#1d2430"; y.fillRect(0, 0, S, S);
      drawLayout(y, picked.mesh.geometry, S, "rgba(255,255,255,.55)", 1.2);
      const first = cans[0].mesh.geometry, unique = new Set(cans.map((c) => c.mesh.geometry)).size, n = counts(shared);
      let allSame = true;
      for (const c of cans) {
        const r = compareUv(first, c.mesh.geometry);
        allSame &&= !r.different;
        c.t.say(c.label.what, c === cans[0] ? `${num(n.tris)} triangles · ${num(n.verts)} vertices` : r.different ? el("span", { className: "bad", textContent: `${num(r.different)} UV numbers differ` }) : "UVs match the first can");
        c.t.fig.firstElementChild.style.outline = c === picked ? "3px solid var(--blue)" : ""; c.t.fig.firstElementChild.style.outlineOffset = "-3px";
      }
      // A second, separate build of the same can, compared number by number
      const again = buildGeometry(SPEC), full = compareGeometry(shared, again);
      again.dispose();
      const tex = textureBytes(SIZE, SIZE) + textureBytes(SIZE / 2, SIZE / 2), mesh = geometryBytes(shared), per = compareUv(first, shared).checked;
      const line = (a, b, bad) => el("tr", {}, el("td", { textContent: a }), el("td", { className: `num${bad ? " bad" : ""}`, textContent: b }));
      checks.replaceChildren(el("h3", { textContent: allSame ? "Checked: all five use the same UVs" : "Checked: the UVs are not all the same" }),
        el("table", { className: "pt-table" }, el("tbody", {},
          line("Meshes in memory for five cans", String(unique), unique > 1),
          line("UV numbers compared per can", num(per)),
          ...cans.slice(1).map((c) => { const r = compareUv(first, c.mesh.geometry); return line(`${c.label.name} against ${cans[0].label.name}`, r.different ? `${num(r.different)} differ` : "0 differ", r.different); }),
          line("Shape fingerprint", [...new Set(cans.map((c) => fingerprint(c.mesh.geometry)))].join(", "), unique > 1),
          line("Built twice: numbers that differ", `${num(full.different)} of ${num(full.checked)}`),
          line("One mesh", size(mesh)), line("Each extra brand: textures", size(tex)))),
        el("p", { textContent: "Texture size counts a 1024 color map and a 512 roughness and metalness map, uncompressed, with mip levels." }));
    };
    apply();
    const run = makeTiles(row, cans.map((c) => ({ canvas: c.t.canvas, draw: (cv) => c.view.draw(cv, look) })), { turn: turner(look) });
    return {
      update() { apply(); run.schedule(); },
      dispose() { run.dispose(); for (const c of cans) c.view.free(); shared.dispose(); odd.dispose(); booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), g = buildGeometry(SPEC), out = canvas(640, 400), x = out.getContext("2d");
  CANS.forEach((label, i) => {
    const c = canvas(128, 250), { view } = makeCan(booth, g, label, { pad: 0.98 });
    view.draw(c, START);
    x.drawImage(c, i * 128, 0);
    view.free();
    x.drawImage(labelTexture(label).color, 0, 0, 1024, 512, i * 128 + 3, 262, 122, 61);
  });
  x.drawImage(labelTexture(CANS[1]).color, 0, 0, 1024, 512, 0, 250, 320, 150);
  x.fillStyle = "#1d2430"; x.fillRect(320, 250, 320, 150);
  const uv = g.attributes.uv;
  for (const [a, b, n] of uvEdges(g)) {
    if (uv.getY(a) < 0.499 || uv.getY(b) < 0.499) continue;
    const P = (i) => [uv.getX(i) * 320, (1 - uv.getY(i)) * 300 + 250];
    for (const off of [0, 320]) { x.strokeStyle = n === 1 ? "#ffd400" : off ? "rgba(255,255,255,.6)" : "rgba(20,24,30,.6)"; x.lineWidth = n === 1 ? 2 : 1; x.beginPath(); x.moveTo(P(a)[0] + off, P(a)[1]); x.lineTo(P(b)[0] + off, P(b)[1]); x.stroke(); }
  }
  g.dispose(); booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
