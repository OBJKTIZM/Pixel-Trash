# The texture kit

It paints an object's clean surface and its wear into the object's own texture. You say what the object is made of, where its features are, and what happened to it. You never draw a mark, except one of your own if you want it.

## Use it

```js
import { weather } from "/experiments/textures/kit/wear.js";
import { material } from "/experiments/textures/kit/materials.js";

const kit = weather(
  { side: {                                         // one entry for each flat patch of the object
      outline: [[0, 0], [270, 0], [270, 175], [0, 175]],   // corners in mm: x to the right, y DOWN
      material: "painted metal", colour: "#358d84",        // leave colour out for the material's own
      features: {
        slot: { line: [[60, 6], [210, 6]], r: 14 },        // a line: edge, seam, ridge. r is half the thing's own width, 0 if left out
        bolt: { at: [30, 150], r: 3 },                     // a point: hole, rivet, knob
        front: { area: [[40, 40], [90, 40], [90, 120], [40, 120]] },   // a closed shape
      },
      areas: [{ at: [230, 130], r: 14, material: "rubber" }],   // parts of the patch made of something else
  } },
  { age: 1, seed: 7, lived: "outdoors", marks: [                       // the story: one line for each thing that happened
      { cause: "heat", patch: "side", from: "slot", reach: 26 },
      { cause: "ran", patch: "side", from: "bolt", length: 60 },
  ] },
  mmPerDot);                                        // how many mm one dot of the texture covers

const [r, g, b, left, rough, metal] = kit.at("side", x, y);   // the colour at any point, 0 to 255, and its shine, 0 to 1
```

Fill a canvas by asking for every dot, at the middle of the dot. Use the same millimetres for the texture coordinates, and paint 2 dots past the outline so no other colour bleeds in.

- **`mmPerDot`** only sets how thin a line can be. If patches are drawn at different scales, give the largest.
- **`left`** matters only if a hit has a `cut`: the mm of material left before the bite, or `null`. Below 0 is gone: make that dot see-through and use `alphaTest`.
- **`rough` and `metal`** are for a model that has shine maps: rust and dirt are dull. Without maps, `material("wood")` gives one `metal` and `rough` for the whole three.js material.
- **A mistake stops it.** A wrong name, an unknown word or a list where one feature is wanted throws an error that says what it was and what there is.

## The patches

- **Work in real millimetres.** Borders are a few mm wide whatever the size of the object.
- **Curved or folded sides:** unroll them flat. Add `wraps: true`, so the ageing meets itself; other marks don't, so put the join at the back.
- **`down: [x, y]`**, the way that was down while it wore. `[0, 1]`, the bottom of the patch, if left out. Any mark can have its own. On a flat lid nothing is down: use causes that start `from` a feature, such as `outline`.
- **A shape that isn't flat** (a stuffed toy, a ball): give the patch `height: (x, y) => mm`, how high that dot sits above the ground. You have it already: it is the up value of the 3D point you made the dot from. `stood`, splashes and ageing then find "low" and "up" by themselves. For a part, such as a paw, pass an `area` round the dots where it is. `ran` still needs one `down` for the patch: use the way the ground lies from its middle.
- **`grain: [x, y]`**, the way wood grain or brushing runs. The long way if left out.
- **`paint: (c, x, y) => c`** draws the maker's marks: labels, stamps, stripes. Ageing, sun and damp leave them readable; rust, knocks and thick dirt cover them.
- Every patch has two features already: `outline` (its edge) and `all` (its whole face).
- **`areas`** can be points, lines or closed shapes, like features. A black foot along the bottom is a line with an `r`.
- **`coarse`**, 0.6 to 5: how big the raggedness is. Left out it goes by the patch's short side: 0.7 for a 20 mm handle, 1 for 40 mm, 1.3 for 175 mm, 1.9 for a drum. Too high looks like camouflage. Give patches that meet the same number.

## The materials

bare steel, aluminium, brass, painted metal, wood, coloured plastic, white plastic, rubber (and black plastic), card, paper (and white board), cloth, leather, bone (jigged, as on knife handles), glass, ceramic.

Each knows its clean colour, its grain, and how it answers every cause: water leaves rust on steel and green on brass, and soaks into wood, card, paper, cloth and leather; a knock shows bare wood, pale plastic or steel.

**Wood outdoors:** for old grey boards use `{ cause: "outdoors", patch, from: "all", reach: 1 }`, not `aged`. It turns grey line by line along the grain, then evenly all over, and doesn't count toward the budget. Skip the sides the sun never reached. On a long board the grain comes out long and quiet by itself. Fresh chips look too new on grey boards, so give `knocked` two greys.

## Ageing comes by itself

**Say where the object lived:** `lived: "indoors"` or `"outdoors"` in the story. With its size, that settles how much of each patch goes a little duller by full age, in soft patches round its top and edges, bleached in streaks if it was outdoors:

| | A knife | A toaster or carton | An oil drum |
|---|---|---|---|
| `"indoors"` | 5% | 9% | 14% |
| `"outdoors"` (taken if you say nothing) | 8% | 20% | 35% |

`aged: 0.15` in the story says the share outright; 0 is none. To say where, add a mark: `{ cause: "aged", patch, from: "hoop", share: 0.3 }`. Use the band that rubs, the side that faced up, the part that sticks out. With rust and dirt on top, keep a third of the object clean.

(Changed 2026-12-25: `lived` is new. Before, every patch got 30%. If your story sets `aged` itself, nothing changes. Also new: `height`, bone, `as: "thick"`, and `split` to a feature. Wide cracks no longer stop at about 11 mm.)

## The causes

`from` (or `on`, or `at`: they mean the same) names a feature, or is written out: `[x, y]`, or a line `[[x, y], [x, y]]`. All sizes are in mm at full age.

| Cause | Needs | Can also be told |
|---|---|---|
| `aged`: the material gone dull | | `from`, `share` of the patch, 0 to 1 |
| `outdoors`: faded where the sun reached | `reach`, from the top or `from` a feature | `shade`: a feature that kept it covered. `dirt`: splashes this far up from the low side |
| `stood`: in water or wet ground | `deep`, up from the lowest point | `from`: crept in from an edge instead. `ground`: the y of the ground. `spots: 0`: no specks beyond. `as: "tide"`: a soft stain with one smooth line where it stopped (always so on what soaks; `as: "crust"` stops that) |
| `ran`: streaks down from a hole, bolt or rim | `from`, `length` of the longest | `wide`, `runs` (how many), `ring` (stain round the start), `thick` |
| `crevice`: rust or dirt out of a seam or joint | `from`, `reach` | `as: "dirt"`, to stop metal rusting there. Past a cm or two only thin fingers go on |
| `heat`: colours in order, then soot | `from` the hot end, `reach` | It starts at the feature's edge. For a slot hot in one part, name a short line there |
| `dried`: something wet that landed | `at` a point with `size`, or `from` a line with `reach`; `stuff` | `drips`: how far it ran. `specks: 0`. `as: "smear"`: wiped along, thinning to nothing; `way` it was wiped. `as: "thick"`: laid on with a crisp edge, and with the strokes of a tool on all but paint and glue: plaster on a blade, a paint drip |
| `rubbed`: worn or held | `on` | `wide`: mm beyond the feature's own `r`, 2 if left out. `as: "bare"` (broken patches, the default), `"grip"` (dark grease), `"bright"` (sharpened) |
| `split`: a crack | `from`, and `to` (a point or a feature's name) or `length` | `wide`, `both` (runs both ways), `fork: 0`, `lost: true` (the rivet it starts from fell out) |
| `knocked`: chips | `hits: [[x, y, size], ...]`, or `on` with `count` and `size` | `wide`: how far they stray from a line or a point. `cut`: how deep a hit bites into the outline |
| `dragged`: scratches one way | `on` | `count`, `long`, `wide`, `way: [x, y]` |

`stuff` is one of sap, mud, plaster, paint, oil, food, glue, soap.

Any mark can also have:

- **`patch`**: one name or a list. Always give it: left out, the mark goes on every patch, and each must have that feature.
- **`stretch: [0.2, 0.7]`**: only that part of a line, as shares of its length. It thins out toward both ends.
- **`colour`**: your own. For `stood`, `ran`, `crevice` and `dried` give a list: [thin, body, second body, thickest, dried line]. For `split`, [gap, lip]; for `knocked`, [inside, rim].
- **`begins`**: the age it starts, 0 to 1. Each cause has its own: rubbing and scratches from 0, damp from about 0.2, cracks and heat from 0.35.

**One mark of your own:** `{ cause: "own", patch, begins, paint: (c, q, t) => c }`. `q.x` and `q.y` are the point, `t.g` how far it has grown, `t.far("feature")[0]` the mm outside a feature (below 0 is inside), `t.crisp(mm)` turns a distance into a clean border (above 0 is painted, so `t.crisp(-t.far("slot")[0])` fills the slot), `t.noise(x, y, n)` is 0 to 1, and `t.mix`, `t.times` and `t.rgb` work on colours.

## Age, order and budget

- **Age** 0 is clean, 0.5 used, 1 abandoned. It moves how far a mark reaches and how many there are, never how strong it looks.
- **Order** is fixed: weather, water, heat, spills, rubbing, cracks, knocks, scratches, your own. Put a new mark last in your list: the ones after it change their pattern.
- **Budget:** at most 40% covered at full age, over all patches together, ageing not counted. If the story asks for more, every mark shrinks. `kit.asked` says how much it asked for, `kit.shrink` how far it was held back: 1 is not at all. Below 0.8, cut a mark. `budget: 0.5` in the story raises it.

## Telling a good story

- Five to eight marks for something you can hold, fifteen to twenty for a drum. Two or three heavy ones, the rest small. Leave about half the object alone.
- Start from what happened: where was it left, which way up, what touched it, who held it where?
- Put each mark on a real feature. If you are typing a bare `[x, y]`, ask what is there.
- If two marks have the same cause, make one much smaller.

## What it can't do

- Nothing sticks out or sinks in. Dents, peeling and swelling must be shape.
- Marks don't cross from one patch to the next. Rust only stains what doesn't rust. Tell the story on both, starting at the shared edge.
- A feature it isn't told about doesn't exist. It can't see your shape.
- It doesn't know a label from paint, or a hole from a face. Paint holes again on top.
