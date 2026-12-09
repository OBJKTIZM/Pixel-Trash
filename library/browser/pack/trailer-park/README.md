# Trailer Park Simulator: 3D assets as code

88 props from Trailer Park Simulator, exported as the JavaScript that builds them. There are no model or image files here. Each piece makes its own shape with three.js and paints its own print (labels, brands, pictures) onto a `<canvas>` when it loads. The whole folder is about 1.2 MB of source.

`manifest.json` lists every piece: name, file, size in metres, how it rests, triangles, draw calls, texture sizes, what it is made of, and the file it came from in the game. Sizes, triangles and textures were measured from one copy, built in the browser.

| Folder | What | Count |
| --- | --- | --- |
| `code/props/trash/` | Small rubbish, one file each in the game, copied unchanged | 42 |
| `code/props/trash-classic/` | Older small rubbish, split out of the game's shared files `trash.js` and `trashExtra.js` | 24 |
| `code/props/mail/` | Envelope, postcard, magazine, padded mailer, rolled newspaper, split out of `mail.js`; shared helpers in `kit.js` | 5 |
| `code/props/debris/` | Bottle cap, cigarette end, paper scrap: tiny bits that cover the ground | 3 |
| `code/props/junk/` | Big dumped items: bathtub, bicycle, cooker, sofa, toilet… Shared helpers in `kit.js` | 12 |
| `code/weathering/` | The game's weathering layer, unchanged (see [WEATHERING.md](WEATHERING.md)) | |
| `code/props/yard/` | Trash can and mailbox, wrapped to match the pieces (the originals are `code/trashcan.js` and `code/mailbox.js`, unchanged) | 2 |

## Using a piece

Needs `three` 0.187 (other recent versions will likely work) with its addons available as `three/addons/…`.

```js
import makeMelonRind, { meta } from './code/props/trash-classic/melon-rind.js';

const { obj, groundY, lie } = makeMelonRind(); // obj is a THREE.Object3D
scene.add(obj);
```

- **Every call can give a different copy**: a colour from a short list, how crushed or bent it is, whether a lid is on. Call it again for another.
- **`meta`** holds the piece's name, size `[x, y, z]` in metres as it rests, `lie` and notes.
- **`lie`** says how it rests. `flat`: as built. `side`: built standing up, so turn it a quarter about z to lay it down (cans, bottles). `any`: any way up (balls, crumpled things).
- **`groundY`** is how high the origin sits when it rests. The origin is at the middle of the piece, `y` is up, and units are metres at real size.
- **Every material** is a `MeshStandardMaterial` tagged with what it is made of in `material.userData.weather` (`'aluminium'`, `'card'`, `'food'`…). Debris pieces name it in `meta.made` instead.
- **`code/index.js`** lists every piece with a `load()` that imports it, so a gallery can load them all.

To view them, serve this folder over http (for example `python3 -m http.server`) and open `viewer.html` (all pieces, clean) or `weathered.html` (four pieces with the weathering layer). It loads three from a CDN. Pick a piece on the left, drag to turn it, and press "Another copy" for a new copy. In the browser console, `await checkAll()` builds every piece and returns its measurements.

## How textures and details are kept

- **Print** is canvas drawing code inside each file, at most 512 px a side (the big junk goes to 1024). It is redrawn on load, so it is exact, and it weighs nothing on disk. It uses the browser's own fonts (sans-serif, serif, Arial, Impact, Georgia), so lettering may differ slightly from one machine to another.
- **Shape detail** (creases, holes, bends, rims) is geometry built in code, so all of it is kept.
- **The textures in `code/textures.js`** (wood grain, painted metal and so on) are used by the older pieces and the big junk. They are copied unchanged.

## Weathering

In the game, dirt, rust, dust, stains and fading are added to every piece by a shared shader layer. It works from each piece's age, where it lies and its `userData.weather` kind. It is kept apart from the pieces: their own textures are clean print, as when new. Their shape is what shows they are rubbish, not their paint.

The layer is included in `code/weathering/`, copied unchanged from the game, but the pieces don't put it on themselves. `weathered.html` shows it on four pieces, each clean beside weathered, with sliders. **[WEATHERING.md](WEATHERING.md) explains how to put it on a piece and how to change how it looks.**

Three small stand-ins keep the pieces running without the game:

- `code/weather-layer.js` takes the same call as the real layer and changes nothing. The trash can and mailbox use it, so in `viewer.html` they stay clean.
- `code/weather-mode.js` keeps the older pieces on their clean print.
- `code/aging.js` keeps only the one constant the pieces hand back.

The trash can keeps its own crust under the rim, set with `can.setGrime(0..1)`.

## Shared files

`code/util.js`, `code/textures.js`, `code/asset-stats.js` (the measuring the viewer uses), `code/props/common.js` and `code/props/wear.js` are copied unchanged from the game. The pieces import them by relative path, so keep the folder layout as it is, or change the imports together.
