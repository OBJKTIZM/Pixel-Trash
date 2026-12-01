/* Trash builder: a page mock where sliders drive the can generator and the result downloads as a GLB. */
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { countMesh, createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { PRESETS, buildCan, canParams, ground, sizeOf } from "./lib/pilota-can.js";

const SLIDERS = [
  ["diameter", "Diameter", 50, 90, 1, (v) => `${v} mm`],
  ["height", "Height", 60, 140, 1, (v) => `${v} mm`],
  ["sides", "Sides", 6, 32, 1, String],
  ["neckIn", "Neck", 0, 12, 0.5, (v) => (v ? `${v} mm` : "none")],
  ["ribs", "Ribs", 0, 7, 1, (v) => (v ? String(v) : "none")],
  ["dents", "Dents", 0, 6, 1, String],
  ["crush", "Crush", 0, 0.6, 0.05, (v) => v.toFixed(2)],
  ["hue", "Label hue", 0, 359, 1, String],
  ["seed", "Seed", 1, 99, 1, String],
];
const START = { start: "drink", ...pick(canParams(PRESETS.drink)), dents: 2, crush: 0.1, seed: 5 };
function pick(p) { return Object.fromEntries(SLIDERS.map(([k]) => [k, p[k]])); }
const paramsOf = ({ start, ...v }) => ({
  ...PRESETS[start], ...v,
  neckHigh: v.neckIn ? 5 + v.neckIn * 1.4 : 0,
  footHigh: start === "drink" ? Math.min(9, v.height * 0.1) : 0,
});
const frame = { reach: 0.055, rise: 0.076 };
const panel = (v) => ({ label: v.start === "drink" ? "Drinks can" : "Food tin", object: buildCan(paramsOf(v)), setup: ground, frame });

// Writes the can to a GLB, then reads that file back to check what is in it.
async function exportGlb(v) {
  const can = buildCan(paramsOf(v));
  can.name = "can";
  const free = (o) => o.traverse((m) => { if (m.isMesh) { m.geometry.dispose(); m.material.map?.dispose(); m.material.roughnessMap?.dispose(); m.material.dispose(); } });
  try {
    const bytes = await new GLTFExporter().parseAsync(can, { binary: true });
    const { scene } = await new GLTFLoader().parseAsync(bytes.slice(0), "");
    const back = { ...countMesh(scene), size: sizeOf(scene) };
    free(scene);
    return { bytes, back };
  } finally { free(can); }
}

async function body(el) {
  const v = { ...START };
  const page = make("div", { className: "pt-card" });
  page.style.cssText = "border:0;padding:0";
  const bar = make("div"), cols = make("div", { className: "pt-cols" }), right = make("div"), left = make("div");
  bar.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;padding:0 0 10px;border-bottom:1px solid var(--line)";
  const name = make("b", { textContent: "Trash builder" });
  name.style.cssText = "font:400 15px/1.25 'IBM Plex Sans',sans-serif;margin-right:auto";
  const starts = make("div", { className: "pt-seg", role: "group", ariaLabel: "Start from" });
  bar.append(name, starts);
  cols.style.padding = "16px 0 0";
  left.style.cssText = "display:grid;gap:10px;min-width:0";
  right.style.cssText = "display:grid;gap:12px;min-width:0";
  cols.append(left, right);
  page.append(bar, cols);
  el.append(page);

  // Sliders
  const knobs = make("div"), shown = {};
  knobs.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:6px 16px";
  for (const [key, label, min, max, step, format] of SLIDERS) {
    const out = make("b"), input = make("input", { type: "range", min, max, step });
    input.style.width = "100%";
    const show = () => { input.value = v[key]; out.textContent = format(v[key]); };
    input.addEventListener("input", () => { v[key] = Number(input.value); out.textContent = format(v[key]); queue(); });
    shown[key] = show;
    show();
    knobs.append(make("label", { className: "pt-range" }, make("span", {}, `${label} `, out), input));
  }

  // Counts and download
  const stats = make("dl");
  stats.style.cssText = "display:grid;grid-template-columns:repeat(3,auto);gap:2px 16px;margin:0;justify-content:start";
  const value = (label) => {
    const dd = make("dd"), dt = make("dt", { textContent: label });
    dt.style.cssText = "font-size:13px;color:var(--mute);grid-row:1";
    dd.style.cssText = "margin:0;font-weight:400;font-size:18px;grid-row:2;font-variant-numeric:tabular-nums";
    stats.append(dt, dd);
    return dd;
  };
  const tris = value("Triangles"), verts = value("Vertices"), size = value("Size in mm");
  const save = make("button", { type: "button", textContent: "Download GLB" });
  const wire = make("button", { type: "button", textContent: "Wireframe" }), spin = make("button", { type: "button", textContent: "Spin" });
  const actions = make("div"), status = make("p", { className: "pt-status", role: "status" });
  actions.style.cssText = "display:flex;flex-wrap:wrap;gap:8px";
  actions.append(save, wire, spin);
  status.style.cssText = "margin:0;min-height:3em";
  right.append(knobs, stats, actions, status);

  const viewer = createViewer(left, [panel(v)], { pitch: 0.34 });
  left.querySelector(".pt-cell").style.height = "clamp(230px,min(60vh,80vw),690px)";
  left.querySelector(".pt-viewer").style.gridTemplateColumns = "1fr";
  let open = true, waiting = 0;
  function build() {
    const next = panel(v), n = countMesh(next.object);
    tris.textContent = n.tris.toLocaleString();
    verts.textContent = n.verts.toLocaleString();
    size.textContent = sizeOf(next.object).join(" × ");
    viewer.replace(0, next);
    status.textContent = "";
  }
  // At most one rebuild per frame while a slider is dragged.
  function queue() { waiting ||= requestAnimationFrame(() => { waiting = 0; build(); }); }
  build();

  for (const [key, label] of [["drink", "Drinks can"], ["food", "Food tin"]]) {
    const b = make("button", { type: "button", textContent: label });
    b.setAttribute("aria-pressed", key === v.start);
    b.addEventListener("click", () => {
      Object.assign(v, pick(canParams(PRESETS[key])), { start: key });
      for (const x of starts.children) x.setAttribute("aria-pressed", x === b);
      for (const show of Object.values(shown)) show();
      queue();
    });
    starts.append(b);
  }
  const toggle = (b, apply) => { let on = false; b.setAttribute("aria-pressed", on); b.addEventListener("click", () => { on = !on; b.setAttribute("aria-pressed", on); apply(on); }); };
  toggle(wire, (on) => viewer.setWireframe(on));
  toggle(spin, (on) => viewer.setSpin(on));
  save.addEventListener("click", async () => {
    save.disabled = true;
    status.textContent = "Making the file…";
    try {
      const { bytes, back } = await exportGlb({ ...v });
      if (!open) return;
      const file = `can-${v.start}-seed-${v.seed}.glb`, url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
      make("a", { href: url, download: file }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = `${file}, ${Math.round(bytes.byteLength / 1024).toLocaleString()} KB. Read back from the file: ${back.tris.toLocaleString()} triangles, ${back.verts.toLocaleString()} vertices, ${back.size.join(" × ")} mm.`;
    } catch (err) {
      console.error(err);
      status.textContent = "Couldn't make the file";
    } finally { save.disabled = false; }
  });

  return { dispose() { open = false; cancelAnimationFrame(waiting); viewer.dispose(); } };
}

const lesson = {
  id: "trash-builder",
  title: "Trash builder",
  intro: "A mock of a builder page. The sliders drive the same can generator live, and the download is a real GLB with its textures inside.",
  look: "Make a can you'd put in a scene, then download it. Which sliders did you want that aren't here, and which could a visitor use to make something broken? The panel keeps one scale, so size changes are visible. Only the can page exists.",
  body,
};

let still = null;
function picture() {
  const box = make("div"), side = make("div"), img = make("img", { src: still, alt: "" });
  box.style.cssText = "display:grid;grid-template-columns:1fr 44%;width:100%;height:100%;align-items:center";
  img.style.cssText = "width:100%;height:100%;object-fit:contain;min-width:0";
  side.style.cssText = "display:grid;gap:7px;padding:36px 14px 0 0;font-size:13px";
  for (const [key, label, min, max, , format] of SLIDERS.filter(([k]) => ["height", "dents", "crush"].includes(k))) {
    const track = make("div"), dot = make("div");
    track.style.cssText = "height:4px;border-radius:2px;background:var(--line);position:relative;margin:5px 0";
    dot.style.cssText = `position:absolute;top:-4px;left:calc(${((START[key] - min) / (max - min)) * 100}% - 6px);width:12px;height:12px;border-radius:50%;background:var(--blue)`;
    track.append(dot);
    side.append(make("div", {}, `${label} ${format(START[key])}`, track));
  }
  box.append(img, side);
  return box;
}
export async function mount(stage) {
  if (!still) {
    const { object, setup } = panel(START);
    still = renderStill([{ object, setup }], { width: 360, height: 400 });
  }
  mountCard(stage, picture(), lesson);
}
