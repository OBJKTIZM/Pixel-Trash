# Spec template

Proposed, 2026-12-03; format 7 since 2026-12-05. Copy the block below into a new `<object>.md` to start a spec. The [drink can](drink-can.md) is the first example.

A spec has two halves. **The facts** sit in a YAML block at the top, between the `---` lines, so a script can check them and the browser and an AI builder can read them. **The prose** below explains the facts, and holds what can't be a value: what the object is, must-haves, how things go together, references, exceptions and open questions. A fact is written once, in the block. The prose never repeats a number.

Write only what is true of this object. What follows from its materials and size comes from [shared-lists.md](../shared-lists.md), and the rules for every object are in [map.md](../map.md), part 3. Research, sources and reasons go in a separate `<object>-reference.md`. Aim for a facts block of about 80 lines at most, or about 100 for an object with many variants or doors (agreed 2026-12-05), and a short page of prose. A builder reads only the block, so a fact it needs belongs there; keep it short by never writing a line twice (agreed 2026-12-04, from the probe revisions).

After editing a spec, run `python3 library/tools/check.py`.

## How to write the facts

- **Words.** Values are plain words, in lower case. Materials, complexity and damage must match the [shared lists](../shared-lists.md); the check says when one doesn't.
- **Sizes** are in mm. `anchor` is a real size rounded to 1 mm. `range` is where the generator may go, and its ends can name another size (`[48, body diameter]`). A size can be a share of another instead: `{ratio: 0.73, of: body diameter}`. A share can take a range, also in shares: `{ratio: 1.13, range: [1.0, 1.3], of: diameter}` (agreed 2026-12-04, from the beer bottle and paint can; format 4). Ranges must fit together at every corner: every size at either end of its range, in any mix, still gives a believable object, and the probe's range test checks it. A size that sits on or inside another part, like a handle on its door, a hole in its panel or a rim on its body, is a share of that part, so they move together. Where two sizes still can't reach their ends together, write one as a share of the other. *Agreed 2026-12-05, from the probe reports, where 10 of 12 specs broke at a corner.* A size measures from another size or a fixed point, never from a surface a pick can move, like a corner poking out of a dented bag (proposed 2026-12-06, from the second revision of the six older specs). A round can't be bigger than the wall it rounds into, so write it as a share of that wall's thickness. A size no model shows, like a lid groove's depth on a can whose lid is printed or gone, takes no range: a range is for a change someone can see. An outline size that takes in a picked part, like a fridge's depth over its handles, is measured with the default picks; a pick that drops the part builds smaller (proposed 2026-12-06, from the second revision of the four fixed specs).
- **Angles** are sizes in degrees: `back lean: {anchor: 110, range: [100, 125], unit: degrees}`, for a chair's lean, how far a door or flap opens, or a frame's fold. An angle says what it is measured from in its name or the reference file, and isn't part of the outline. A state that opens names its angle size instead of a number in its name. *Agreed 2026-12-05 (format 6).*
- **Sizes that aren't the outline.** *Agreed 2026-12-04, from the filled trash bag.* The size class comes from the outline only. Mark a size that is longer than the outline but isn't part of it with `outline: false`, like a bag's flat length: `{anchor: 686, range: [430, 1470], outline: false}`. The check skips it and works out the class from the other sizes, ratios included. When the only real sizes are of something else, anchor those, mark them, and give the outline as ratios of them. Inside sizes close to the outside, like a box's, count as the outline. Known limit: a state can't change which sizes are the outline, like an empty sandbag lying flat, an unused bottle cap or a folded lawn chair. Mark the state's size `outline: false` and leave it, unless a state would move the object into another size class (agreed 2026-12-04, from the bottle cap, paint can and lawn chair).
- **Irregular objects** describe their few hand-made shapes as a pick (like `lump`), one short phrase each, and explain each in the prose under Shape. *Agreed 2026-12-04, from the filled trash bag and the sandbag.*
- **Rings** count the rings along the outside of a spun profile, from the foot's edge to the rim's top, edges included, and the Shape prose names each one. *Proposed 2026-12-04, from the drink can probe; naming them agreed 2026-12-04, from the spun profile recipe.*
- **Names.** A size and a pick never share a name, since a variant can set either (the hand truck's wheel size and wheel pick), and a variant never shares a name with a part (the drink can's stay tab). A size that measures a part names the part and the measure, like `wheel diameter`. A pick may share its part's name: `shelves: wire or glass` picks the shelves' design. *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.*
- **Sizes under 1 mm**, like a cap's 0.24 mm sheet, aren't anchors; say them in a part's phrase (agreed 2026-12-04, from the bottle cap, paint can and lawn chair).
- **Eras** read like speech, in one of these forms: `1990s to now`, `about 1965 to late 1970s`, `early 1960s`. Words allowed: about, early, mid, late, now.
- **Parts and details** are one phrase each: the name, then where it sits or what it joins, like `toe grille, across the bottom of the front`. Write them as a `-` list, one per line: inside `[...]` a comma splits a phrase in two (from the sandbag, 2026-12-04). Shared details take their names from the [shared lists](../shared-lists.md). Which sizes drive the others is said under Shape. *Agreed 2026-12-04, from the refrigerator and shopping cart.* A small inside or trim size that no one drags, like a crisper's height or a gasket's width, goes in its part's phrase, not the sizes (proposed 2026-12-06, from the second revision of the four fixed specs).
- **Recipe** names the recipe and its main choices in the fixed words of the [shared lists](../shared-lists.md#recipes): `{name: spun profile, top: crown finish}`. The check says when a word isn't there. *Agreed 2026-12-04, from the recipe pages (format 5).*
- **Layout** says where the main pieces sit and how they join, one named line each, a phrase like a part's: a panel box's front, row by row from the top, with each panel's kind (`front: freezer side door over fresh food side door, hinged right`); a tube frame's paths, where each tube starts, bends and ends and what it joins (`handle: across the back at the top, joining both side rails`). A part's own place stays in its phrase, so layout holds only what no one part says. The recipe page says which lines it needs; a spun profile or soft lump needs none. *Agreed 2026-12-04, from the panel box and tube frame recipes (format 5).* Open: builds read the front line as English, splitting it on "over", "beside" and "side by side"; a fixed pattern would save each build from guessing (from the refrigerator's second revision, 2026-12-06).
- **Switches** list only what else can be present or missing. Every loose part can already be missing, so it isn't listed again. *Agreed 2026-12-04, from the refrigerator and shopping cart.* A switch starts off, so write it as the thing that is added or changed, like `neck label`. *Agreed 2026-12-05 (format 6).* So a feature most versions have is a fixed detail, dropped with `without` where it's missing, not a switch; and a switch never repeats what a state already brings, like tape on a box taped shut. *Proposed 2026-12-05, from the spec revisions.*
- **Picks** list their choices with the default first: `shelves: wire or glass` is wire unless picked. *Agreed 2026-12-05 (format 6).* A choice's words name the piece it makes, so they start without "a" or "the": `smooth glass top` (proposed 2026-12-06, from the second revision of the four fixed specs).
- **Materials** list every material any version can have, even one only a pick brings, like glass shelves. The prose says which pick brings it. *Agreed 2026-12-04, from the refrigerator and shopping cart.*
- **Variants** write only what differs from the object. *Agreed 2026-12-04, from the range, hand truck and sandbag.* A variant can change anything on its object:
  - A size in mm replaces the anchor: `{height: 1850}`. A size written out changes a ratio, `{freezer door: {ratio: 0.4, range: [0.33, 0.42]}}`. The object's range doesn't carry over to a changed share, so the variant gives its own range where its users should be able to move it; written without one, the share is fixed on that variant (proposed 2026-12-06, from the refrigerator's revision; a fixed share allowed, proposed 2026-12-06, from the desk check before the rebuild). Or it adds a size only this variant has, `{leg height: {anchor: 502}}`. A size equal to the object's anchor is left out; the check flags it.
  - A layout line or a recipe choice is changed by naming it: `layout: {front: ...}`, `recipe: {joins: [side by side, on legs]}`. A new layout line adds one.
  - `loose parts`, `fixed details` and `switches` add to the object's lists, and `without: [stay tab]` takes one away by its name. `without` also drops a size the variant doesn't have, like a fridge with no ice dispenser height, unless another size depends on it (agreed 2026-12-05, format 6). It also drops a damage the variant can't take, like `shattered` on a range with no glass, or one choice of a pick, like the drawstring on a contractor bag, which never has one (agreed 2026-12-05, format 7). `each variant` replaces the object's states. (`without` from the drink can probe.)
  - A variant with parts or states is written as a block, one change per line, so commas in phrases stay inside them.
  - A variant can fix one of its object's picks to one choice: `shoulder: rounded`. *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.*
  - Anything that decides what a variant gets goes in the block. A builder reads the block, so a fact only in the prose doesn't get built. *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.*
  - A variant needs at least one size, part, material or pick of its own; otherwise it's a pick of another variant. The default variant, written `{}`, is the object itself and is exempt. *Proposed 2026-12-04, from the probe revisions of the drink can, beer bottle and cardboard box.*
  - Picks stay plain words: a pick that would change sizes is a variant. Sizes made by adding other sizes aren't written; the prose explains them. Leave out "variants" when there are no standard sizes, and the ranges do the work.
- **Tints** are written like picks: each zone that takes a color, then its usual colors, default first: `body: white or harvest gold or avocado`. The texture panel offers them. *Agreed 2026-12-05 (format 7).* The object's line lists every color any version takes, as materials do, and a variant may set its own colors for its object's zones, written the same way, like a hessian sandbag's `tints: {bag: brown, tie cord: pale tan}`; the check makes sure each zone is the object's (agreed 2026-12-06, from the re-probe of the six older specs). The default colors stand apart from the bare material and from each other, so the object doesn't read as one tone, like a white label with white paint on tin (proposed 2026-12-06, from the second revision of the four fixed specs).
- **Leave out derived tags**, like size class, form, burnable or rusts. The check works them out.
- **Group and category** must match [objects.md](../objects.md). The check says when they don't.
- **Empty is fine.** `[]` for none, `null` for not known yet.

## The block

```markdown
---
format: 7
name: <Object name>
status: draft 0.1, <date>
reference: <object>-reference.md
also called: [<other names people search for>]
group: <group>
category: <category>
id: null                     # not assigned yet
goes with: [<objects it pairs with, like cup and lid>]

tags:
  material: <from shared lists>
  era: <like "about 1935 to now">
  place: [<where it is found>]

shape:
  complexity: <single shape, body with details, assembly or irregular>
  recipe: {name: <recipe>, <choice>: <word>}   # words from the shared lists
  rings: <how many along a spun profile; leave out for other recipes>
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go. outline: false marks a longer size that isn't the outline
    <size name>: {anchor: <mm>, range: [<min>, <max>]}
    <part size>: {ratio: <share>, range: [<min share>, <max share>], of: <the size it sits on>}
    <angle name>: {anchor: <degrees>, range: [<min>, <max>], unit: degrees}
  loose parts: []            # a - list, one per line: name, then what it joins
  fixed details: []          # a - list, one per line: name, then where it sits
  layout: {}                 # panel box and tube frame: <line name>: <where the main pieces sit and join>

variants:                    # each one writes only what differs from the object
  <variant name>: {<size name>: <mm>, era: <era>}
  <variant name>:              # a block, when it adds parts or states
    <size name>: <mm>
    fixed details:
      - <name, then where it sits>
each variant: [sealed, opened]   # the states every variant comes in, like sealed and opened, or taped shut and broken down flat. Leave out if none

picks:                       # one from a short list, like a handle design
  <pick>: <the default> or <the others>
switches: []                 # other things that can be present or missing, off unless switched; loose parts already can

damage: [<from the shared damage shapes>]
tints:                       # each zone that takes a color, and its usual colors, default first
  <zone>: <the default color> or <the others>
labels: <true or false>

exceptions: {}               # anything that breaks a default, like triangles: [100, 400], a material count or a hero angle
---

# <Object name>

The facts are in the block above, and this page explains them. Sources and reasons: [<object>-reference.md](<object>-reference.md).

<Two lines: what it is, and why it turns up as trash.>

## Must-haves

1. <2 or 3 features that make it recognizable. Each must show from the hero angle at the judging distance>

<Any variant that overrides them.>

## Shape

<Anything about the shape that isn't a size: curves, how parts sit.>

## Goes together

<Which combinations are real, like a part that only fits one era. Rules a size range already holds don't need repeating.>

## References

<2 or 3 images: own photos or free-to-use ones, since the repo may go public.>

## Exceptions

<Why each exception in the block is there. "None" is a good answer.>

## Open

<What is undecided.>
```
