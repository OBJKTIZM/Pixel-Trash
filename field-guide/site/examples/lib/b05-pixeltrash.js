/* A one-function product mock: pixeltrash.can({ seed, era }) returns a can, ready for a scene.
   The era sets the construction and the print style. The seed sets everything else. */
import { random } from "./pilota-can.js";
import { buildDrink } from "./b05-cans.js";

const NAMES = ["ZINDARO", "PELLOVA", "MORRIGO", "BRUNSKA", "SOLVETTE", "OKTAVIN", "GLIMSEY", "TARROVEL"];
const DRINKS = ["COLA", "ORANGE", "CHERRY", "GINGER ALE", "LEMONADE", "ROOT BEER"];
// Approximate. Each is one can style people would recognize from around that year.
const ERAS = {
  1965: { art: "oval", baseSeam: true, neckIn: 0, neckHigh: 0, footIn: 0, footHigh: 0, baseDome: 0, rimHigh: 3.4, rimOut: 1.6, height: 121, mouth: "punched", rust: [0.25, 1], fade: [0.3, 0.8], crush: 0.12 },
  1978: { art: "stripes", baseSeam: false, neckIn: 2.2, neckHigh: 5, height: 122, mouth: "teardrop", rust: [0, 0.12], fade: [0.15, 0.6], crush: 0.3 },
  1995: { art: "burst", neckIn: 5.5, neckHigh: 13, height: 116, mouth: "tab", rust: [0, 0], fade: [0, 0.2], crush: 0.4 },
  2020: { art: "quiet", diameter: 58, neckIn: 4.5, neckHigh: 12, height: 145, mouth: "tab", rust: [0, 0], fade: [0, 0], crush: 0.3 },
};
export const eras = Object.keys(ERAS).map(Number);

// Everything a call decides, as plain values.
export function spec({ seed, era }) {
  const { rust, fade, crush, ...made } = ERAS[era] ?? (() => { throw new Error(`No era ${era}. Use ${eras.join(", ")}.`); })();
  const r = random(seed, `can ${era}`), between = ([a, b]) => Math.round((a + r() * (b - a)) * 100) / 100, pick = (list) => list[Math.floor(r() * list.length)];
  return {
    ...made, seed,
    name: pick(NAMES), drink: pick(DRINKS), hue: Math.floor(r() * 360),
    rust: between(rust), fade: between(fade),
    dents: Math.floor(r() * 4), crush: r() < 0.5 ? 0 : between([0.05, crush]),
  };
}
export const can = (options) => buildDrink(spec(options));
