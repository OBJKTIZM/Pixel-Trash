/* Era-accurate details: four can tops, modeled, at one scale. Sealed or opened. */
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { ERAS, LID, buildEraCan } from "./lib/b11-cans.js";

const WHEN = { "1950s": "About 1935 to the early 1960s", "1970s": "About 1965 to the late 1970s", "1980s": "From about 1975", "2010s": "From the late 1990s" };
const SHAPE = {
  "1950s": ["Plain end, opened with a punch", "Two punched holes, flaps folded in"],
  "1970s": ["Scored teardrop, ring on a rivet", "Strip torn out, with its ring"],
  "1980s": ["Scored oval, tab on a rivet", "Panel pushed in, tab stays on"],
  "2010s": ["Larger oval on a narrower end", "Wide panel pushed in, tab stays on"],
};
// A small hard light, so grooves, tabs and flaps throw shadows.
function lamp({ light, scene }) {
  light.position.set(-0.11, 0.2, 0.02);
  light.intensity = 2.4;
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -0.042, right: 0.042, top: 0.042, bottom: -0.042, near: 0.05, far: 0.5 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.0003;
  light.shadow.radius = 2;
  scene.environmentIntensity = 0.75;
  return { dispose: () => light.shadow.dispose() };
}
const panel = (era, opened, close, detail = 1) => ({
  label: LID[era].name, object: buildEraCan({ body: era, opened, top: 22, detail }), setup: lamp,
  frame: close ? { reach: 0.019, rise: 0.006 } : { reach: 0.03, rise: 0.01 },
  note: `${WHEN[era]}. ${SHAPE[era][opened ? 1 : 0]}`,
});
const panels = (opened = true, close = false, detail = 1) => ERAS.map((e) => panel(e, opened, close, detail));

const VIEW = { yaw: 0.5, pitch: 0.86, shadows: true };
const lesson = {
  id: "era-accurate-details",
  title: "Era-accurate details",
  intro: "The tops of four drinks cans at one scale, each with the way of opening it that its time used. Dates are approximate and overlap. Only the top 22 mm of each can is modeled.",
  look: "Which details could you swap between two cans without anyone noticing, and which would look wrong at once? Look at the width of the lid against the can, the rim, the shape of the hole, and what is left behind after opening. Sizes are typical values from general knowledge, not measured from real cans. The score lines, pressed words and turning marks are a normal map drawn in code. Everything else is geometry.",
  viewer: VIEW,
  spin: false,
  controls: [
    { key: "opened", label: "State", type: "choice", value: true, options: [[false, "Sealed"], [true, "Opened"]] },
    { key: "close", label: "Closer", type: "toggle", value: false },
  ],
  update({ opened, close }, { viewer }) { panels(opened, close).forEach((p, i) => viewer.replace(i, p)); },
  panels: async () => panels(),
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(panels(true, false, 0.6), { ...VIEW, pitch: 0.95 });
  mountCard(stage, still, lesson);
}
