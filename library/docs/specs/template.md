# Spec template

Proposed, 2026-12-03. Copy the block below into a new `<object>.md` to start a spec. The [drink can](drink-can.md) is the first example.

A spec has two halves. **The facts** sit in a YAML block at the top, between the `---` lines, so a script can check them and the browser and an AI builder can read them. **The prose** below explains the facts, and holds what can't be a value: what the object is, must-haves, how things go together, references, exceptions and open questions. A fact is written once, in the block. The prose never repeats a number.

Write only what is true of this object. What follows from its materials and size comes from [shared-lists.md](../shared-lists.md), and the rules for every object are in [map.md](../map.md), part 3. Research, sources and reasons go in a separate `<object>-reference.md`. Aim for one screen of facts and a short page of prose.

After editing a spec, run `python3 library/tools/check.py`.

## How to write the facts

- **Words.** Values are plain words, in lower case. Materials, complexity and damage must match the [shared lists](../shared-lists.md); the check says when one doesn't.
- **Sizes** are in mm. `anchor` is a real size rounded to 1 mm. `range` is where the generator may go, and its ends can name another size (`[48, body diameter]`). A size can be a share of another instead: `{ratio: 0.73, of: body diameter}`.
- **Sizes that aren't the outline.** *Agreed 2026-12-04, from the filled trash bag.* The size class comes from the outline only. Mark a size that is longer than the outline but isn't part of it with `outline: false`, like a bag's flat length: `{anchor: 686, range: [430, 1470], outline: false}`. The check skips it and works out the class from the other sizes, ratios included. When the only real sizes are of something else, anchor those, mark them, and give the outline as ratios of them. Inside sizes close to the outside, like a box's, count as the outline.
- **Irregular objects** describe their few hand-made shapes as a pick (like `lump`), one short phrase each, and explain each in the prose under Shape. *Proposed 2026-12-04, from the filled trash bag; a field of their own may be better.*
- **Eras** read like speech, in one of these forms: `1990s to now`, `about 1965 to late 1970s`, `early 1960s`. Words allowed: about, early, mid, late, now.
- **Parts and details** are one phrase each: the name, then where it sits or what it joins, like `toe grille, across the bottom of the front`. Shared details take their names from the [shared lists](../shared-lists.md). An assembly also says under Shape how its main parts connect and which sizes drive the others. *Agreed 2026-12-04, from the refrigerator and shopping cart.*
- **Switches** list only what else can be present or missing. Every loose part can already be missing, so it isn't listed again. *Agreed 2026-12-04, from the refrigerator and shopping cart.*
- **Materials** list every material any version can have, even one only a pick brings, like glass shelves. The prose says which pick brings it. *Agreed 2026-12-04, from the refrigerator and shopping cart.*
- **Variants** write only what differs from the object: sizes, era, material. A size equal to the object's anchor is left out; the check flags it. Leave out "variants" when there are no standard sizes, and the ranges do the work.
- **Leave out derived tags**, like size class, form, burnable or rusts. The check works them out.
- **Group and category** must match [objects.md](../objects.md). The check says when they don't.
- **Empty is fine.** `[]` for none, `null` for not known yet.

## The block

```markdown
---
format: 2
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
  recipe: <which recipe, and any choice it makes>
  rings: <how many along a spun profile; leave out for other recipes>
  sizes:                     # mm. The anchor is real, rounded to 1 mm. The range is where the generator may go. outline: false marks a longer size that isn't the outline
    <size name>: {anchor: <mm>, range: [<min>, <max>]}
  loose parts: []            # each: name, then what it joins
  fixed details: []          # each: name, then where it sits

variants:                    # each one writes only what differs from the object
  <variant name>: {<size name>: <mm>, era: <era>}
each variant: [sealed, opened]   # the states every variant comes in, like sealed and opened, or taped shut and broken down flat. Leave out if none

picks:                       # one from a short list, like a handle design
  <pick>: <the choices>
switches: []                 # other things that can be present or missing; loose parts already can

damage: [<from the shared damage shapes>]
tints: [<zones that take a color>]
labels: <true or false>

exceptions: {}               # anything that breaks a default: budget, material count, hero angle
---

# <Object name>

The facts are in the block above, and this page explains them. Sources and reasons: [<object>-reference.md](<object>-reference.md).

<Two lines: what it is, and why it turns up as trash.>

## Must-haves

1. <2 or 3 features that make it recognizable>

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
