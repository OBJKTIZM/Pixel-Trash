/* Spec is the source of truth: an editable spec that is checked, then built. The GLB is made from it and can be thrown away. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { PRESETS, buildCan, ground, sizeOf } from "./lib/pilota-can.js";
import { BOX, codeOf, exportGlb, kb, MARK, oncePerFrame, onPhone, shapeCode, shapeViewer, styled } from "./lib/b05-kit.js";

const TABS = ["ring", "stay", "none"];
const START = { width: 106, depth: 62, height: 25, corner: 44, sides: 20, tab: "ring", brand: "GULLMARSH", hue: 212, dents: 1, crush: 0, seed: 5 };

/* ---------- Checking ---------- */
const number = (unit, min, max, { whole, multiple } = {}) => (text, key) => {
  const t = text.trim(), want = `Write a number from ${min} to ${max}${unit ? `, in ${unit}` : ""}, such as ${START[key]}.`;
  if (t === "") throw new Error(`${key} is empty. ${want}`);
  if (/^-?\d+,\d+$/.test(t)) throw new Error(`Use a point, not a comma: ${t.replace(",", ".")}.`);
  const bare = t.match(/^(-?[\d.]+)\s*([a-z%]+)$/i);
  if (bare && Number.isFinite(Number(bare[1]))) throw new Error(unit ? `Lengths are in ${unit}, without the unit. Write ${Number(bare[1]) * ({ cm: 10, m: 1000 }[bare[2].toLowerCase()] ?? 1)}.` : `Leave out "${bare[2]}" and write ${bare[1]}.`);
  const v = Number(t);
  if (!Number.isFinite(v)) throw new Error(`"${t}" isn't a number. ${want}`);
  if (v < min) throw new Error(`${v} is too low. The lowest ${key} is ${min}${unit ? ` ${unit}` : ""}.`);
  if (v > max) throw new Error(`${v} is too high. The highest ${key} is ${max}${unit ? ` ${unit}` : ""}.`);
  if (whole && !Number.isInteger(v)) throw new Error(`${v} isn't whole. Try ${Math.round(v)}.`);
  if (multiple && v % multiple) throw new Error(`${v} can't be shared between ${multiple} corners. Try ${Math.max(min, v - (v % multiple))} or ${Math.min(max, v + multiple - (v % multiple))}.`);
  return v;
};
const apart = (a, b) => {      // how many letters differ, for "did you mean"
  let row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) row = row.reduce((out, up, j) => [...out, j ? Math.min(up + 1, out[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length];
};
const oneOf = (list) => (text) => {
  const t = text.trim().toLowerCase();
  if (list.includes(t)) return t;
  const near = t && list.map((v) => [apart(t, v), v]).sort((x, y) => x[0] - y[0])[0];
  throw new Error(`${t ? `"${text.trim()}" isn't a choice.` : "Empty."} ${near && near[0] <= 2 ? `Did you mean ${near[1]}? ` : ""}Use ${list.join(", ").replace(/, (\w+)$/, " or $1")}.`);
};
const brand = (text) => {
  const t = text.trim().toUpperCase();
  if (!/^[A-Z ]{2,12}$/.test(t)) throw new Error(t.length < 2 || t.length > 12 ? `The label has room for 2 to 12 letters. This has ${t.length}.` : "Use the letters A to Z and spaces only.");
  return t;
};
const FIELDS = {
  width: ["mm", number("mm", 70, 140)], depth: ["mm", number("mm", 40, 90)], height: ["mm", number("mm", 15, 60)],
  corner: ["mm across", number("mm", 16, 90)], sides: ["all round", number("", 8, 40, { whole: true, multiple: 4 })],
  tab: [TABS.join(", "), oneOf(TABS)], brand: ["invented", brand], hue: ["0 to 359", number("", 0, 359, { whole: true })],
  dents: ["", number("", 0, 6, { whole: true })], crush: ["0 to 0.6", number("", 0, 0.6)], seed: ["", number("", 1, 999, { whole: true })],
};
// Reads all the text. Returns the spec, or a message for each field that is wrong.
function check(text) {
  const spec = {}, errors = {};
  for (const [k, [, read]] of Object.entries(FIELDS)) try { spec[k] = read(text[k], k); } catch (err) { errors[k] = err.message; }
  const least = Math.min(spec.width, spec.depth);
  if (spec.corner > least) errors.corner = `${spec.corner} is wider than the tin, which is ${least} mm at its narrowest. Use ${least} or less.`;
  return Object.keys(errors).length ? { errors } : { spec };
}
const textOf = (spec) => Object.fromEntries(Object.entries(spec).map(([k, v]) => [k, String(v)]));
const specCode = (spec) => codeOf(JSON.stringify(spec));

/* ---------- Building ---------- */
const tin = (s) => buildCan({ ...PRESETS.fish, diameter: s.corner, stretch: [s.width - s.corner, s.depth - s.corner], height: s.height, sides: s.sides, tab: s.tab, brand: s.brand, hue: s.hue, dents: s.dents, crush: s.crush, seed: s.seed });
const frame = { reach: 0.064, rise: 0.034 };
const panel = (s) => { const object = tin(s); return { label: "Built from the spec", object, setup: ground, frame, note: `${sizeOf(object).join(" × ")} mm` }; };

const MISTAKES = [["height", "tall", "A word"], ["height", "400", "Too high"], ["width", "106mm", "A unit"], ["sides", "18", "18 sides"], ["tab", "rnig", "A typo"], ["corner", "80", "Corner too wide"]];

async function body(el) {
  let text = textOf(START), good = START, errors = null, open = true;
  const cols = make("div", { className: "pt-cols" }), left = make("div", { className: "pt-card" }), right = styled("div", "display:grid;gap:12px;min-width:0"), view = make("div");
  if (onPhone()) { right.style.display = "contents"; view.style.cssText = "order:-1;position:sticky;top:-12px;z-index:3;background:var(--bg);padding:4px 0"; }
  right.append(view);
  cols.append(left, right);
  el.append(cols);
  const viewer = createViewer(view, [panel(good)], { pitch: 0.62, yaw: 0.35 });
  shapeViewer(view, 1, onPhone() ? "170px" : "clamp(220px,44vh,530px)");
  const badge = styled("div", "position:absolute;left:10px;top:10px;z-index:3;font:400 14px/1.3 'IBM Plex Sans',sans-serif;padding:5px 10px;border-radius:8px;background:var(--yel);color:#141414;max-width:calc(100% - 40px)", { hidden: true, textContent: "Showing the last good model" });
  view.querySelector(".pt-viewer").append(badge);

  // The spec, one editable line per field
  const lines = {};
  left.append(make("h3", { textContent: "fish-tin.spec" }));
  const list = styled("div", "display:grid;gap:3px;font:15px/1.4 ui-monospace,Menlo,monospace");
  for (const [k, [hint]] of Object.entries(FIELDS)) {
    const input = styled("input", `${BOX}font:16px ui-monospace,Menlo,monospace;width:${k === "brand" ? 150 : 96}px;min-height:34px;padding:3px 8px`, { type: "text", value: text[k], ariaLabel: k, autocomplete: "off", spellcheck: false, id: `pt-truth-${k}` });
    const says = styled("div", "flex-basis:100%;font:400 14px/1.35 'IBM Plex Sans',sans-serif;color:light-dark(#b3261e,#ff9a8f);padding:0 0 4px", { id: `pt-truth-${k}-says`, hidden: true });
    input.setAttribute("aria-describedby", says.id);
    input.addEventListener("input", () => { text[k] = input.value; redo.go(); });
    lines[k] = { input, says };
    list.append(styled("div", "display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px", {}, styled("span", "width:66px", { textContent: `${k}:` }), input, styled("span", "font:13px 'IBM Plex Sans',sans-serif;color:var(--mute)", { textContent: hint }), says));
  }
  left.append(list);
  const tries = styled("div", "display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"), undo = make("button", { type: "button", textContent: "Back to the last good spec" });
  const write = (next) => { text = next; for (const [k, l] of Object.entries(lines)) l.input.value = text[k]; redo.go(); };
  for (const [k, bad, label] of MISTAKES) {
    const b = make("button", { type: "button", textContent: label });
    b.addEventListener("click", () => write({ ...textOf(good), [k]: bad }));
    tries.append(b);
  }
  undo.addEventListener("click", () => write(textOf(good)));
  left.append(styled("p", "margin:12px 0 0;font-size:14px", { textContent: "Try a mistake, or type your own:" }), tries, styled("div", "margin-top:6px", {}, undo));

  // The exported files
  const card = make("div", { className: "pt-card" }), make1 = make("button", { type: "button", textContent: "Make the GLB" }), drop = make("button", { type: "button", textContent: "Delete the GLB" });
  const table = make("table", { className: "pt-table" }), says = styled("p", "margin:8px 0 0", { className: "pt-status", role: "status" });
  card.append(make("h3", { textContent: "fish-tin.glb" }), styled("div", "display:flex;flex-wrap:wrap;gap:6px", {}, make1, drop), says, styled("div", "", { className: "pt-scroll" }, table));
  right.append(card);
  const files = [];
  let busy = false;
  function showFiles() {
    const last = files.at(-1), now = specCode(good);
    make1.disabled = busy || !!errors;
    drop.disabled = busy || !last || last.gone;
    for (const b of [make1, drop]) b.style.opacity = b.disabled ? 0.45 : 1;
    says.textContent = busy ? "Making the file…" : errors ? "Fix the spec to make a file." : !last ? "No file yet." : last.gone ? "No file. The spec is still here." : last.spec === now ? "The file matches the spec." : "The spec has changed since this file was made.";
    table.replaceChildren();
    if (!files.length) return;
    table.createTHead().append(make("tr", {}, ...["File", "Spec code", "Shape code", "Size", "State"].map((t) => styled("th", "padding:5px 6px 5px 0;font-size:13px", { textContent: t, scope: "col" }))));
    const tbody = table.createTBody();
    for (const f of files.slice(-4)) {
      const state = f.gone ? "deleted" : f !== last ? "replaced" : f.spec === now ? "current" : "out of date";
      const cells = [String(f.n), f.spec.slice(0, 5), f.shape.slice(0, 5), kb(f.size), state];
      tbody.append(make("tr", {}, ...cells.map((t, i) => styled("td", "padding:5px 6px 5px 0;font-size:14px", {}, i === 1 || i === 2 ? styled("code", "padding:0;background:none;font:14px ui-monospace,Menlo,monospace", { textContent: t }) : i === 4 && state === "current" ? styled("mark", MARK, { textContent: t }) : t))));
    }
  }
  make1.addEventListener("click", async () => {
    const spec = { ...good };
    busy = true; showFiles();
    try {
      const glb = await exportGlb(() => tin(spec));
      files.push({ n: files.length + 1, spec: specCode(spec), shape: shapeCode(glb), size: glb.length });
    } catch (err) { console.error(err); } finally { busy = false; if (open) showFiles(); }
  });
  drop.addEventListener("click", () => { files.at(-1).gone = true; showFiles(); });

  function rebuild() {
    const result = check(text), was = specCode(good);
    errors = result.errors ?? null;
    for (const [k, l] of Object.entries(lines)) {
      const bad = errors?.[k];
      l.says.hidden = !bad;
      l.says.textContent = bad ?? "";
      l.input.setAttribute("aria-invalid", !!bad);
      l.input.style.borderColor = bad ? "light-dark(#b3261e,#ff9a8f)" : "var(--mute)";
      l.input.style.boxShadow = bad ? "0 0 0 1px light-dark(#b3261e,#ff9a8f)" : "";
    }
    badge.hidden = !errors;
    undo.disabled = !errors;
    undo.style.opacity = errors ? 1 : 0.45;
    if (!errors) { good = result.spec; if (specCode(good) !== was) viewer.replace(0, panel(good)); }
    showFiles();
  }
  const redo = oncePerFrame(rebuild);
  rebuild();
  return {
    update(s, key) { if (key === "wire") viewer.setWireframe(s.wire); else write(textOf(START)); },
    dispose() { open = false; redo.stop(); viewer.dispose(); },
  };
}

const lesson = {
  id: "spec-is-the-source-of-truth",
  title: "Spec is the source of truth",
  intro: "Every line of this spec can be edited, and the tin is rebuilt from it. Values are checked first. The GLB is made from the spec on request, and kept only in this panel.",
  look: "Make the GLB, delete it, make it again, and compare the codes. Then change a field and change it back. Which of the two would you keep if you could only keep one? Try some mistakes: which messages help you fix the value, and which mistakes does the check let through? Codes are worked out from the spec's text, and from the bytes of the file's shape. Pictures aren't included: the browser paints them, and can place a few pixels differently each time, so the size may vary a little.",
  controls: [
    { key: "reset", label: "Start over", type: "action" },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) { const { object, setup } = panel(START); still = renderStill([{ object, setup }], { width: 400, height: 380, pitch: 0.6, yaw: 0.35 }); }
  const box = styled("div", "display:grid;grid-template-columns:auto 1fr;width:100%;height:100%;align-items:center"), code = styled("div", "font:400 13px/1.7 ui-monospace,Menlo,monospace;white-space:pre;padding:0 0 22px 14px");
  code.append("width: 106\n", "height: ", styled("mark", MARK, { textContent: "25" }), "\ntab: ring\nhue: 212");
  box.append(code, styled("img", "width:100%;height:100%;object-fit:contain;min-width:0", { src: still, alt: "" }));
  mountCard(stage, box, lesson);
}
