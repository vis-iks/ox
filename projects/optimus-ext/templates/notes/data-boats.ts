import { type Draft, draft } from './draft';
import { dayFromNow } from './words';

const launch = dayFromNow(96);

/** The three boats in the shed, and what goes with them. */
export const BOATS: readonly Draft[] = [
  draft('Boats/Zwaluw', 410, 0, `---
tags:
  - boats
  - refit
aliases:
  - the folkboat
built: 1964
builder: a yard that is gone
length: 7.68
status: in the shed
launch: ${launch}
---

A [[Folkboat|folkboat]] of 1964, larch on oak, clinker built and fastened with [[Copper rivets|copper]]. She is mine since last year and she leaks where every folkboat leaks: along the garboards.

![[Lines of Zwaluw.svg]]

> [!warning] Before she goes back in
> The two garboards are new wood. She has to stand in the slings for a night while they swell, with the pump running. See [[Launch day#The first night]].

## What is wrong with her

- **Garboards**, both sides. Soft around the rivets, and somebody filled the seam with something hard.
- **Frames 7 to 11** on port are cracked at the turn of the bilge. New ones beside them, see [[Steaming frames]].
- Rust on the ballast keel. Scrape, then [[Red lead]].
- The mast is good. ==Leave the mast alone.==

## To do

- [x] Empty her and weigh everything
- [x] Take the garboards off and keep them as patterns
- [x] Order [[Shopping list#Wood|the larch]]
- [ ] Scarf the port garboard, 1:8, see [[Scarf joint]]
- [ ] Steam frames 7 to 11 with [[Wim]]
- [ ] Rivet, with [[Farid]] on the inside
- [ ] Prime and paint, [[Linseed oil paint]]
- [ ] Ask [[Ilse]] about the mainsail

## Numbers

| What | Value |
| --- | ---: |
| Length | 7.68 m |
| Beam | 2.20 m |
| Draught | 1.20 m |
| Weight | 1930 kg |
| Iron keel | 1000 kg |
| Sail | 24 m² |

What it all costs is in [[Money#Zwaluw]]. #boats/zwaluw
`),
  draft('Boats/Folkboat', 402, 120, `---
tags:
  - boats
---

The boat that came out of a design contest nobody won: the jury took the best of the drawings and had them made into one boat. A long keel, a transom with the rudder on it, and overlapping planks.

What I like about them:

- Everything can be reached and everything can be repaired. No plank is longer than what fits on a car, once you know the [[Scarf joint]].
- More than half of the weight is in the keel, so she comes back up. The sums are in [[Stability]].
- There is no engine in the way. There is also no engine.

> [!quote] Wim
> A folkboat forgives you everything except neglect.

Mine is [[Zwaluw]].
`),
  draft('Boats/Tante Cor', 380, 3, `---
tags:
  - boats
aliases:
  - the tug
built: 1931
length: 6.1
status: afloat
---

A little steel tug that pushed peat barges until there was no more peat. [[Farid]] and I each own half, and we both think we have the half with the engine.

> [!info] How to start her
> 1. Oil in the cups, ten drops each
> 2. Turn her over by hand, twice, decompressed
> 3. Heat for three minutes. *Not two.*
> 4. Decompression off and swing

## Log of the engine

| Hours | What |
| ---: | --- |
| 2140 | New impeller, spare is in the blue box |
| 2168 | Injector cleaned, runs even again |
| 2181 | Oil, 6 l, and the filter |

- [x] Replace the hose of the cooling water
- [ ] Find out why she smokes when cold
- [ ] Grease in the stern tube

Her plates are iron and riveted, 5 mm when new. We measured 4.1 at the worst place, behind the engine. [[Marga]] wants to see the report before the season.

#boats/tante-cor
`),
  draft('Boats/Juno', 64, 1, `---
tags:
  - boats
  - work
owner: "[[Hanneke]]"
built: 1958
due: ${dayFromNow(24)}
price: 2400
---

Mahogany launch of [[Hanneke]]. She wants to see her face in the deck. Eight coats of [[Varnish]], and the first four are on.

## Coats

- [x] 1, half thinned
- [x] 2, a quarter thinned
- [x] 3
- [x] 4, runs at the stem, sanded out
- [ ] 5
- [ ] 6
- [ ] 7, wet sanding before it, 400
- [ ] 8, on a day without wind and without [[Farid]] grinding

> [!tip] Dust
> Wet the floor an hour before. Wear the old raincoat, not the wool jumper.

The chrome comes back from the plater in two weeks. The rub rail has a soft end of 30 cm: a [[Scarf joint]] of 1:12, because everybody will look at it.
`),
  draft('Boats/Launch day', 40, 5, `---
tags:
  - refit
launch: ${launch}
---

[[Marga]] has the crane until noon. High water does not matter here, wind does: above force 4 we wait.

## The night before

- [ ] Slings, and carpet for under them
- [ ] Two pumps, and try both
- [ ] Cooking for eight, [[Pea soup]] and [[Rye bread]]

## The first night

She stays in the slings with the weight half off. New larch takes up water for about a day; [[Moisture in wood]] says why. If the pump runs less than one minute in ten by morning, she can go to her berth.

> [!danger] Do not
> Do not push anything into the seam because it leaks. The wood needs that room.
`),
  draft('Boats/Refit plan', 90, 2, `---
tags:
  - refit
launch: ${launch}
---

The drawing of it is in [[Refit plan.canvas]]. The order matters more than the dates.

1. **Wood in.** Larch rests in the shed until it is at 16 %.
2. **Frames**, two mornings with the steam box. [[Steaming frames]]
3. **Garboards**: pattern, scarf, dry fit, bed, rivet. A week each.
4. **Keel**: scrape, [[Red lead]], two coats.
5. **Paint**, once the shed is swept and nobody saws.
6. [[Launch day]]

What still has to be bought:

![[Shopping list]]

#boats/zwaluw
`),
  draft('Boats/Shopping list', 60, 1, `## Wood

- [x] Larch, 2 planks, 5 m × 22 cm × 20 mm, no heart
- [x] Oak for frames, green, 25 × 18 mm, 8 lengths
- [ ] A bit more oak, I always break two

## Fastenings

- [x] Copper nails, 50 mm, 2 kg
- [ ] Roves to match, ask [[Wim]] for his tin
- [ ] Bronze screws, 5 × 40

## Paint

- [ ] Linseed oil paint, white, 2.5 l
- [ ] [[Red lead]], what is left in the shed is enough for one coat
- [ ] Turpentine
- [ ] Brushes that keep their hair
`),
  draft('Boats/Money', 88, 4, `## Zwaluw

| What | Planned | Spent |
| --- | ---: | ---: |
| Larch and oak | 640 | 585 |
| Fastenings | 180 | 122 |
| Paint | 210 | 0 |
| Crane, twice | 300 | 150 |
| Mainsail | 0 | 0 |

The sail is 0 as long as [[Ilse]] says so.

## Tante Cor

Half of everything, [[Farid]] keeps the receipts in a biscuit tin. Oil 34, impeller 41, hose 18.

## In

[[Juno]] pays for the wood. Half is paid, half when she shines.
`),
];
