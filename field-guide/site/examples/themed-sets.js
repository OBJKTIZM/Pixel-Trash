/* Themed sets: a cover picture for a set, made from a 3D scene of its own items, with the list of what is in it. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { makeBooth } from "./lib/pilotb-booth.js";
import { STYLE, canvasOf, develop, el, num, oncePerFrame, sample, sizeText, toPixel } from "./lib/b17-kit.js";
import { beachCleanup, gasStation, motelRoom } from "./lib/b17-scenes.js";

const W = 900, H = 1200;
const THEMES = {
  gas: { no: "01", title: ["Gas", "station"], build: gasStation, ink: "#fff3d6", mark: "#ffcf33", size: 212, shade: ["rgba(6,8,18,.74)", "rgba(6,8,18,0)"], finish: { vignette: 0.36, grain: 8, tint: [1.14, 1.12, 1.08] } },
  motel: { no: "02", title: ["Motel", "room"], build: motelRoom, ink: "#ffe9c4", mark: "#ff7d92", size: 212, shade: ["rgba(30,8,6,.72)", "rgba(30,8,6,0)"], finish: { vignette: 0.4, grain: 8, tint: [1.15, 1.12, 1.1] } },
  beach: { no: "03", title: ["Beach", "cleanup"], build: beachCleanup, ink: "#26303f", mark: "#b8402a", size: 212, shade: ["rgba(255,240,220,.42)", "rgba(255,240,220,0)"], finish: { vignette: 0.28, grain: 7, tint: [1.02, 1, 0.97] } },
};
const ready = () => Promise.all(['800 100px "Archivo"', '600 30px "IBM Plex Sans"'].map((f) => document.fonts.load(f).catch(() => {})));

/* Builds the scene, takes the picture, reads off where each item is, and frees the scene. */
async function shoot(booth, id, w = W, h = H) {
  const t = THEMES[id], s = await t.build(booth), camera = new THREE.PerspectiveCamera(30, w / h, 0.1, 100), picture = canvasOf(w, h), big = canvasOf(w * 1.5, h * 1.5);
  s.look(camera, w / h);
  booth.shoot(s.scene, camera, big);
  const x = picture.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high"; x.drawImage(big, 0, 0, w, h);
  develop(picture, t.finish);
  const items = s.items.map((k) => ({ id: k.id, name: k.name, count: k.count, facts: k.facts, spots: k.at.map((p) => toPixel(camera, p, w, h)).filter(([a, b]) => a > 0 && a < w && b > 0 && b < h) })).sort((a, b) => b.facts.y * b.facts.x * b.facts.z - a.facts.y * a.facts.x * a.facts.z);
  const out = { picture, items, scenery: s.scenery };
  s.free();
  return out;
}
function cover(canvas, set, t, { title = true } = {}) {
  const w = canvas.width, h = canvas.height, k = w / W, x = canvas.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.drawImage(set.picture, 0, 0, w, h);
  if (!title) return;
  x.setTransform(k, 0, 0, k, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, t.shade[0]); g.addColorStop(0.7, t.shade[0].replace(/[\d.]+\)$/, (a) => `${parseFloat(a) * 0.6})`)); g.addColorStop(1, t.shade[1]);
  x.fillStyle = g; x.fillRect(0, 0, W, 540);
  x.textBaseline = "alphabetic"; x.textAlign = "left";
  x.fillStyle = t.mark; x.fillRect(60, 66, 74, 10);
  x.font = '600 34px "IBM Plex Sans", Arial, sans-serif'; x.fillStyle = t.ink; x.fillText(`Pixel Trash, set ${t.no}`, 152, 82);
  x.letterSpacing = "-6px"; x.font = `800 ${t.size}px "Archivo", "Arial Black", sans-serif`;
  let size = t.size; for (const word of t.title) { const m = x.measureText(word).width; if (m > 790) size = Math.min(size, (t.size * 790) / m); }
  x.font = `800 ${size}px "Archivo", "Arial Black", sans-serif`;
  t.title.forEach((word, i) => x.fillText(word, 50, 92 + size * (0.86 + i * 0.84)));
  x.letterSpacing = "0px";
  x.setTransform(1, 0, 0, 1, 0, 0);
}
function pins(canvas, set, only) {
  const x = canvas.getContext("2d"), k = canvas.width / W;
  set.items.forEach((it, i) => {
    if (only !== "all" && only !== it.id) return;
    for (const [px, py] of it.spots) {
      const a = px * k, b = py * k, r = 25 * k + 3;
      x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = "#ffd400"; x.fill(); x.lineWidth = 3 * k; x.strokeStyle = "#141414"; x.stroke();
      x.fillStyle = "#141414"; x.font = `700 ${28 * k + 2}px "IBM Plex Sans", Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(i + 1, a, b + 1);
    }
  });
}

const KIND = `
.ts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px 32px;align-items:start}
.ts-cover{position:relative;border-radius:8px;overflow:hidden;box-shadow:0 12px 30px rgb(0 0 0/.25);background:var(--g2);aspect-ratio:3/4}
.ts-cover canvas{width:100%;height:100%}
.ts-cover p{position:absolute;inset:0;display:grid;place-content:center}
.ts-small{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;margin-top:12px}
.ts-small figure{margin:0}
.ts-small canvas{border-radius:4px}
.ts-small figcaption{font-size:12px;color:var(--mute);margin-top:3px}
.ts-list{display:grid;gap:8px}
.ts-list .sum{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline}
.ts-list .sum b{font:400 19px/1.25 "IBM Plex Sans",sans-serif}
.pt-lesson .ts-row{display:grid;grid-template-columns:28px minmax(0,1.15fr) 42px minmax(0,1.3fr) minmax(52px,auto);gap:8px;align-items:center;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:5px 6px;min-height:36px;font-size:14px;font-variant-numeric:tabular-nums}
.ts-row i{font-style:normal;font-weight:400;font-size:13px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--g2);color:var(--ink)}
.ts-row span:nth-child(2){font-weight:400;line-height:1.25}
.ts-row span:nth-child(3),.ts-row span:nth-child(5){text-align:right}
.pt-lesson .ts-row:hover{background:var(--g1)}
.pt-lesson .ts-row[aria-pressed=true]{background:var(--g2);color:var(--ink);border-color:var(--line)}
.ts-row[aria-pressed=true] i{background:#ffd400;color:#141414}
.ts-head{display:grid;grid-template-columns:28px minmax(0,1.15fr) 42px minmax(0,1.3fr) minmax(52px,auto);gap:8px;padding:0 6px;font-size:12px;color:var(--mute)}
.ts-head span:nth-child(3),.ts-head span:nth-child(5){text-align:right}
@media(max-width:800px){.ts{grid-template-columns:minmax(0,1fr)}}
@media(max-width:480px){.pt-lesson .ts-row,.ts-head{grid-template-columns:26px minmax(0,1fr) 34px minmax(0,1.1fr);gap:6px}.ts-row span:nth-child(5),.ts-head span:nth-child(5){display:none}.pt-lesson .ts-row{font-size:13.5px}}`;

const kept = new Map();          // finished pictures, so a theme is only built once
async function body(root, { state }) {
  const booth = makeBooth();
  let dead = false, set = null, only = null, seen = "";
  root.append(el("style", { textContent: STYLE + KIND }));
  const main = canvasOf(W, H), wait = el("p", { className: "pt-status", textContent: "Building the scene" }), frame = el("div", { className: "ts-cover" }, main, wait);
  const sizes = [150, 90, 56].map((w) => ({ w, canvas: canvasOf(w * 2, Math.round((w * 8) / 3)) })), small = el("div", { className: "ts-small" }, ...sizes.map(({ w, canvas }) => { canvas.style.width = `${w}px`; return el("figure", {}, canvas, el("figcaption", { textContent: `${w} px` })); }));
  const list = el("div", { className: "ts-list" });
  main.setAttribute("role", "img");
  root.append(el("div", { className: "b17" }, el("div", { className: "ts" }, frame, el("div", {}, list, small))));
  function draw() {
    if (dead || !set) return;
    const t = THEMES[state.theme];
    main.width = W; main.height = H;
    cover(main, set, t, { title: state.title });
    if (state.pins) pins(main, set, "all"); else if (only) pins(main, set, only);
    main.setAttribute("aria-label", `Cover of the set ${t.title.join(" ")}, showing ${set.items.length} kinds of item.`);
    for (const s of sizes) {
      // Shrunk in steps, so the small ones stay clean
      const a = canvasOf(W / 2, H / 2), full = canvasOf(W, H);
      cover(full, set, t, { title: state.title });
      a.getContext("2d").imageSmoothingQuality = "high"; a.getContext("2d").drawImage(full, 0, 0, W / 2, H / 2);
      const x = s.canvas.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(a, 0, 0, s.canvas.width, s.canvas.height);
    }
  }
  function showList() {
    const t = THEMES[state.theme], pieces = set.items.reduce((a, i) => a + i.count, 0), tris = set.items.reduce((a, i) => a + i.count * i.facts.tris, 0), rows = [];
    const row = (it, i) => {
      const b = el("button", { type: "button", className: "ts-row", ariaLabel: `${i + 1}, ${it.name}, ${it.count} in the set` }, el("i", { textContent: i + 1 }), el("span", { textContent: it.name }), el("span", { textContent: `× ${it.count}` }), el("span", { textContent: sizeText(it.facts).replace(" cm", "") }), el("span", { textContent: num(it.facts.tris) }));
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => { only = only === it.id ? null : it.id; rows.forEach((r) => r.setAttribute("aria-pressed", r === b && only !== null)); queue(); });
      rows.push(b);
      return b;
    };
    list.replaceChildren(
      el("div", { className: "sum" }, el("b", { textContent: t.title.join(" ") }), el("span", { textContent: `${set.items.length} kinds, ${pieces} pieces, ${num(tris)} triangles` })),
      el("p", { className: "fine", textContent: "Counts, sizes and triangles are read from the scene and its models. Pick a row to find it on the cover." }),
      el("div", { className: "ts-head" }, ...["", "Item", "In it", "Size of one, cm", "Triangles"].map((c) => el("span", { textContent: c }))),
      el("div", {}, ...set.items.map(row)),
      el("p", { className: "fine" }, el("b", { textContent: "Not in the set: " }), `${set.scenery}. Built in code to stage the cover.`),
      el("div", { className: "bar" }, sample("Sample set number")));
  }
  async function show() {
    const id = state.theme;
    if (seen === id) return queue();
    seen = id; only = null; set = null;
    wait.style.display = "";
    main.style.opacity = 0.25;
    try {
      if (!kept.has(id)) kept.set(id, ready().then(() => new Promise((r) => setTimeout(r, 30))).then(() => { if (dead) throw new Error("closed"); return shoot(booth, id); }).catch((e) => { kept.delete(id); throw e; }));
      const got = await kept.get(id);
      if (dead || state.theme !== id) return;
      set = got;
      wait.style.display = "none"; main.style.opacity = 1;
      showList(); draw();
    } catch (err) { if (dead) return; console.error(err); wait.textContent = "The scene couldn't be built."; }
  }
  const queue = oncePerFrame(draw);
  await show();
  return { update() { show(); }, dispose() { dead = true; queue.stop(); Promise.allSettled([...kept.values()]).then(() => booth.free()); } };
}

const lesson = {
  id: "themed-sets",
  title: "Themed sets",
  intro: "Cover pictures for three themed sets. Each is one 3D scene, posed and lit with the set's own models, with the title set over it, and the list beside it is read from that scene.",
  look: "Look at the smallest covers first. Which set can you still name at 56 pixels? Then hide the title: does the picture alone say where it is? Which items could be in any of the three sets, and which make this one this one?",
  controls: [
    { key: "theme", label: "Set", type: "choice", value: "gas", options: [["gas", "Gas station"], ["motel", "Motel room"], ["beach", "Beach cleanup"]] },
    { key: "title", label: "Title", type: "toggle", value: true },
    { key: "pins", label: "Numbers on the cover", type: "toggle", value: false },
  ],
  body,
};

async function picture() {
  await ready();
  const booth = makeBooth(), set = await shoot(booth, "motel", 450, 600), c = canvasOf(640, 400), x = c.getContext("2d"), p = canvasOf(450, 600);
  booth.free();
  cover(p, set, THEMES.motel);
  x.fillStyle = "#2a1512"; x.fillRect(0, 0, 640, 400);
  x.filter = "blur(14px) brightness(.55)"; x.drawImage(p, -40, -200, 720, 960); x.filter = "none";
  x.shadowColor = "rgba(0,0,0,.6)"; x.shadowBlur = 24; x.drawImage(p, 176, 8, 288, 384);
  return c.toDataURL("image/jpeg", 0.92);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
