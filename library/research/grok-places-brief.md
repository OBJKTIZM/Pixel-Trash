# Research brief: objects by place, for Grok

Draft 2026-12-04. Research only: nothing Grok returns is agreed until the owner moves it into [objects.md](../docs/objects.md). How the results are scored is in [scoring.md](../docs/scoring.md).

## How to run it

1. **Start with one zone.** Run prompt B for the trailer park's Inside zone, save the result and check it (see Checking the results) before spending more tokens.
2. **Save each result** as `library/research/places/<place>-<zone>.csv`, such as `trailer-park-inside.csv`. Keep the CSV exactly as Grok gives it.
3. **Then run the other zones** of the first focus in [places.md](../docs/places.md): 5 for the trailer park, 6 for the junkyard, one zone per run. A run per zone gives longer, more careful lists than one run for a whole place.
4. **Other places wait.** The elsewhere column in prompt B already says where else each object is found, so reach can be counted without running them.
5. **Prompt D** (lives) runs once per life in places.md. Its CSV goes through the same merge as the zones.
6. **Prompt A** (missing places) and **prompt C** (real litter counts) are one run each, whenever you like.

Claude then merges the files, runs the gates, counts reach and totals the scores.

## Prompt A: places we missed

Run once, with the list from [places.md](../docs/places.md) pasted in.

```text
I'm building a library of 3D props for post-apocalyptic games: abandoned, broken and weathered trash and junk. The setting leans American, with things from about the 1950s to the 2020s.

Below is my list of places where props are found. Suggest up to 15 places that are missing and would need props that the listed places don't already cover. For each one: its name, what it holds in one line, and five props you would find there and not in the listed places. Also say which listed places overlap so much that they could merge.

Places:
[paste the list from places.md]
```

## Prompt B: objects in one zone

Run once per zone. Replace the three lines in brackets with the place, the zone and the zone's line from places.md.

```text
I'm building a library of 3D props for post-apocalyptic games: abandoned, broken and weathered trash and junk. The setting leans American, with things from about the 1950s to the 2020s, years after a collapse.

Place: [place name]
Zone: [zone name]
What the zone holds: [the zone's line from the places list]

List every physical object someone dressing this zone would need to make it look real after the collapse. Aim for 80 to 150 objects, all found in this zone. Go from the biggest pieces down to the smallest litter. Include what was there before (fixtures, furniture, stock, supplies, equipment) and what the collapse left (debris, belongings, things survivors made from trash).

Rules:
- Props only: things a scene places whole. No walls, floors, roads, terrain or whole buildings, and no pieces built to fit a level grid.
- No working weapons. Leftovers such as shell casings, empty magazines and ammo boxes are fine, and so are tools.
- No people, living animals or working vehicles. Dead animals, wrecked vehicles and vehicle parts are fine.
- A pile only if it reads as one lump, like a filled trash bag or a hay bale. Not a heap made of other objects.
- One row per object, by its plain, generic name: singular, lowercase, no brands.
- A different size, type, era, or open or closed form of the same thing is a variant, not a new object. Put it in the variants column. Test: if both were painted plain gray, would people still call them by different names? Only then are they separate objects.
- Think about the real place. Don't copy the props of any one game or film.

Answer with CSV only: a header row, then one row per object. Quote any field that has a comma. Columns:
place, zone, object, scatter, variants, aftermath, elsewhere, why, also_called

- place: always "[place name]"
- zone: always "[zone name]"
- object: its plain name
- scatter: how many a scene would hold: one, few or dozens
- variants: shape-different versions found here, separated by semicolons, or empty
- aftermath: 1, 2 or 3. 1 = an everyday thing that could be anywhere. 2 = common trash that fits ruined scenes. 3 = says "the world ended" on sight
- elsewhere: which of these places, other than this one, it is also commonly found in, separated by semicolons, or empty: trailer park; junkyard; suburban house; apartment block; gas station; supermarket; shopping mall; diner and fast food; main street shops; motel; highway; parking lot; rail yard; airport; harbor; downtown street; office building; school; hospital; police station; fire station; church and cemetery; park; stadium; factory; warehouse; construction site; landfill; utility works; military checkpoint; military base; refugee camp; survivor camp; fallout shelter; farm; campground
- why: under 12 words, why it is found here
- also_called: other common names, separated by semicolons, or empty
```

## Prompt D: one household's life

Run once per life in the Lives list in [places.md](../docs/places.md). Replace the two lines in brackets. Save each result as `library/research/places/trailer-park-life-<life>.csv`, such as `trailer-park-life-mechanic.csv`.

```text
I'm building a library of 3D props for post-apocalyptic games: abandoned, broken and weathered trash and junk. The setting leans American, with things from about the 1950s to the 2020s, years after a collapse.

Place: trailer park
Household: [the life, for example: a mechanic]

Picture one mobile home where this household lived, inside and out. List the physical objects that their hobby or work added to the home: what they used, kept, collected, wore, read and left lying around. Leave out what every home has (beds, plates, a TV, a toilet). Aim for 60 to 100 objects, from the biggest pieces down to the smallest litter.

Rules:
- Props only: things a scene places whole. No walls, floors, roads, terrain or whole buildings.
- No working weapons. Leftovers such as shell casings, empty magazines and ammo boxes are fine, and so are tools.
- No people, living animals or vehicles of any kind. Vehicle parts are fine.
- Nothing survivors built from trash after the collapse.
- A pile only if it reads as one lump. Not a heap made of other objects.
- One row per object, by its plain, generic name: singular, lowercase, no brands, no characters.
- A different size, type, era, or open or closed form of the same thing is a variant, not a new object. Put it in the variants column. Test: if both were painted plain gray, would people still call them by different names? Only then are they separate objects.
- Describe a real household with respect. No stereotypes.

Answer with CSV only: a header row, then one row per object. Quote any field that has a comma. Columns:
place, zone, object, scatter, variants, aftermath, elsewhere, why, also_called

- place: always "trailer park"
- zone: always "life: [the life]", for example "life: mechanic"
- object: its plain name
- scatter: how many a scene would hold: one, few or dozens
- variants: shape-different versions, separated by semicolons, or empty
- aftermath: 1, 2 or 3. 1 = an everyday thing that could be anywhere. 2 = common trash that fits ruined scenes. 3 = says "the world ended" on sight
- elsewhere: which of these places it is also commonly found in, separated by semicolons, or empty: junkyard; suburban house; apartment block; gas station; supermarket; shopping mall; diner and fast food; main street shops; motel; highway; parking lot; rail yard; airport; harbor; downtown street; office building; school; hospital; police station; fire station; church and cemetery; park; stadium; factory; warehouse; construction site; landfill; utility works; military checkpoint; military base; refugee camp; survivor camp; fallout shelter; farm; campground
- why: under 12 words, why this household had it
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

- **The CSV opens** with the right nine columns and one object per row.
- **Names are plain:** no brands, no plurals, no variants listed as objects.
- **Nothing breaks the rules:** weapons, people, walls or heaps.
- **Sources are real.** For prompt C, open two or three URLs and check that the numbers are on the page. Language models sometimes invent sources.
