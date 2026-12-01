import { PRESETS, buildCan, canParams, ground, sizeOf } from "../../examples/lib/pilota-can.js";

const CANS = [["Drinks can", "drink"], ["Fish tin", "fish"], ["Food tin", "food"]];
const ROWS = [["Diameter", (p) => `${p.diameter} mm`], ["Height", (p) => `${p.height} mm`], ["Sides", (p) => p.sides, "sides"], ["Ribs", (p) => p.ribs || "none", "ribs"], ["Neck", (p) => (p.neckIn ? `${p.neckIn} mm in` : "none"), "neck"], ["Tab", (p) => p.tab], ["Label", (p) => `${p.label}, hue ${p.hue}`, "hue"], ["Crush", (p) => p.crush, "crush"]];
// Moving a slider changes all three. Until then each keeps its own value.
const change = (s) => ({ ...(s.sides && { sides: s.sides }), ...(s.ribs && { ribs: s.ribs, ribDepth: 2.2 }), ...(s.neck && { neckIn: s.neck, neckHigh: 5 + s.neck * 1.4 }), ...(s.crush && { crush: s.crush }) });
const own = (v) => (v ? String(v) : "its own");
const slider = (key, label, min, max, step) => ({ key, label, type: "slider", min, max, step, value: min, format: own });

export default {
  title: "Generators, not one-offs",
  intro: "Three cans, all made by the same generator. Brands are invented.",
  about: "A generator is code that builds a model from a handful of numbers. One can generator covers many sizes, brands and kinds of damage, so a fix to it reaches all of them. The idea is that 30 to 50 generators could cover a whole library. Numbers shows which values changed.",
  viewer: { pitch: 0.42 },
  tools: [slider("sides", "Sides", 0, 32, 4), slider("ribs", "Ribs", 0, 7, 1), slider("neck", "Neck", 0, 10, 1), slider("crush", "Crush", 0, 0.5, 0.05),
    { key: "reset", label: "Back to their own", type: "action", run: (s, say, set) => set({ sides: 0, ribs: 0, neck: 0, crush: 0 }) }],
  views: (s) => CANS.map(([label, preset]) => { const object = buildCan({ ...PRESETS[preset], ...change(s) }); return { label, object, setup: ground, frame: { reach: 0.056, rise: 0.078 }, note: `${sizeOf(object).join(" × ")} mm` }; }),
  table: (s) => ({ head: ["Parameter", ...CANS.map(([t]) => t)], rows: ROWS.map(([name, show, key]) => [name, ...CANS.map(([, p]) => { const v = show(canParams(PRESETS[p], change(s))); return key && s[key] ? { mark: v } : v; })]) }),
};
