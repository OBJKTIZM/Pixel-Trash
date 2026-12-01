/* Automated gates: nine checks run in the browser on real model files, with the failing places marked on the model. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { aim, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { canvas, turner } from "./lib/b08-kit.js";
import { CHECKS, LIMITS, runChecks } from "./lib/b13-checks.js";
import { MODELS, frame, kb, num, readGlb } from "./lib/b13-glb.js";
import { STYLE, V, chip, freeScene, sceneOf } from "./lib/b13-view.js";
import { freeMarks, grid, marksFor } from "./lib/b13-marks.js";

const SKIP = ["packet2", "aerosol2", "aerosol3", "aerosol4", "aerosol5"], LIST = MODELS.filter((m) => !SKIP.includes(m.id));
const FIRST = { id: "tv", check: "pivot" };
const PART_COLORS = [0x3f6bff, 0xe8a317, 0x1fae6b, 0xd6457a, 0x8d5bd6, 0x16a3b8];

const WHY = {
  budget: "Wireframe of every triangle.",
  scale: "The box is the bounding box. The longest side is compared with a range for this item.",
  pivot: "Blue: the origin, on the grid at y = 0. The other dot is the middle of the model's base.",
  normals: "Every vertex normal is tested against the direction its triangle faces. Passing models show some of their normals.",
  degenerate: "Triangles with no area. They can't be seen, so they are ringed.",
  slivers: `Triangles with an angle under ${LIMITS.sliver}°.`,
  open: "Edges with a triangle on one side only. Vertices in the same place are joined first, so seams don't count.",
  materials: "Each material in its own color.",
  textures: "Each embedded picture, read from its own header.",
};

// One model on a grid, with marks for one check.
function makeStageFor(booth) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
  scene.environment = booth.env; scene.environmentIntensity = 0.8;
  const light = sun(scene, { span: 1, intensity: 1.5 });
  light.castShadow = false;
  scene.add(table);
  let object = null, marks = null, floor = null, box = null, own = [];
  const dropMarks = () => { if (marks) { table.remove(marks); freeMarks(marks); marks = null; } };
  return {
    show(next, b) {
      dropMarks();
      if (object) { table.remove(object); for (const p of own) p.mesh.material = p.material; freeScene(object); }
      if (floor) { table.remove(floor); floor.geometry.dispose(); floor.material.dispose(); }
      object = next; box = b; own = [];
      object.traverse((o) => { if (o.isMesh) own.push({ mesh: o, material: o.material }); });
      const wide = Math.max(b.size[0], b.size[2]), step = wide > 0.5 ? 0.1 : wide > 0.15 ? 0.05 : 0.01;
      floor = grid(step, Math.ceil((wide * 1.6) / step / 2) * 2);
      table.add(object, floor);
    },
    mark(check, run) {
      dropMarks();
      const made = new Map();
      for (const p of own) {
        if (p.paint) { p.paint.dispose(); p.paint = null; }
        if (check.id === "materials") {
          if (!made.has(p.material)) made.set(p.material, PART_COLORS[made.size % PART_COLORS.length]);
          p.paint = new THREE.MeshStandardMaterial({ color: made.get(p.material), roughness: 0.6, side: p.material.side });
        } else if (check.id !== "textures") {
          // Paler, so the marks stand out
          p.paint = new THREE.MeshStandardMaterial({ color: 0xc9c7c2, map: p.material.map, roughness: 0.75, metalness: 0, side: p.material.side });
          if (check.id === "budget") p.paint.map = null;
          p.paint.polygonOffset = true; p.paint.polygonOffsetFactor = 1; p.paint.polygonOffsetUnits = 1;
        }
        p.mesh.material = p.paint ?? p.material;
      }
      marks = marksFor(check, run);
      table.add(marks);
    },
    draw(c, look) {
      if (!object) return;
      table.rotation.y = look.yaw;
      const y = (Math.min(0, box.lo[1]) + box.hi[1]) / 2, reach = Math.max(Math.hypot(Math.max(-box.lo[0], box.hi[0]), Math.max(-box.lo[2], box.hi[2]))), rise = (box.hi[1] - Math.min(0, box.lo[1])) / 2;
      const p = Math.abs(look.pitch);
      aim(camera, { target: [0, y, 0], reach: reach * 1.12, rise: (rise * Math.cos(p) + reach * Math.sin(p)) * 1.14, pitch: look.pitch }, c.width / c.height);
      camera.updateMatrixWorld();
      marks?.traverse((o) => { if (o.userData.faceCamera) o.quaternion.copy(table.quaternion).invert().multiply(camera.quaternion); });
      booth.shoot(scene, camera, c);
    },
    free() { dropMarks(); for (const p of own) { p.mesh.material = p.material; p.paint?.dispose(); } if (object) freeScene(object); floor?.geometry.dispose(); floor?.material.dispose(); light.dispose(); },
  };
}

const CSS = `${STYLE}
.b13-gate .b8-tiles{--n:1;--m:1;--h:clamp(300px,65vh,750px);--hm:270px}
.b13-gate .report{display:grid;gap:3px}
.pt-lesson .b13-gate .report button{display:grid;grid-template-columns:18px 92px minmax(0,1fr) 46px;gap:8px;align-items:center;text-align:left;border-radius:8px;padding:4px 8px;background:var(--card);font-size:13px;line-height:1.3;min-height:40px}
.pt-lesson .b13-gate .report button[aria-pressed=true]{background:var(--card);color:var(--ink);outline:2px solid var(--blue);outline-offset:-2px}
.b13-gate .report button>span:first-child{color:var(--mute)}.b13-gate .report button small{display:block;font-size:12px;color:var(--mute);font-weight:400}
.b13-gate .report b{font-weight:400}
.b13-gate .b13-chip{text-align:center}
.b13-gate .pt-card p.verdict{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 8px;font:400 16px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink)}
.b13-gate .all{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,370px),1fr));gap:2px 18px}
.b13-gate .line,.pt-lesson .b13-gate .all button{display:grid;grid-template-columns:minmax(0,1fr) repeat(9,19px);gap:3px;align-items:center;text-align:left;font-size:13px;width:100%}
.pt-lesson .b13-gate .all button{border:1px solid transparent;border-radius:8px;padding:2px 6px;min-height:30px}
.pt-lesson .b13-gate .all button:hover{border-color:var(--line)}
.pt-lesson .b13-gate .all button[aria-pressed=true]{background:var(--card);color:var(--ink);border-color:var(--blue)}
.b13-gate .all i{display:grid;place-items:center;width:19px;height:19px;border-radius:4px;font:400 12px/1 "IBM Plex Sans",sans-serif}
.b13-gate .all i.ok{background:var(--okbg);color:var(--ok)}.b13-gate .all i.no{background:var(--no);color:var(--bg)}
.b13-gate .pics{display:flex;flex-wrap:wrap;gap:8px;padding:0 10px 10px}.b13-gate .pics img{height:72px;width:auto;border-radius:4px;display:block;border:1px solid var(--line)}.b13-gate .pics figure{background:none;font-size:12px;color:var(--mute);border-radius:0}.b13-gate .pics .bad{color:var(--no);font-weight:400}
.b13-gate .key{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:var(--mute);margin-bottom:8px}
@media(max-width:700px){.pt-lesson .b13-gate .report button{grid-template-columns:14px 80px minmax(0,1fr) 42px;gap:6px;padding:4px 6px}.b13-gate .all{font-size:12px}}`;

const lesson = {
  id: "automated-gates",
  title: "Automated gates",
  intro: "Nine checks, run here on real model files: the shared test set and the extra models. Pick a check to see the place on the model, and pick another model below.",
  look: "Which failures would you block a build for, and which would you only warn about? Open the coffee cup, the jam jar and the tin can on open edges: which of those openings are mistakes? Compare the television's pivot with how it was made: its pose is on purpose. Make the triangle limit stricter: which models fall first? All the limits are guesses. The triangle limits per size class come from the style contract, but the sizes that divide the classes, the real-size ranges and everything else are not a spec. Nothing here is hooked to a build: it runs when you open this card.",
  controls: [
    { key: "strict", label: "Triangle limit", type: "range", min: 0.5, max: 2.5, step: 0.25, value: 1, format: (v) => `× ${v}` },
    { key: "allowOpen", label: "Allow open edges on two-sided parts", type: "toggle", value: false },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-gate" });
    root.append(el("style", { textContent: CSS }), wrap);
    const glbs = new Map(await Promise.all(LIST.map(async (m) => [m.id, await readGlb(m.url)])));
    if (!wrap.isConnected) return {};
    const booth = makeBooth(), stage = makeStageFor(booth), look = { yaw: 0.65, pitch: 0.3 };
    let pick = FIRST.id, check = FIRST.check, runs = null, dead = false, shown = null, urls = [];
    const c = canvas(10), name = el("b"), info = el("span"), what = el("span"), pics = el("div", { className: "pics" });
    const fig = el("figure", {}, c, el("figcaption", {}, name, info, what), pics), row = el("div", { className: "b8-tiles" }, fig);
    const report = el("div", { className: "report" }), verdict = el("p", { className: "verdict" }), rep = el("div", { className: "pt-card" }, verdict, report);
    const all = el("div", { className: "all" }), took = el("h3");
    wrap.append(el("div", { className: "b8-side", style: "--cols:minmax(0,1.1fr) minmax(0,1fr)" }, row, rep),
      el("div", { className: "pt-card" }, took, el("div", { className: "key" }, ...CHECKS.map(([, label], i) => el("span", { textContent: `${i + 1} ${label}` }))), all));
    const tiles = makeTiles(row, [{ canvas: c, draw: (cv) => stage.draw(cv, look) }], { turn: turner(look, -0.4, 1.3) });

    function runAll() {
      const t = performance.now();
      runs = new Map(LIST.map((m) => [m.id, runChecks(glbs.get(m.id), { cm: m.cm, strict: state.strict, allowOpen: state.allowOpen })]));
      const ms = performance.now() - t, good = [...runs.values()].filter((r) => r.checks.every((k) => k.pass)).length;
      took.textContent = `${good} of ${LIST.length} models pass all nine. ${num(LIST.length * 9)} checks took ${Math.round(ms)} ms in this browser`;
    }
    function drawReport() {
      const m = LIST.find((x) => x.id === pick), run = runs.get(pick), failed = run.checks.filter((k) => !k.pass).length;
      verdict.replaceChildren(m.name, chip(failed ? "no" : "ok", failed ? `${failed} of 9 fail` : "all 9 pass"), el("span", { className: "pt-sample", style: "font-family:\"IBM Plex Sans\",sans-serif", textContent: "Limits are a guess" }));
      report.replaceChildren(...run.checks.map((k, i) => {
        const b = el("button", { type: "button" }, el("span", { textContent: i + 1 }), el("b", { textContent: k.label }), el("span", {}, k.value, el("small", { textContent: k.limit })), chip(k.pass ? "ok" : "no", k.pass ? "pass" : "fail"));
        b.setAttribute("aria-pressed", k.id === check);
        b.addEventListener("click", () => { check = k.id; drawReport(); drawMarks(); });
        return b;
      }));
    }
    function drawAll() {
      all.replaceChildren(...LIST.map((m) => {
        const run = runs.get(m.id), b = el("button", { type: "button", ariaLabel: `${m.name}: ${run.checks.filter((k) => !k.pass).length} of 9 fail` }, el("span", { textContent: m.name }), ...run.checks.map((k, i) => el("i", { className: k.pass ? "ok" : "no", textContent: k.pass ? i + 1 : "×", title: k.label })));
        b.setAttribute("aria-pressed", m.id === pick);
        b.addEventListener("click", () => {
          pick = m.id;
          // Open on the check that failed first, so there is something to see
          const bad = run.checks.filter((k) => !k.pass);
          if (!bad.some((k) => k.id === check)) check = bad[0]?.id ?? "budget";
          for (const o of all.children) o.setAttribute("aria-pressed", o === b);
          drawReport(); drawMarks();
        });
        return b;
      }));
    }
    async function drawMarks() {
      const id = pick, m = LIST.find((x) => x.id === id), run = runs.get(id), k = run.checks.find((x) => x.id === check), glb = glbs.get(id);
      name.textContent = `${m.name}, ${k.label.toLowerCase()}`;
      info.textContent = `${num(run.tris)} triangles · ${num(run.joined.pos.length / 3)} vertices · ${kb(glb.bytes.length)} file`;
      what.textContent = WHY[check];
      for (const u of urls) URL.revokeObjectURL(u);
      urls = [];
      pics.replaceChildren(...(check === "textures" ? glb.images.map((im) => { const u = URL.createObjectURL(new Blob([im.bytes], { type: im.mime })); urls.push(u); return el("figure", {}, el("img", { src: u, alt: "" }), el("span", { className: k.images.includes(im) ? "bad" : "", textContent: `${im.w} × ${im.h}` })); }) : []));
      if (shown !== id) {
        const object = await sceneOf(m.url);
        if (dead || pick !== id) return freeScene(object);
        stage.show(object, run.box);
        shown = id;
      }
      stage.mark(runs.get(id).checks.find((x) => x.id === check), run);
      tiles.schedule();
    }
    await frame();
    runAll(); drawReport(); drawAll(); drawMarks();
    return {
      update() { runAll(); drawReport(); drawAll(); drawMarks(); },
      dispose() { dead = true; for (const u of urls) URL.revokeObjectURL(u); tiles.dispose(); stage.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d");
  for (const [i, [id, check]] of [["parcel", "slivers"], ["tv", "pivot"]].entries()) {
    const m = LIST.find((q) => q.id === id), run = runChecks(await readGlb(m.url), m), s = makeStageFor(booth), c = canvas(320, 280), k = run.checks.find((q) => q.id === check);
    s.show(await sceneOf(m.url), run.box); s.mark(k, run); s.draw(c, { yaw: 0.65, pitch: 0.35 }); s.free();
    x.drawImage(c, i * 320, 100);
    x.fillStyle = "#c8321c"; x.font = "700 36px Archivo, sans-serif"; x.textAlign = "center"; x.fillText(k.label, 150 + i * 290, 50);
    x.font = "600 25px 'IBM Plex Sans', sans-serif"; x.fillText(check === "pivot" ? "under the ground" : `${k.value} found`, 150 + i * 290, 88);
  }
  booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
