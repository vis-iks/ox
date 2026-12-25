import { type Draft, draft } from './draft';
import { dayFromNow } from './words';

/** People, books and the kitchen. */
export const LIFE: readonly Draft[] = [
  draft('People/Wim', 400, 11, `---
tags:
  - people
phone: +31 6 555 0112
birthday: 11 March
---

Built boats for fifty years and stopped, he says. Comes by on most mornings to see whether I am holding the chisel right. He knew [[Zwaluw]] when she was new.

What he says, so that I do not forget it:

- "Measure from the thing, not from the drawing."
- "If you have to force it, it is telling you something."
- About epoxy: nothing. He leaves the room.

He eats everything except coriander. Likes [[Rye bread]] with too much butter.

## To ask him

- [ ] Whether the stem of [[Juno]] was always this shape
- [ ] For his tin of roves
- [ ] How his father bent frames before there was a steam box
`),
  draft('People/Farid', 390, 8, `---
tags:
  - people
phone: +31 6 555 0127
birthday: 2 September
---

Has the shed next to mine, for engines. We own [[Tante Cor]] together. Can hear from the quay which cylinder it is, on a boat with one cylinder.

- Holds the dolly when I set [[Copper rivets]]. In return I paint what he welds.
- Grinds when I varnish. We have talked about it.
- His mother's lentil soup is better than my [[Pea soup]], and I have said so in writing.
`),
  draft('People/Ilse', 390, 26, `---
tags:
  - people
phone: +31 6 555 0139
birthday: 30 October
---

My sister. Makes sails, and curtains for people who pay better.

The mainsail of [[Zwaluw]] is at her loft. The cloth is good, the stitching is not: all seams a second time, and new corners.

- [ ] Bring her the old jib as a pattern
- [ ] Give back the good scissors **before** she notices

Reads faster than I do. We read [[The Odyssey]] at the same time and she finished it in a week.
`),
  draft('People/Hanneke', 64, 7, `---
tags:
  - people
  - work
phone: +31 6 555 0143
email: hanneke@juno.example
---

Owner of [[Juno]]. The boat was her father's; there is a photo of him standing on the deck in his socks, so that is how we walk on it.

- Wants a message with a picture every week. She frames them.
- Does not want: a new steering wheel, a radio, advice about radios.
- Pays on the day.
`),
  draft('People/Marga', 380, 17, `---
tags:
  - people
aliases:
  - the harbour master
phone: +31 6 555 0151
---

Harbour master. Runs the crane, the calendar and the rules.

- Wants to see the plate thickness of [[Tante Cor]] on paper.
- Crane: ask four weeks ahead and bring the weight. For [[Zwaluw]] that is 1930 kg and she will want to add ten percent.
- Knows what paint is allowed, see [[Red lead]].
`),
  draft('Reading/Reading list', 350, 13, `## Now

- [[The Odyssey]], for the second time and slower
- [[Moby-Dick]], a chapter when the glue has to dry

## Done

- [[The Shipwright's Year]]

## Next

- Something without water in it
- [[Rope and Weather]], from [[Ilse]]

#reading
`),
  draft('Reading/The Odyssey', 120, 3, `---
tags:
  - book
author: Homer
rating: 5
status: reading
---

Second time. The first time I read it for the monsters. Now I read it for Book 5, where he builds a boat.

## The raft

He gets an axe, an adze and drills from Calypso, and twenty trees that have stood dead for a long time, *so they would float light*. Somebody knew about [[Moisture in wood]].

What he does, in order:

1. Fells twenty, trims them, planes them to a line
2. Bores them all and fits them to each other
3. Pegs and joints them, wide in the beam like a ship made by a good builder
4. Decks, a mast with a yard, a steering oar, and willow along the sides against the waves
5. Leaves on the fifth day

> [!question] Four days?
> Alone, for twenty trees. I needed four days for one garboard. [[Wim]] says that Homer had a deadline.

## Still thinking about

- He never names the wood of the oar.
- Everybody he meets first gives him food and then asks who he is. That is the right order. See [[Pea soup]].

#reading/homer
`),
  draft('Reading/Moby-Dick', 200, 21, `---
tags:
  - book
written: 1851
rating: 4
status: reading
---

Chapter 60, "The Line", is about a rope. Three pages about how it lies in the tub, and then you understand that everybody in the boat sits inside the loop.

- The chapter on the carpenter: he pulls teeth, makes a leg and a coffin, and thinks nothing of it.
- They caulk the coffin and use it as a life buoy. My favourite use of [[Caulking]] in a book.

I skip nothing this time, not even the kinds of whales. #reading
`),
  draft("Reading/The Shipwright's Year", 320, 180, `---
tags:
  - book
author: M. Terpstra
rating: 5
status: done
finished: ${dayFromNow(-181)}
---

A yard in twelve chapters, one for each month. Found it on the shelf of the harbour library with half of the pages still uncut.

- Plank in the dry months, paint in the soft ones, and repair the shed when it rains.
- His table with slopes for the [[Scarf joint]] is the one I use.
- On [[Steaming frames]]: "An hour for the inch and a prayer for the knots."
- He sharpens *after* work, so that the next day begins well. I tried it for a week. See [[Sharpening]].
`),
  draft('Kitchen/Pea soup', 340, 19, `---
tags:
  - recipe
serves: 8
time: 3 hours
---

For cold sheds and launch days. The spoon has to stand up by itself.

- 500 g split peas
- A pork shank, or a smoked onion and a bay leaf more
- 2 leeks, 1 celeriac, 3 carrots, 4 potatoes
- Smoked sausage, at the end
- Celery leaves, more than you think

1. Peas and shank in 3 l of cold water. Skim. An hour, low.
2. Vegetables in cubes. Another hour. Stir, or it burns, and then it always tastes of that.
3. Meat from the bone and back in the pan.
4. Leave it for a night. Sausage in, warm slowly.

With [[Rye bread]] and mustard. For [[Farid]]: the onion, not the shank, and a second pan.
`),
  draft('Kitchen/Rye bread', 330, 6, `---
tags:
  - recipe
serves: 1 loaf
time: 26 hours
---

Two hours of work, a day of waiting. Like [[Linseed oil paint]].

| What | Grams |
| --- | ---: |
| Coarse rye flour | 600 |
| Cracked rye, soaked | 200 |
| [[Sourdough starter]] | 150 |
| Water | 550 |
| Salt | 14 |

1. Mix in the evening. It is a paste, not a dough.
2. In the tin, smooth with a wet hand. Overnight at 20 degrees.
3. 100 minutes at 160 degrees, lid on.
4. ==Do not cut it before the next day.==

Last time it was sour: the shed was at 25 degrees. In the fridge from now on.
`),
  draft('Kitchen/Sourdough starter', 325, 40, `Lives in the jar behind the varnish. Feed on the days that I bake, half flour and half water, as much as there is.

> [!success]- When it was dead and then was not
> Two weeks at sea without me. Grey water on top, smelled of paint. Poured the water off, took one spoon from the bottom, fed it three days in a row. Back.

Used in [[Rye bread]]. [[Ilse]] has a jar of the same one, for when I forget.
`),
  draft('Kitchen/Smoked mackerel', 150, 100, `---
tags:
  - recipe
serves: 4
time: 2 hours
---

The steam box of [[Steaming frames]], without the steam.

- Brine: 80 g of salt to a litre, one hour. Dry them until the skin is sticky.
- Beech or alder. **Never larch**, it tastes the way [[Red lead]] looks.
- Half an hour at 60 degrees, half an hour at 85.

Flake what is left, with butter and lemon, on [[Rye bread]].
`),
];
