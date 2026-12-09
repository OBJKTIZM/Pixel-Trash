# Weathering: how it works and how to change it

Read this before you change how worn the pieces look. The short version: **a piece's print and its weathering are two separate things.** The print is drawn into the piece's own texture, and nothing ever paints dirt into it. The weathering is a shader layer that works out rust, dirt and fading on top of that print every frame, from rules. Take the layer off and the clean piece is still there. Change a setting and the wear changes at once.

This is the layer Trailer Park Simulator uses, copied unchanged into `code/weathering/`. To see it, serve this folder over http and open `weathered.html`. It shows four pieces, each clean beside weathered, with sliders for age, wet, sun and buried.

## The parts

| What | Where | Holds |
| --- | --- | --- |
| The piece | `code/props/…/<piece>.js` | Shape, plus its clean print: a canvas texture as each material's `map`. Physical damage (bends, tears, bites, crushing) is here too. |
| What each material is made of | `material.userData.weather` in the piece file | A name such as `'paintedSteel'`, `'card'` or `'food'`. This decides what can happen to it. |
| The layer | `code/weathering/weather-layer.js` | The shader code, the `KINDS` table of how each material ages, and `weatherLayer()`, which puts the layer on a piece. |
| Where marks go | `code/weathering/weather-masks.js` | Worked out from the shape the first time: how far each point is from a sharp edge (folds sharper than about 32°), how hidden it is (cracks, insides), and an optional hint set by hand. Done once per geometry and shared by its copies. |
| What marks look like | `code/weathering/weather-textures.js` | Five small tiling textures made in code (rust, grime, mud, dust, mould), placed by position, so a piece's own UVs don't matter. |
| Noise | `code/weathering/weathering-noise.js` | The random patterns those textures are drawn from. |

`code/weather-layer.js` (one level up) is a different file: a stand-in that does nothing. The trash can and mailbox import it, so in `viewer.html` they stay clean. To weather them, point their import at `./weathering/weather-layer.js` instead.

## Putting it on a piece

```js
import { weatherLayer, KINDS } from './code/weathering/weather-layer.js';

const { obj, lie } = makeAerosolCan();
// 1. Pose it first: turn it as it lies and put it on the ground, in the scene.
if (lie === 'side') obj.rotation.z = Math.PI / 2;
scene.add(obj);
obj.updateMatrixWorld(true);

// 2. Put the layer on. Any material whose kind isn't in KINDS counts as plastic.
const layer = weatherLayer(obj, { kindOf: (m) => (m.userData.weather in KINDS ? m.userData.weather : 'plastic') });

// 3. Tell it which way is up and where the ground is (world y = 0), at once.
layer.rest(0, true);

// 4. How worn, and where it has been.
layer.age.value = 0.5;            // 0 clean … 1 as bad as it gets
layer.place.set(0.3, 0.6, 0);     // wet, sun, buried: each 0 … 1
```

`weatherLayer` replaces the piece's materials with weathered copies. The originals are left alone, so the same piece can be shown clean elsewhere. When you're done with it, call `layer.dispose()`.

If the piece moves to a new resting place, call `layer.rest(groundY)` again, then `layer.update(dt)` each frame: "up" turns over to its new pose gradually. Marks move with the piece, because they're worked out in its own space.

## What you can change, from broadest to narrowest

### 1. One copy: the handles `weatherLayer` returns

| Handle | Does |
| --- | --- |
| `layer.age.value` | How far it has gone, 0 to 1. Every effect is a threshold that drops as the age rises, so wear spreads out from where it starts and never goes back. |
| `layer.place` (x, y, z) | Wet: more mould, water stains and runs. Sun: more fading, chalking and yellowing. Buried: mud caked up to a line. |
| `seed` (option) | A different random pattern of the same wear. Try a few if you don't like where a patch fell. |
| `layer.relief.value` | How much the marks seem raised or sunken (rust blisters, chipped paint, caked mud). 1 is normal, 0 is flat. |
| `span` (option) | How big the marks think the piece is. Normally its full size; set it smaller for something long and thin. |
| `warp` (option) | Shape giving way with age: `[denting metres, curling metres, slumping fraction]`. The game used `[0, 0.012, 0]` for paper, `[0.024, 0, 0]` for card and `[0, 0, 0.13]` for thin plastic. The default is none. |
| `soak`, `bulge` (options) | Soaked board splaying out below a wet line (the game used `bulge: 0.07` for card). |

How worn the game makes a piece when it first lands (it then gets worse the longer it sits):

| Sort of piece | Starting age |
| --- | --- |
| Plastic, cardboard | 0.15 – 0.40 |
| Paper | 0.20 – 0.45 |
| Rotting food | 0.30 – 0.60 |
| Big junk | 0.50 – 0.65 |
| Trash can, mailbox | 0.60, 0.62 |

### 2. Every material of one sort: the `KINDS` table

In `weather-layer.js` there is one line for each sort of material, and every piece made of that sort follows it. For example:

```js
paintedSteel: kind({ under: [108, 98, 90], chip: 0.95, metal: 0.6, rough: 0.55, rust: 0.95, fade: 0.55, chalk: 0.6 }),
```

| Setting | Means |
| --- | --- |
| `under` | Colour (0–255 RGB) that shows where the surface chips through, such as primer under paint or brown under a melon's skin. |
| `chip` | How readily the surface wears through. 0 never. |
| `metal`, `rough`, `dull` | What the bared spot is like (metal, roughness), and how much bare metal loses its shine. |
| `wide` | How far wear spreads from edges. |
| `rust`, `stain`, `mould`, `grime` | How strongly each grows. |
| `fade`, `chalk`, `yellow` | Sun damage: print paling, a white chalky film, yellowing. |
| `dust`, `mud`, `runs` | Sand on top faces, mud splashed up from the ground, streaks running down. |

Unset values take the defaults in `kind()` just above the table (for example `grime: 1`, `fade: 0.5`, `rust: 0`). The sorts are `paintedSteel`, `steel`, `tinplate`, `aluminium`, `foil`, `plastic`, `bag`, `pulp`, `enamel`, `ceramic`, `glass`, `concrete`, `fabric`, `rubber`, `wood`, `food`, `paper` and `card`. You can add your own: add a line here, then tag materials with its name.

### 3. One piece: what its materials are made of

In the piece's file, change `material.userData.weather`. Alternatively, leave the file alone and pass `kindOf` to `weatherLayer`. For example, `kindOf: (m) => 'wood'` makes the whole piece age like wood. `kindOf` returning `null` leaves that material clean: the mailbox does this so its inside stays dry.

### 4. What the marks look like

- **Colours and patterns** are in `LAYERS` in `weather-textures.js`: a short list of colour stops for each of rust, grime, mud, dust and mould. Change the stops to make the rust redder or the mould greener.
- **Where and how much** is in the fragment shader code in `weather-layer.js`. Each effect has a line that adds up why it should appear at a point. Chipping, for instance, weighs how near the point is to an edge, how much the surface bends, noise and the hand hint. Changing these weights changes every piece at once. Change them with care, and check several kinds of piece.

### 5. One spot on one piece: `wxHint`

Give a geometry a per-vertex attribute `wxHint` (0 to 1) before the layer goes on, and those vertices chip and rust sooner. It is weighted 0.35 in both. This is how to say "more rust round this bolt hole" or "this corner has been knocked about." No piece in the export uses it yet.

```js
const hint = new Float32Array(geometry.attributes.position.count); // 0 everywhere
// … set hint[i] = 1 for the vertices you want worn first …
geometry.setAttribute('wxHint', new THREE.BufferAttribute(hint, 1));
```

## What it can't do

- **Paint one exact scratch or stain where you choose.** The wear comes from rules, not from a painted image. You can try seeds, steer it with `wxHint`, or change the rules. For a mark drawn by hand, render the weathered piece to a texture and paint on that. You'd lose the ability to adjust it afterwards.
- **Physical damage.** Dents, bends, tears, bites and crushing are part of each piece's shape code, separate from this. Change those in the piece's file. The layer's `warp` only adds slow sagging with age.
- **Run outside three.js.** It works by adding to three.js's `MeshStandardMaterial` shader (`onBeforeCompile`). A piece with shader code of its own, like the trash can's rim crust, keeps it: that code runs first, and the weathering goes on top. In another engine (Unity, Godot, Blender) it would need rewriting there, or baking to textures.

## Cost

- Each weathered copy gets its own material copies, so it can have its own age. It still takes the same number of draws.
- Finding where marks go (`weather-masks.js`) runs once per geometry, the first time the layer goes on. It is a voxel grid plus ray tests, so a big piece can take a moment. Copies after that reuse it.
- All pieces share the five pattern textures.
