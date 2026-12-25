import { type Draft, draft } from './draft';
import { dayFromNow, formatDate, dateOf } from './words';

const daily = (ago: number, text: string): Draft => {
  const day = dayFromNow(-ago);
  const link = (own: number) => `[[${dayFromNow(-own)}]]`;
  return draft(`Daily/${day}`, ago, ago, `---
tags:
  - daily
---

# ${formatDate(dateOf(day), 'dddd D MMMM')}

${text.trim().replace(/\{(\d+)\}/g, (_, own) => link(Number(own)))}
`);
};

/** What happened, day by day, up to today. */
export const DAILY: readonly Draft[] = [
  daily(0, `
Coffee, stove, [[Sharpening]]. The larch says 17 %, one more percent to go.

- [x] Turn the planks of [[Zwaluw]]
- [ ] Call [[Marga]] about the crane
- [ ] Coat 5 on [[Juno]], if [[Farid]] does not grind
- [ ] Feed the [[Sourdough starter]]

## Notes

Dry fit of the port garboard. It touches along the whole keel, but for a hand's width at station 3. A pencil line shows light through it: one shaving, not two.
`),
  daily(1, `
Coat 4 on [[Juno]]. It ran at the stem, because I went back to it. *You never go back to it.*

- [x] Picture for [[Hanneke]]
- [x] Order bronze screws
- [ ] Answer the museum yard, [[Questions for the museum yard]]

[[Wim]] came by with roves in his pocket, "to see whether they fit". They fit.
`),
  daily(2, `
Course: balance of [[Stability]] again, with the boat of somebody else. [[Tijmen]] drew the whole curve in one line, from memory.

- [x] Homework: KG of [[Zwaluw]], see [[Centre of gravity]]
- [x] Sand coat 3

Bread in the evening. [[Rye bread]] with 50 g less water, better.
`),
  daily(3, `
[[Tante Cor]] smokes. Farid says it is the ring, I say it is the cold. We bet a cake.

- [x] Oil and filter
- [x] Read Book 5 of [[The Odyssey]] again

He pegged his raft. No rivets on that island.
`),
  daily(4, `
Rain on the roof all day. Sums: [[Money]] looks better than I thought, because I forgot the crane.

- [x] Pay the wood
- [x] Sort the [[Copper rivets|copper nails]]
`),
  daily(6, `
Practised the [[Scarf joint]] on scrap, three times. The third one held my weight. Bread was sour.

- [x] New blade for the block plane
- [x] Fridge for the dough, not the shed
`),
  daily(8, `
Swept the shed with [[Farid]]. Found the bevel gauge, two tens and a sandwich from the time before us.

- [x] Give back the heat gun
- [ ] Shelf for the varnish, see [[Ideas]]
`),
  daily(9, `
The steam box leaks where the lid meets it. A towel fixes it, a wet towel fixes it better. Oak for [[Steaming frames]] is in the water.

- [x] Oak in the ditch, with a stone on it
- [x] Ask Wim which morning suits him
`),
  daily(13, `
Finished a chapter of [[Moby-Dick]] while the glue dried. Nothing else dried.

- [x] Update the [[Reading list]]
`),
  daily(16, `
The planks came. Five metres does not go around the corner of the shed. It does when you lift it over the fence with four people and [[Marga]] looks the other way.

- [x] Larch in, on sticks, weight on top
- [x] Oak in
`),
  daily(20, `
[[Ilse]] for dinner, [[Pea soup]]. She looked at the mainsail and said nothing for a while. Then: "It can be saved." She said the same about my curtains.
`),
  daily(27, `
Garboards off. Behind the starboard one a coin of 1964, on the keel, under the plank. Put there on purpose, says [[Wim]]. He would not say by whom.

- [x] Take pictures
- [x] Put the coin somewhere safe
- [ ] Remember where. It goes back in.
`),
];

/** Where it begins, and the templates. */
export const START_NOTES: readonly Draft[] = [
  draft('Home', 400, 2, `What I am working on, and where the rest is.

> [!todo] This month
> - [ ] Frames 7 to 11 in, see [[Refit plan]]
> - [ ] [[Juno]] back to [[Hanneke]]
> - [ ] Four [[Exam questions]] that are still open

- **Boats**: [[Zwaluw]], [[Tante Cor]], [[Juno]], and what a [[Folkboat]] is
- **Shed**: [[Scarf joint]], [[Steaming frames]], [[Copper rivets]], [[Caulking]], [[Varnish]], [[Sharpening]]
- **Course**: [[Evening course]]
- **Table**: [[Pea soup]], [[Rye bread]], [[Smoked mackerel]]
- **Shelf**: [[Reading list]]

Today is [[${dayFromNow(0)}]].
`),
  draft('Templates/Daily note', 400, 300, `---
tags:
  - daily
---

# {{date:dddd D MMMM}}

- [ ] 

## Notes

`),
  draft('Templates/Boat', 390, 300, `---
tags:
  - boats
owner:
built:
length:
status: in the shed
---

First seen on {{date}}.

## What is wrong with her

## To do

- [ ] Empty her
- [ ] Measure the moisture, see [[Moisture in wood]]

## Numbers

| What | Value |
| --- | ---: |
| Length | |
| Beam | |
| Weight | |
`),
  draft('Templates/Book', 380, 300, `---
tags:
  - book
author:
rating:
status: reading
---

Started on {{date:D MMMM YYYY}}.

## Worth keeping

## Still thinking about

`),
  draft('Templates/Recipe', 370, 300, `---
tags:
  - recipe
serves:
time:
---

- 

1. 

Next time: 
`),
  draft('Templates/Visit', 360, 300, `## Visit, {{date:D MMMM}} at {{time}}

Who was there:

What they said:

- [ ] Send a message
`),
];
