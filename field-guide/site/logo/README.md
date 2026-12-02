# Logo

The Pixel Trash mark: a low-poly, tied trash bag ("chunky" version, fewest triangles). The owner chose it on 2026-12-01 to replace the placeholder P in `site/app/rail.js` (the `MARK` constant).

| File | What it is | Use it for |
|---|---|---|
| `pixel-trash-bag-yellow.svg` | The full bag, shaded yellow, fixed colors | Favicon, app icon, sharing images, anywhere color is wanted |
| `pixel-trash-bag-lines.svg` | The same bag as outlines only. Stroke is `currentColor`, no fill | The section bar logo, where it should follow the light or dark theme |
| `pixel-trash-bag-yellow-512.png`, `-180.png`, `-32.png` | The yellow bag as PNGs, transparent background | Social preview, Apple touch icon, PNG favicon |
| `make-logo.mjs` | The script that draws both SVGs from a small 3D mesh | Remaking or adjusting the logo: `node make-logo.mjs <folder>` |

## Notes for adding it to the site

- Both SVGs use a 64 by 64 view box. The bag fills it edge to edge, so give it a little room.
- The lines version only takes the theme color if its markup is placed inline (as `MARK` is now), not through an `<img>` tag.
- At 16 px the lines version gets busy. For the browser tab, use the yellow SVG or the 32 px PNG.
- In use since 2026-12-01: the section bar shows the yellow bag and turns to the lines version on hover (`MARK` in `site/app/rail.js` holds copies of both, so copy them again if the logo changes). Every page uses the yellow SVG as its tab icon and the 180 px PNG as its Apple touch icon.
