# Spec template

Agreed unless marked *proposed* or *open*. Format 7. Copy the block below into a new `<object>.md` to start a spec. The [drink can](drink-can.md) is the first example.

A spec has two halves. **The facts** sit in a YAML block at the top, between the `---` lines, so a script can check them and the browser and an AI builder can read them. **The prose** below explains the facts, and holds what can't be a value: what the object is, must-haves, how things go together, references, exceptions and open questions. A fact is written once, in the block. The prose never repeats a number.

One page per object. Write only what is true of this object. What follows from its materials and size class, like how it breaks and ages and its triangle budget, comes from the [shared lists](../shared-lists.md); the spec lists only exceptions. The rules for every object are in [map.md](../map.md), part 3, and what its recipe page already says isn't repeated. Research, sources and reasons go in a separate `<object>-reference.md`.

Aim for a facts block of about 80 lines at most, or about 100 for an object with many variants or doors, and a short page of prose. Never write a line twice. A builder reads the block, and the Shape prose where a recipe page says so *(proposed)*, so a fact it needs, like anything that decides what a variant gets, belongs in the block. A spec carries one status line and an Open list, not a mark on every line.

After editing a spec, run `python3 library/tools/check.py`.

## How to write the facts

- **Words.** Values are plain words, in lower case. Materials, complexity and damage must match the [shared lists](../shared-lists.md); the check says when one doesn't.
- **Also called** lists the other names people search for.
- **Sizes** are in mm. `anchor` is a real size rounded to 1 mm; the reference file names each size's source and where it is measured. `range` is where the generator may go, and its ends can name another size (`[48, body diameter]`); the anchor must then fit at that size's ends too. *(proposed)* A size can be a share of another instead: `{ratio: 0.73, of: body diameter}`. A share can take a range, also in shares: `{ratio: 1.13, range: [1.0, 1.3], of: diameter}`.
  - Ranges must fit together at every corner: every size at either end of its range, in any mix, still gives a believable object, and the probe's range test checks it.
  - On an object measured inside, a share says whether it is of the inside or the outside size. *(proposed)*
  - A size that sits on or inside another part, like a handle on its door, a hole in its panel or a rim on its body, is a share of that part, so they move together. Where two sizes still can't reach their ends together, write one as a share of the other.
  - A size measures from another size or a fixed point, never from a surface a pick can move, like a corner poking out of a dented bag. *(proposed)*
  - A round can't be bigger than the wall it rounds into, so write it as a share of that wall's thickness. *(proposed)*
  - A size no model shows, like a lid groove's depth on a can whose lid is printed or gone, takes no range: a range is for a change someone can see. *(proposed)* Nor does a size a fold's fixed angle sets, like a gable top's roof height. *(proposed)*
  - An outline size that takes in a picked part, like a fridge's depth over its handles, is measured with the default picks; a pick that drops the part builds smaller. *(proposed)*
  - A size worked out by adding or subtracting others, like a chair's height or the gaps between boards, isn't written; the prose says how.
  - Write a number, not "just" (just inside, just above). Only the [tube frame](../recipes/tube-frame.md) gives "just" a value: about 5 mm.
- **Angles** are sizes in degrees: `back lean: {anchor: 110, range: [100, 125], unit: degrees}`, for a chair's lean, how far a door or flap opens, or a frame's fold. An angle says what it is measured from in its name or the reference file, and isn't part of the outline. A state that opens names its angle size instead of a number in its name.
- **Sizes that aren't the outline.** The size class comes from the outline only, and an object's ranges keep it in one size class at every end. Mark a size that is longer than the outline but isn't part of it with `outline: false`, like a bag's flat length: `{anchor: 686, range: [430, 1470], outline: false}`. The check skips it and works out the class from the other sizes, ratios included. When the only real sizes are of something else, anchor those, mark them, and give the outline as ratios of them. Inside sizes close to the outside, like a box's, count as the outline. A closure, like a cap, cork, foil or wax, never counts toward the size class. Known limit: a state can't change which sizes are the outline, like an empty sandbag lying flat, an unused bottle cap or a folded lawn chair. Mark the state's size `outline: false`. A state bigger than the object, like a pizza box unfolded flat, keeps the size class of the object's first state.
- **Names.** A size and a pick never share a name, since a variant can set either (the hand truck's wheel size and wheel pick), and a variant never shares a name with a part (the drink can's stay tab). A variant's name has no slash, since it becomes part of a file name. A size that measures a part names the part and the measure, like `wheel diameter`. A pick may share its part's name: `shelves: wire or glass` picks the shelves' design.
- **Irregular objects.** A shape made by hand, not from sizes, is a pick, like a soft lump's `lump`, and each choice is explained under Shape. The [soft lump](../recipes/soft-lump.md) has the details.
- **Sizes under 1 mm**, like a cap's 0.24 mm sheet, aren't anchors; say them in a part's phrase. A whole object's sheet or board that thin, like a bag's film or a carton's board, goes in the Shape prose. Its inside and outside sizes are the same, so it is measured outside. *(proposed)*
- **Eras** read like speech, in one of these forms: `1990s to now`, `about 1965 to late 1970s`, `early 1960s`. Words allowed: about, early, mid, late, now.
- **Parts and details** are one phrase each: the name, then where it sits or what it joins, like `toe grille, across the bottom of the front`. The words before the first comma are the part's name, and its piece in the model carries that name. Write them as a `-` list, one per line: inside `[...]` a comma splits a phrase in two. Shared details take their names from the [shared lists](../shared-lists.md). Which sizes drive the others is said under Shape. A small inside or trim size that no one drags, like a crisper's height or a gasket's width, goes in its part's phrase, not the sizes. *(proposed)*
- **Recipe** names the recipe and its main choices in the fixed words of the [shared lists](../shared-lists.md#recipes): `{name: spun profile, top: crown finish}`. The check says when a word isn't there.
- **Layout** says where the main pieces sit and how they join, one named line each, a phrase like a part's. A part's own place stays in its phrase, so layout holds only what no one part says. The recipe page says which lines it needs and how they read; a spun profile or soft lump needs none.
- **Switches** list only what else can be present or missing. Every loose part can already be missing, so it isn't listed again. A switch starts off, so write it as the thing that is added or changed, like `neck label`. So a feature most versions have is a fixed detail, dropped with `without` where it's missing, not a switch; and a switch never repeats what a state already brings, like tape on a box taped shut. *(proposed)*
- **Picks** list their choices with the default first: `shelves: wire or glass` is wire unless picked. A choice's words name the piece it makes, so they start without "a" or "the": `smooth glass top`. *(proposed)* A count is written in number words: `top boards: seven or five`.
- **Materials** list every material any version can have, even one only a pick brings, like glass shelves. The prose says which pick brings it.
- **Variants** are a short named list where real standard sizes exist. Leave out "variants" when there are none, and the ranges do the work. A variant writes only what differs from the object, and can change anything on it:
  - A size in mm replaces the anchor, `{height: 1850}`, and sits inside the object's range, even where the object writes it as a share, like a pallet's `width: 800`. A variant's own `{anchor, range}` replaces both. A size written out changes a ratio, `{freezer door: {ratio: 0.4, range: [0.33, 0.42]}}`. The object's range doesn't carry over to a changed share, so the variant gives its own range where its users should be able to move it; written without one, the share is fixed on that variant. *(proposed)* Or it adds a size only this variant has, `{leg height: {anchor: 502}}`. A size equal to the object's anchor is left out; the check flags it.
  - A layout line or a recipe choice is changed by naming it: `layout: {front: ...}`, `recipe: {joins: [side by side, on legs]}`. A new layout line adds one.
  - `loose parts`, `fixed details` and `switches` add to the object's lists, and `without: [stay tab]` takes one away by its name. `without` also drops a size the variant doesn't have, like a fridge with no ice dispenser height, unless another size depends on it. It also drops a damage the variant can't take, like `shattered` on a range with no glass, or one choice of a pick, like the drawstring on a contractor bag, which never has one.
  - **States**, like open and closed, are the forms every variant comes in, listed in `each variant`. A variant's own `each variant` replaces the object's. A state can include another object, like the cap on a sealed bottle; the object's height leaves it out. *(proposed)*
  - A variant with parts or states is written as a block, one change per line, so commas in phrases stay inside them.
  - A variant can fix one of its object's picks to one choice: `shoulder: rounded`. It can't add a pick of its own; the check says so.
  - A variant needs at least one size, part, material or pick of its own; otherwise it's a pick of another variant. *(proposed)* The default variant, written `{}`, is the object itself and is exempt.
  - Picks stay plain words: a pick that would change sizes is a variant.
- **Tints** are written like picks: each zone that takes a color, then its usual colors, default first: `body: white or harvest gold or avocado`. The texture panel offers them. The object's line lists every color any version takes, as materials do, and a variant may set its own colors for its object's zones, written the same way, like a hessian sandbag's `tints: {bag: brown, tie cord: pale tan}`; the check makes sure each zone is the object's. The default colors stand apart from the bare material and from each other, so the object doesn't read as one tone, like a white label with white paint on tin. *(proposed)* The exception is an object of one color that reads by its relief, like a tire. Two bands of print on one face, like lettering and a whitewall, keep apart. *(proposed)*
- **Leave out derived tags**, like size class, form, burnable or rusts. The check works them out.
- **Group and category** must match [objects.md](../objects.md). The check says when they don't.
- **Empty is fine.** `[]` for none, `null` for not known yet.

## How to write the prose

- **Must-haves** are 2 or 3 features that make the object recognizable. They are set on the object, and a variant can override them. Each has to read from the hero angle at its size class's judging distance, at the ends of the ranges too *(proposed)*. One that doesn't becomes a detail, or the spec stores a hero angle that shows it. On tiny objects, print reads as color and shape, not letters.
- **Wear** gets a section only when the object wears in its own way, beyond its materials' and finish's "ages by", like a pizza box's grease. Otherwise the spec writes nothing for wear.
- The other sections follow the block below. Images are own photos or free-to-use ones, and brand marks and logos are made up, never real ones, since the repo may go public.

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

## Wear

<Only when it wears in its own way; otherwise leave this section out.>

## Goes together

<Which combinations are real, like a part that only fits one era, and which picks or damages a state drops. Rules a size range already holds don't need repeating.>

## References

<2 or 3 images: own photos or free-to-use ones, since the repo may go public.>

## Exceptions

<Why each exception in the block is there. "None" is a good answer.>

## Open

<What is undecided.>
```
