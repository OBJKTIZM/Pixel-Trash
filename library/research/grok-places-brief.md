# Research brief: objects by place, for Grok

Draft 2026-12-04. Research only: nothing Grok returns is agreed until the owner moves it into [objects.md](../docs/objects.md). How the results are scored is in [scoring.md](../docs/scoring.md).

## How to run it

1. **Start with one place.** Run prompt B for the gas station, save the result and check it (see Checking the results) before spending more tokens.
2. **Save each result** as `library/research/places/<place>.csv`, such as `gas-station.csv`. Keep the CSV exactly as Grok gives it.
3. **Then run the rest,** one place per run. A run per place gives longer, more careful lists than one run for everything.
4. **Prompt A** (missing places) and **prompt C** (real litter counts) are one run each, whenever you like.

Claude then merges the files, runs the gates, counts reach and totals the scores.

## Prompt A: places we missed

Run once, with the list from [places.md](../docs/places.md) pasted in.

```text
I'm building a library of 3D props for post-apocalyptic games: abandoned, broken and weathered trash and junk. The setting leans American, with things from about the 1950s to the 2020s.

Below is my list of places where props are found. Suggest up to 15 places that are missing and would need props that the listed places don't already cover. For each one: its name, what it holds in one line, and five props you would find there and not in the listed places. Also say which listed places overlap so much that they could merge.

Places:
[paste the list from places.md]
```

## Prompt B: objects in one place

Run once per place. Replace the two lines in brackets.

```text
I'm building a library of 3D props for post-apocalyptic games: abandoned, broken and weathered trash and junk. The setting leans American, with things from about the 1950s to the 2020s, years after a collapse.

Place: [place name]
What it holds: [the line from the places list]

List every physical object someone dressing this scene would need to make it look real after the collapse. Aim for 80 to 150 objects. Go from the biggest pieces down to the smallest litter. Include what was there before (fixtures, furniture, stock, supplies, equipment) and what the collapse left (debris, belongings, things survivors made from trash).

Rules:
- Props only: things a scene places whole. No walls, floors, roads, terrain or whole buildings, and no pieces built to fit a level grid.
- No working weapons. Leftovers such as shell casings, empty magazines and ammo boxes are fine, and so are tools.
- No people, living animals or working vehicles. Dead animals, wrecked vehicles and vehicle parts are fine.
- A pile only if it reads as one lump, like a filled trash bag or a hay bale. Not a heap made of other objects.
- One row per object, by its plain, generic name: singular, lowercase, no brands.
- A different size, type, era, or open or closed form of the same thing is a variant, not a new object. Put it in the variants column. Test: if both were painted plain gray, would people still call them by different names? Only then are they separate objects.
- Think about the real place. Don't copy the props of any one game or film.

Answer with CSV only: a header row, then one row per object. Quote any field that has a comma. Columns:
place, object, scatter, variants, aftermath, why, also_called

- place: always "[place name]"
- object: its plain name
- scatter: how many a scene would hold: one, few or dozens
- variants: shape-different versions found here, separated by semicolons, or empty
- aftermath: 1, 2 or 3. 1 = an everyday thing that could be anywhere. 2 = common trash that fits ruined scenes. 3 = says "the world ended" on sight
- why: under 12 words, why it is found here
- also_called: other common names, separated by semicolons, or empty
```

## Prompt C: what is really thrown away

Run once. It anchors scatter in real counts.

```text
Find published data on which items are found most often as litter, illegally dumped waste or disaster debris in the United States. Look for national litter studies, beach and river cleanup counts, landfill and waste composition studies, and reports on debris after hurricanes, floods and fires.

For each source give its name, publisher, year and URL, then its top items with the counts or shares it states. Only report numbers the source itself states. Mark anything you could not check on the source page.

End with a CSV with the header: item, source, year, rank, share
```

## Checking the results

- **The CSV opens** with the right seven columns and one object per row.
- **Names are plain:** no brands, no plurals, no variants listed as objects.
- **Nothing breaks the rules:** weapons, people, walls or heaps.
- **Sources are real.** For prompt C, open two or three URLs and check that the numbers are on the page. Language models sometimes invent sources.
