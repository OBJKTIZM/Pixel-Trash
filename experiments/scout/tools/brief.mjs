// Writes the builders' briefs for one batch from its sheet, batches/<name>.json, and lists its objects in sources.json. Added 2026-12-23.
// Usage, from the repo root: node experiments/scout/tools/brief.mjs chemicals
// With "low": true the builder works from library/docs/low-from-the-start.md, and "triangles" is what similar low models took (2026-12-25).
// The sheet: { set, notes: [lines for the whole batch], objects: [{ name, class, triangles, texture, size, shape, colour, wear, damage }] }
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const home = join(dirname(fileURLToPath(import.meta.url)), "..");
const sheet = JSON.parse(readFileSync(join(home, "batches", `${process.argv[2]}.json`), "utf8"));
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const an = (name) => (/^[aeiou]/i.test(name) ? "an" : "a");
const brief = (o) => `You are building one 3D model for an experiment. Your brief is below, exactly as written. Follow it.

---
Make a low-poly 3D model of a **${o.name.replace(/ take \d+$/, "")}**, found as junk after the end of the world, for a library of game assets.

Write it as one JavaScript module for three.js 0.187: \`export default function make()\` returns a \`THREE.Group\`. Draw any texture in code on a canvas, and load no files.

- Real size, in metres. Y is up, the origin is on the ground under the middle, and the front faces +Z.
- Game-ready low poly: ${sheet.low ? `as few triangles as still look detailed from ${o.class === "small" || o.class === "tiny" ? "0.6 m" : o.class === "large" ? "3 m" : "2 m"}. Similar low models took **${o.triangles}**` : `**${o.triangles}** triangles`}, and one texture of at most **${o.texture}** px.
- Realistic, not pixel art or voxels. Give it well-designed forms with some character, and details that still read at arm's length.
- Use \`MeshStandardMaterial\`.

Look at your model before you finish, and fix what you see. Then say in a few lines what you made, and what you would change with more time.
---

This one, one of a set of ${sheet.set}, each built by someone else and found together:

- Real size and what it is: ${o.size}
- Shape: ${o.shape}
- Colour: ${o.colour}
- Wear, in these places only: ${o.wear}
- Damage: ${o.damage}

The look, the same for the whole set. The owner chose it: crisp true shapes, one muted main colour, heavy age gathered in a few places, and about half of every surface left plain.

- Shape first. Well proportioned, as it left the factory or as it really grew, before any damage. Straight parts straight, round parts round.
- Plain does not mean smooth. Plain areas carry a very fine, low-contrast grain (1 to 3 px, a few percent lighter or darker than the base) and a slow, soft unevenness, so they read as old real material and not new plastic. No bigger specks, scratches or chips scattered there.
- Edges of rust, dirt and stains are irregular and soft, built from many small faint dabs or noise, never a polygon or a drawn outline. No wavy lines of one width, no evenly spaced repeats, nothing outlined in white or black, no bright orange. Rust is mostly dull brown, starts at seams, edges, feet and chips as one continuous ragged band, and runs down from there: never separate spots. Pits in it are tiny and only slightly darker, never black dots on orange.
- A crack is a hairline that starts at an edge or a corner and thins to nothing, not a squiggle on a plain wall. A smear or a dried run has soft ends and no outline.
- The age must still be plain to see from the judging distance. Too clean is as wrong as too busy.
- Keep marks in scale with the object. Colours are faded and slightly dirty, never sweet or toy-like, but the main colour stays readable at a glance.

${sheet.low ? `Triangles: read library/docs/low-from-the-start.md first. It is your guide on what deserves a triangle, what is paint, and the mistakes to look for. Then, before you write any code, list the parts, each with its triangles and its reason.
- The count above is a guide, neither a budget to fill nor a limit to force. If your list comes out well over it, look at the biggest part first, then the small fittings.
- Grooves, ribs, seams, screws, stitches, label edges and small steps go in the texture, each with a soft light and dark edge painted in. A normal map no larger than the texture is allowed too.` : `Triangles: spend as few as the shape allows. The target is a ceiling, not a goal.
- A corner earns its place only if it makes the outline, holds a fold you can see at the judging distance, or keeps something from looking wrong. Grooves, ribs, seams, screws, label edges and small steps go in the texture, each with a soft light and dark edge painted in. A normal map no larger than the texture is allowed too.`}
- But never save on the outline: open rims, curled tips, ends, necks and soft bulges need their corners. A round body takes 12 to 16 sides, with rings only where the profile turns; a thin tube 3 to 5 sides.
- No buried or doubled faces. Flat faces take no centre points. Thin sheets are one surface drawn from both sides.
- Smooth shading across round shapes, hard edges at real folds. No gaps, floating parts, inside-out faces, z-fighting or stretched textures. The face it rests on is still there, since things get knocked over.

Settled questions:
- Build to the size above; within about a tenth is right. The size shoot.mjs prints is the box around the model.
- The object alone: no spill, crumbs, puddle or pad on the ground.
- Print is invented: no real brand names or logos. Lay print out at its true proportions, and read it the right way round.
- It rests the way it would really balance, touching the ground at its lowest points, at y = 0. Nothing hovers.
- A round cap or knob: 10 to 12 sides, and no hidden underside.
- It must survive export as a GLB file: no shader edits.
- A part that moves or comes off (a lid, a cap, a handle) is its own mesh with a plain name such as "lid".
${(sheet.notes || []).map((n) => `- ${n}`).join("\n")}

How to work. These are mechanics only:
- Write your module to experiments/scout/${slug(o.name)}/model.js, from the repo root. Import three.js as \`import * as THREE from "three"\`. Addons are at "three/addons/...", for example "three/addons/utils/BufferGeometryUtils.js". The stage's copy has only utils/ (BufferGeometryUtils, SkeletonUtils), loaders and exporters: no geometries/, so make rounded or convex shapes yourself.
- To look at it, run from the repo root: node experiments/scout/tools/shoot.mjs "${o.name}"
  It prints triangles, materials, textures and size. It saves pictures as experiments/scout/models/${slug(o.name)}-hero.png, -back.png, -top.png and -near.png. The near picture is taken from the distance the model will be judged at. Read the pictures to see your model. Compare every rim, end and curve with the real thing, and look at the paint at full size.
${sheet.low ? "- Work in few steps, since everything in your session is read again at every step. Write the whole module in one go, look, list everything that is wrong, and fix it all in one edit. At most 6 looks (runs of shoot.mjs) in all. Print little.\n" : ""}- When you're done, put your few lines, then the scout sheet, in experiments/scout/${slug(o.name)}/notes.md, and give the same as your final answer, in under 200 words.
- Other builders work beside you. Put any throwaway script or picture in a scratch folder with this object's name, and run only your own.
- Read and write nothing else. Not library/${sheet.low ? " (the one guide apart)" : ""}, not field-guide/, not any other folder in experiments/ (the tools' code included: don't open shoot.mjs), and no other project on this computer. Don't search the web. Don't commit.

The scout sheet, under your few lines, six short labelled lines:
- Silhouette: what makes it read as ${an(o.name)} ${o.name} from across the room.
- Must show: the two or three details that must show, even from a distance.
- Damage and variants: the damage and the kinds you gave it or would give it.
- Hard parts: what was hard to get right at this budget.
- Triangles: how many, and where they went.
- Change: what you would change with more time.
`;
const sourcesFile = join(home, "tools", "sources.json");
let sources = readFileSync(sourcesFile, "utf8").trimEnd();
const listed = JSON.parse(sources);
for (const o of sheet.objects) {
  const path = join(home, "briefs", `${slug(o.name)}.md`);
  console.log(`${existsSync(path) ? "rewrote" : "wrote"} briefs/${slug(o.name)}.md`);
  writeFileSync(path, brief(o));
  if (!listed[o.name]) sources = sources.replace(/\n\}$/, `,\n  ${JSON.stringify(o.name) + ":"}${" ".repeat(Math.max(1, 23 - o.name.length))}{ "class": "${o.class}" }\n}`);
}
JSON.parse(sources);
writeFileSync(sourcesFile, sources + "\n");
