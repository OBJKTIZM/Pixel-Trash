# Probe: Paint can

- **Spec:** `library/docs/specs/paint-can.md`, status "draft 0.2, 2026-12-04"
- **Spec commit:** `55b9e32`, repo at `164d0af`. The spec, shared lists, map and template had no unsaved changes. The shared probe tools did.
- **Built:** 2 variants × sealed and opened (4 models), plus "crushed from the side" on both. Probed 2026-12-04.
- **Not read:** the reference file, and the spun profile recipe page. The probe rules allow neither, so some gaps below may already be answered on the recipe page (see suggestion 12).
- **Evidence:** `results.json` (the standard run), `extra.json` (picks, switches and other readings), `shots/`. To redo: `node field-guide/probes/tools/run.mjs paint-can`, then `node field-guide/probes/paint-can/extra.mjs`.

## Result

| Check | Result | Measured |
|---|---|---|
| Triangles (small, raised by the spec to 100 to 400) | pass | Gallon 316 sealed, 340 opened. Quart 216 and 240. With a loose lid beside it, the opened gallon is 388. The standard run marks the gallon as failing because it ignores the spec's exception. |
| Damaged triangles (up to twice the top) | pass | Gallon 532, quart 432, under 600 (twice the class's top) and 800 (twice the spec's). The standard run says fail because of a tool bug. |
| Texture (small: 512, one set) | pass | 512, one texture set |
| Sizes within 1 mm | pass | Every size the spec gives, measured at the polygon's corners as the shared lists now say |
| "Diameter is the widest point" | fail on the gallon | The seams measure 168 mm. Across the ears and wire the gallon is 178.8 mm. |
| Pivot at base center, front +Z | can't tell | The quart passes. The gallon's can is centered, but the bail hanging in front moves the middle of the whole outline 7.9 mm forward. |
| One material | pass | 1 on every model |
| Readable at 0.6 m, must-haves | pass, only with the bail in front | Gallon 442 px tall, quart 273 px. Shape, seams, lid, bail and ears read. With the bail at the back, only one ear shows. |
| Readable at 0.6 m, what's left inside | fail at the hero angle | Neither "dried skin" nor "dried halfway up" can be seen. The opened can looks empty. |
| At 10 m | pass | 26 px: yellow body, pale top, outline |
| Damage keeps the texture layout | pass | Compared with the opened can, no texture spot differs. The standard run compares with the sealed can and says fail. |
| Variants from sizes alone | pass | No variant is known by name. The grip needed a rule from the prose (failure 6). |
| Range corners | fail | 384 of 1,024 corners can't be built: the lid doesn't fit (256), or the grip is longer than the can is wide (256). Some have both. |

Shots: `sheet.png` (both variants, sealed and opened), `sheet-damaged.png`, `near.png` (0.6 m), `far-10m.png`, `hero-*` and `top-*` (from tilt 60), `texture.png`. From the second script: `extra-bail-at-back`, `extra-side`, `extra-from-above`, `extra-lid-beside-paint-halfway`, `extra-paint-halfway-hero`, `extra-paint-skin-hero`, `extra-paint-skin`, `extra-near-quart-plain`, `extra-near-gallon-plain-back`.

## What the numbers mean

**The lid doesn't always fit.** The lid's width is a share of the diameter (0.935). The space inside the top seam is the diameter less two seam widths, which are fixed millimetres. On a small can the seams take more than the lid leaves. With a 3 mm seam, any can under about 92 mm breaks. The flat band between lid and seam is 3.5 mm on the gallon but 1.5 mm on the quart, thinner than the 2 mm the shared lists say belongs in the texture.

**The bail can't lie flat as a plain half hoop.** A stiff half circle of wire, hung from two ears and as wide as the can, hits the can only about 20° below level. To lie down against the body, as the spec says, the wire has to be bent to follow the can. The probe bent it into five straight pieces (guess 9). The spec gives the wire's thickness and nothing about its shape.

**What's inside hides below the rim.** Looking down at 30°, you see about 81 mm down into the gallon's 141 mm opening. Paint "halfway up" is about 93 mm down, and a skin on the bottom about 185 mm. Halfway starts to show at about 35° and the bottom at about 53°.

**The raised triangle budget is right, with little room.** The sealed gallon (316) is over the small class's 300, so the exception is needed. The spec's reason overstates the bail: bail, grip and ears add 100 triangles to a 216-triangle can, about half, not "about as much as the can". The worst case built, an opened gallon with grip and loose lid, is 388 of 400. Modelling the lid's groove (460), or putting a ledge under the band with the inside wall at the body's width (436), would break it. Both together: 508.

| Gallon | Triangles |
|---|---|
| Walls, seams, band and bottom, sealed | 204 |
| Lid | 12 |
| Two ears | 32 |
| Bail wire | 48 |
| Grip | 20 |
| **Sealed** | **316** |
| Opened, lid gone (inside wall and floor added) | 340 |
| Opened, lid beside | 388 |

## Guesses

Each guess is the smallest one that let the build go on. The code marks each one (`// guess 3`).

| # | What the spec didn't say | The guess |
|---|---|---|
| 1 | How far "just inside" ring 3 is from ring 2 | Level with it: a flat step as wide as the seam stands out |
| 2 | Where the flat bottom sits | One flat disc on the ground, out to the seam |
| 3 | How wide the top seam's top is, and what is inside it | As wide as the seam stands out (2 mm), with an upright face down to the band |
| 4 | How high the flat band sits | Level with the lid's top, so the lid's edge is only a printed line |
| 5 | Where the band ends | At the opening's diameter. Sealed, the part under the lid is left out. |
| 6 | The lid's groove: width, depth, and mesh or print | Printed as a dark ring at the opening's width |
| 7 | The ears' shape and height, and what "depth" is measured from | A six-sided plate, 22 mm front to back and 19 mm tall, standing 6 mm out from the body wall |
| 8 | How far under the top seam the ears sit | Their tops touch it |
| 9 | The bail's shape and how far it hangs | Five straight pieces following the can. It hangs half the can's width below the ears. The middle is straight and rests on the body, on the grip. No wire is built inside the grip. |
| 10 | Whether the bail lies to the front or the back | The front |
| 11 | Sides on the wire and grip | 6, as thin tubes |
| 12 | Whether an opened can's lid lies beside it or is gone, and its thickness | Gone. Where built beside it: flat on the ground to the right, 3 mm thick. |
| 13 | How the inside of an opened can is shaped | The wall drops straight from the opening's edge to a floor at seam height |
| 14 | Heights for the paint left | A skin colors the floor. "Halfway up" is a floor at half the can's height, with a paint ring on the wall. |
| 15 | What the label covers, and how plated and painted differ on a clean can | Both color the whole wall between the seams. The probe draws them the same. |
| 16 | Which pick is the default | The first word listed: plated, no paint left |
| 17 | Whether switches start on | Grip and drips both on |
| 18 | Colors, label art and drips | Placeholders: yellow label, blue-green paint, brown grip, 25 mm brand letters, six drips |
| 19 | How far "crushed from the side" goes | The middle squeezed to 60% side to side, bulging 15% front to back, seams unbent, lid gone. The bail keeps its shape and moves with the wall. |
| 20 | How paper, paint and bare steel differ in shine | One setting for all |

## What failed

1. **The size ranges allow cans that can't be built.** The lid overlaps the top seam on narrow cans, and a 100 mm grip sticks out past a 65 mm can.
2. **The paint left can't be seen at the hero angle.** `extra-paint-halfway-hero.png` and `extra-paint-skin-hero.png` are two different picks that look the same, both empty. At tilt 45 halfway shows (`extra-lid-beside-paint-halfway.png`).
3. **The bail and ears are mostly guesses.** No ear height, no bail shape, no resting side. Yet it is a must-have, and one of the two allowed sides hides it at the hero angle. In front, it crosses the label.
4. **"Diameter is the widest point" isn't true of the gallon.** Ears 6 mm deep on a wall set 2 mm inside the seam stick out 4 mm each side, and the wire a little more. If depth is meant from the seam's face, they stick out even further.
5. **The finish pick changes nothing on a clean can.** The two differ in how they age, and in paper against print. The spec doesn't give a clean model anything that looks different, and looks aren't written yet.
6. **The quart keeps the grip switch.** Its `without` drops the bail and ears only. "The grip comes only with the bail" is in the prose, so a builder reading the block alone would hang a grip on nothing.
7. **The narrow flat band barely reads.** It shows because the probe prints a darker groove beside it (`extra-from-above.png`). On the quart it is 1.5 mm.
8. **Crushed reads as pinched.** The waisted shape in `hero-gallon-crushed-from-the-side.png` is the probe's guess; creases would need a rule. A dent must bend the inside wall too: the first run missed that and the inside poked through.

Weak in the probe itself: the lid gets only about 0.6 texture pixels per mm, so its printed rings look soft up close.

Not tested: aging and looks, normal maps, the other three damages, plastic grips, and the pint sizes inside the range.

## What worked

- The six rings are spelled out one by one, so the outline needed almost no guessing.
- The quart came out right from one number and its `without` list.
- The seam rule gives the body's diameter without a guess.
- Diameters, the camera, and openings and damage layout are now settled by the shared rules.

## What the spec could add

Each says where it belongs, using the map's "How we keep it clean" table. These are suggestions for the owner; the probe changed nothing in the library.

| # | Suggestion | Goes to |
|---|---|---|
| 1 | Make the sizes that must fit together move together: seam width as a share of the diameter (about 0.012 gives 2 mm on the gallon), and grip length as a share too (about 0.45 gives 76 mm) | The spec |
| 2 | Describe the bail: bent to follow the can, how far it hangs, and which side it rests on by default. In front reads; behind doesn't. | The spec |
| 3 | Give the ears a height and a shape, say depth is measured from the body wall, and say "diameter" leaves ears and bail out | The spec |
| 4 | Add `grip` to the quart's `without` | The spec |
| 5 | Store a hero angle with a tilt of 55 to 60 so the paint left shows, or say it is a close-up detail only | The spec |
| 6 | Say whether an opened can's lid is gone or beside it, perhaps as a pick, and how thick it is | The spec |
| 7 | Give the band a width that stays at least 2 mm, say whether the groove is printed, and say how the inside wall runs under the band | The spec, or the spun profile recipe page |
| 8 | Say what a clean plated can and a clean painted one show differently, or leave the whole difference to looks | The spec, or shared lists, Finishes |
| 9 | Replace "about as much as the can" with the measured count: bail, grip and ears add about 100. 400 holds, with the lid's groove in the texture. | The spec |
| 10 | The pivot is centered on the object's body. Handles that hang and loose parts don't move it. | Map part 3 |
| 11 | Say how switches start, and which pick is the default | The template |
| 12 | Decide whether a probe reads the spec's recipe page. The map says a spec and its recipe together make the generator, and the shared lists say the recipe words are explained there, but the probe rules leave the page out. | Probes README |

## Probe tool fixes

For the build manager. The probe changed nothing in `tools/`.

1. **Damaged budget.** `read-spec.mjs` looks for the words "twice the triangles". The shared lists now say "up to twice the top", so `damageFactor` comes out 1 and damaged models are held to the whole model's budget. Other probes read on this version are likely affected.
2. **Spec exceptions.** The page's budget reads the class table only, not the spec's `exceptions: triangles`.
3. **Ranged shares (format 4).** The range test picks a share's range as millimetres, so height came out as 1 or 1.2 mm. `build.js` turns it back (`sizesOf`).
4. **Damage that forces a state.** The layout check compares with the first state. Crushed cans are opened, so it should compare with the opened can.
5. **Picks and switches.** The standard run has no way to set them. `extra.mjs` does it by changing `options` in `build.js`.
6. **Pivot with hanging parts.** The check centers the whole outline, bail included (see suggestion 10).

Suggestions 1 and 2 would fix the most: 1 removes every broken range corner, and 2 settles a must-have that is now mostly guessed.
