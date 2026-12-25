# What the tiers experiment has found

Kept by the manager session. The builders' own words are in each folder's `notes.md`. Nothing here is a rule of the library: it is what this experiment has seen, and what it proposes to the owner.

## Round one (2026-12-25)

Eight objects, each built at three steps from one description. Triangles:

| Object | Lowest | One up | Two up | Models before |
|---|---|---|---|---|
| Paper cup | 76 | 140 | 284 | 76 to 284 |
| Milk carton | 18 | 26 | 26 | 20 |
| Stovetop kettle | 109 | 179 | 315 | 415 |
| Remote control | 28 | 128 | 514 | none |
| Teddy bear | 146 | 254 | 415 | 1,270 and 481 |
| Bicycle | 186 | 274 | 581 | 2,502 and 826 |
| Toaster | 62 | 136 | 301 | 282 and 268 |
| Boombox | 46 | 167 | 402 | 1,258 |

Every lowest and one up step was named correctly by a viewer who hadn't been told what it was. The owner's verdict: "a great success. They all look very good and simple."

### What held

- **Tiers work as a way to choose.** Every builder could rank 5 to 9 features and build from the ranking.
- **Paint carries most of the surface.** Buttons, slots, grilles, seams and print all read as paint at the lowest step.
- **One up is where the next outline shapes arrive:** the remote's button groups, the kettle's lid, the toaster's slots. Not every object has one: the milk carton had nothing worth adding.
- **Colour in two passes works.** Clean colour first, wear after, and the models came out with stronger colour than the recent grey ones.

### The strict minimum is lower than what looks right

Four builders found a model with fewer triangles that was still named, and each kept a slightly bigger one because the smaller looked wrong up close.

| Object | Still named at | It looked like | Kept as lowest |
|---|---|---|---|
| Remote control | 12 | a brick with buttons painted on | 28 |
| Boombox | 30 | a painted box | 46 |
| Toaster | 46 | a shed roof where the shoulder should roll | 62 |
| Stovetop kettle | 101 | a pointed dome that read as a tent | 109 |

The remote was still named with its paint shrunk to a texture 32 pixels across, and at 16 pixels with blocks of colour for its buttons.

### Where the rules fell short

- **"Outline or surface" needs more answers.** A slot or a speaker cone is a hole. A raised button is relief: under about 10 mm (4 pixels at the judging distance) nobody sees it as shape. A spoke or a grille can be a flat cut-out. And "sticks out" depends on the view: a bear's ears merge from the side.
- **Identity can lie flat on a face.** The remote's buttons, the boombox's speakers and the toaster's slots are tier 1, and no black shadow can show them. The shadow check can't be passed by these objects as it is written.
- **Moving corners costs nothing.** A taper, a lean or a clipped corner uses the corners already there. It belongs in the lowest step.
- **A soft object's roundness is character, not detail.** The bear's head goes square at 132 triangles and reads as a gem at 106, about seven corners round an outline. Roundness shouldn't wait for two up.
- **Two up is poor value.** The toaster's 301 passes both old models. The carton had nothing to add.
- **The naming check is too easy.** The file name gave the object away until builders renamed it, printed words give it away, and a viewer who sees paint names nearly anything. The bare black shadow is the harder test.
- **Tiers depend on the object's name.** A "to-go coffee cup" needs its lid; a "paper cup" doesn't.
- **Paint has tiers too.** Below about 64 pixels a painted feature should be redrawn simpler, not shrunk.
- **Paint that later becomes shape gets lit twice,** once by its painted shading and once by the real light.
- **No rule yet for:** contents (the toast), extras (a bike's basket), parts that only hold others (axles), damage carried over from the old model, lost parts, proportions.

## Proposed, and tried in round two

These are proposals. The owner hasn't agreed them.

1. **Lowest means the fewest triangles that still looks right** at the judging distance, not the strict minimum.
2. **A far step below lowest** holds the strict minimum. It is judged at ten times the judging distance, where clipped corners and rolled shoulders can't be seen.
3. **Damage is apart from wear, and sorted by what it costs:** paint, bent, missing, cut, open. Damage that changes the outline is shape. Damage on the surface may be paint.
4. **The naming check uses pictures with names that give nothing away,** and the black shadow alone is shown to a second viewer. The second answer is recorded, not passed or failed.

## Round two (2026-12-25)

The same eight objects and the same sessions. Each added a far step. The toaster, the kettle and the milk carton also got damage. Round one's three steps were left as the owner saw them, and every full run finished without errors. The builders' words are in each folder's `notes-2.md`.

### The far step

| Object | Far | Lowest | How the far step is built |
|---|---|---|---|
| Paper cup | 20 | 76 | four sides and a lid |
| Milk carton | 16 | 18 | the carton without its fin |
| Stovetop kettle | 30 | 109 | body 15, spout 3, handle 12 |
| Remote control | 12 | 28 | one tapered box |
| Teddy bear | 25 | 146 | no arms, flat cut-out ears, a three-triangle muzzle |
| Bicycle | 7 | 186 | two flat side pictures, the front one turned with the steering, plus bars and saddle |
| Toaster | 16 | 62 | a box and a lever |
| Boombox | 14 | 46 | a box, and one flat card for the handle and aerial |
| All eight | 140 | 671 | |

Every far step was named at ten times its judging distance by a viewer who hadn't been told what it was.

One heap of 400 things, built twice (`tools/pile.mjs`):

| Heap of 400 | Triangles | Separate meshes |
|---|---|---|
| Far steps | 7,476 | 1,172 |
| Lowest steps | 26,928 | 1,424 |

- **"Still named" sets no floor when paint names the object.** A flat picture of the boombox (4 triangles), a flat card of the remote (2) and one side picture of the bicycle (2) were all named from the usual angle. Every builder stopped higher, each by a rule of their own: it must hold its shape from all round; nobody remarks on the shape; every viewer names it.
- **The angle breaks a far model, not the count.** The remote's card became a skateboard from a low angle. The bicycle's single picture became a pole from the front. The check needs a view from the front, the end, behind and low down.
- **The shape chosen matters more than the count.** A bear of 17 triangles was named and one of 20 with a pointed head was a fox. The kettle flipped between kettle and lawn mower at 20.
- **The outline goes before the name.** As black shadows the far cup and carton were trash bins, the remote a plank, the bear a guess. Only the kettle, the bicycle and the boombox were named from the far shadow alone. The lowest steps did better: the cup, the carton, the bear and the bicycle were named from their shadows, the toaster was a fair guess, and the remote was a power strip.
- **Triangles stop mattering this low; meshes don't.** The heap lost 72% of its triangles and 18% of its meshes. The bicycle's far step is one mesh where its lowest is ten. A far step should be one mesh with one material.
- **Thin parts must be drawn wider than life.** The boombox's aerial at its true 5 to 11 mm breaks into dashes at 20 m. At 20 mm it holds.
- **A far step mustn't have what the lowest lacks.** The boombox's far step has an aerial and its lowest doesn't, so it would appear as the player walks away.
- **The saving is uneven.** The bicycle goes from 186 to 7. The carton goes from 18 to 16 and loses the fin that names its outline: not worth a step.
- **A far model lies on any side in a pile,** so it needs its bottom, and can't be a card that vanishes edge-on.
- **From the manager, looking at the heaps:** from where the heap picture is taken, about 7 m, the far bears and kettles are plainly spiky. Ten times the judging distance is 20 m for them, and the heap is seen closer than that.

### Damage

Each kind built alone on the lowest step. Triangles added:

| Kind | Toaster (62) | Stovetop kettle (109) | Milk carton (18) |
|---|---|---|---|
| Paint | 0: fire out of a slot | 0: a knock that cracked the enamel | 0: scorched up one corner |
| Bent | 0: one end crushed | 0: shoulder caved in, handle tilted | 0: top crushed and shoved back |
| Missing | -10: lever snapped off | +12: no lid | left out: one folded sheet |
| Cut | +4: a top corner torn away | +2: the grip snapped through | +11: a top corner torn off |
| Open | +14: front peeled back | +14: split by ice | +10: a side wall peeled back |

- **Nothing came near doubling at this step.** The most was 14 triangles. Against the carton's 18 that is over half as much again; against the kettle's 109 it is an eighth.
- **Bent is free and shows most** on flat-sided things. On the round, faceted kettle a dent looked like more facets: it only half read after it was made deeper and bare steel was painted in the fold.
- **A missing part can cost triangles.** The kettle's lid was paint at this step, so taking it off meant building the hole. The toaster's missing lever saved 10 and hardly read as damage.
- **The outline rule is wrong for thin sheet.** A hole cut out of the texture breaks the outline with a jagged edge and adds no triangles.
- **The inside is nearly free.** Drawn from both faces, a thin shell is its own inside.
- **The real cost is texture.** As built, each kind of damage needs its own copy of the object's texture, and cut and open need a two-sided cut-out material. All three builders said so.
- **Not tested:** damage on the higher steps, where real slots and lids would make it dearer, and two kinds at once.

### The tool, from the builders

- The far picture needs views from the front, the end, behind and low down, and one without the ground shadow, which gives flat cards away.
- Near the edge one viewer isn't enough. Ask three.
- A small object is about 80 pixels across at 6 m, not the 50 the brief says.

## Proposed after round two

Proposals. The owner hasn't agreed them.

1. **The far step's rule:** the fewest triangles at which the object is named from every side at ten times its judging distance, with nobody remarking on its shape. One mesh, one material. Nothing the lowest step lacks.
2. **A far step only where it saves a lot.** Skip it when the lowest step is already under about 30 triangles.
3. **Damage is designed around its texture, not its triangles.** The next test should be one shared damage texture, or a spare patch kept in each object's own, so a damaged copy doesn't need a whole new texture.
4. **The damage rule, changed:** damage that changes the outline is shape or a cut-out. A dent on a round object needs paint in the fold as well.

## Round three (2026-12-25)

The owner's go-ahead: "Test it". The toaster, the kettle and the milk carton had each kind of damage built a second time with no new texture. The object's own texture stays as it is, and the damage comes from moved corners, parts left out, darkening on the corners, pieces of the object's own texture reused, and one shared damage sheet (`damage/sheet.js`, sixteen patches on one 1024 px texture, drawn by the manager before anyone had used it). Every full run finished without errors. The builders' words are in each folder's `notes-3.md`.

### What it costs

Added to the lowest step, its own texture first, then the shared way:

| Kind | Toaster (62) | Stovetop kettle (109) | Milk carton (18) |
|---|---|---|---|
| Paint | 0, then +8 | 0, then +9 | 0, then +8 |
| Bent | 0, then 0 | 0, then +8 | 0, then +4 |
| Missing | -10, then -4 | +12, then +12 | left out |
| Cut | +4, then +34 | +2, then +2 | +11, then +14 |
| Open | +14, then +38 | +14, then +14 | +10, then +14 |

| All fourteen damaged models | Own texture | Shared way |
|---|---|---|
| New texture pixels | 10,747,904 | 0, plus the sheet's 1,048,576 once for every object |
| Triangles added | 57 | 161 |

The tool measured the pixels: it counts any texture a damaged model carries that the undamaged model and the sheet don't already hold. Every shared version printed "new textures: none".

### What reads

One fresh viewer for each shared version.

- **All five of the toaster's and all five of the kettle's were named as damage.** The kettle's dent only as "I think it is dented", the same as in round two.
- **The carton's cut and open read well.** Its scorch read as "mould, possibly scorching", and its crush went unnoticed.
- **Cut and open lose least where the inside doesn't matter,** and their torn edges are often better than the painted ones. They lose the inside itself: the toaster's pale heater sheet and crumbs, the carton's pale board.
- **Paint loses the most character.** A round blob of soot stands in for a flame with a hard edge and blistered enamel.
- **Bent needs shade in the fold,** on every object. Moved corners alone were missed on the carton. Darkening on the corners is free but faint. On the kettle a strip of bare metal along the fold did most.

### What the shared way can't do

- **A free jagged hole.** A hole has to be real shape with straight sides, and a torn strip hides them. That is why the toaster's cut went from 4 triangles to 34.
- **A shell seen from inside.** The object's own material is one-sided, so an opened object needs a pocket built behind the hole.
- **A big mark on a round body.** One flat face takes a patch for 2 triangles. Anything bigger is laid over several faces, for 6 to 12.

### The sheet, from the builders

- **Good:** torn card. Torn metal and the hole do their job.
- **Marks are one tone, and objects aren't.** Scorch goes grey over white card. Black cracks vanish on dark enamel. Dent shading vanishes on dark, glossy blue. The dark hollow looks like tar in a pale box.
- **Wrong:** torn metal is all brown and "reads a bit like fur or flames"; scratch looks like steel wire on card; shatter looks like a spider's web; innards is a circuit board, which no toaster has.
- **Missing:** a fold with soft shade, a flame with a hard brown edge, bright torn steel, a ragged chip of bare metal, pale cracks, dark snapped plastic, a pale inside that fades to dark.
- **A fault:** the see-through gutter round each solid patch let slits of light in at corners. Solid patches should fill their square.
- **A piece lies only where it is put,** so damage no longer repeats on the opposite face, and the shared versions need fewer draws than the carton's own.

### The tool

- Fixed by the manager: the stage made see-through marks cast a square shadow. The kettle's builder found it.
- Still wanted: low-angle and far views of damage. Nobody checked a piece set 1 mm off a surface in motion, only in still pictures.

## Proposed after round three

Proposals. The owner hasn't agreed them.

1. **Damage without a new texture is the normal way.** Its own repainted texture is kept for the few objects that are seen close and alone.
2. **Each object keeps a small patch of its own inside** in its own texture, drawn once: the carton's bare board, the toaster's heater sheet. All three builders asked for this. The shared sheet then carries edges and marks, not insides.
3. **A second sheet,** with every mark in a dark and a pale tone, solid patches filled to their borders, and the missing patches above.
4. **A two-sided copy of the object's own material is allowed.** It saves the pocket behind a hole.

## Open

- Should two up stay as a step?
- How much wear is right? The toaster's and the boombox's look light beside the owner's bar, the bare rusty oil drum.
- The word for the lowest model: "lowest", "baseline" or "floor".
- The wider "sits" answers (hole, relief, cut-out) and from how many views a feature must show.
