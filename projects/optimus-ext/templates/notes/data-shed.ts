import { type Draft, draft } from './draft';

/** How things are done in the shed: what the hands know, written down. */
export const SHED: readonly Draft[] = [
  draft('Shed/Scarf joint', 300, 6, `---
tags:
  - wood
  - technique
aliases:
  - scarf
  - scarfs
---

Two planks become one when the slope is long enough. The rule is the length of the slope over the thickness of the plank.

![[Scarf joint.svg]]

| Where | Slope |
| --- | --- |
| Planks under water | 1:8 |
| Mast, boom | 1:12 |
| Where people look | 1:12 |

A garboard of 20 mm on [[Zwaluw]] gets a slope of 160 mm.

## How

1. Clamp both ends on top of each other, set back by the length of the slope.
2. Plane them as one staircase until the steps are gone. The glue lines of the plywood below show whether it is straight.
3. Dry fit. Hold a lamp behind it.
4. Glue thin, wait ten minutes, glue again. Clamp *gently*: a dry joint is a broken joint.

> [!tip] The feather edge
> It breaks off. Leave it 1 mm thick and plane it away when the glue is hard.

The plane has to be as sharp as it gets, see [[Sharpening]].
`),
  draft('Shed/Steaming frames', 280, 9, `---
tags:
  - wood
  - technique
---

Oak bends when it is hot and wet, and it remembers. An hour in the box for every 25 mm, and then you have fifteen seconds.

## The box

Four boards, a wallpaper steamer and a rag in the end. Lay the oak on dowels so the steam gets under it.

## The dance

1. Clamps open, everybody in place. Gloves.
2. Out of the box, over the knee, *more than the shape*, because it springs back.
3. Foot on the end, push it in from the keel up. Clamp at every plank.
4. Nobody talks until the last clamp.

> [!failure] What went wrong the first time
> Kiln-dried oak. It broke like a biscuit. It has to be green, or soaked for three days. See [[Moisture in wood]].

[[Wim]] does it with his eyes closed. I want to do frames 7 to 11 of [[Zwaluw]] with him, not after him.
`),
  draft('Shed/Copper rivets', 270, 30, `---
tags:
  - technique
aliases:
  - riveting
---

A square nail, a hole that is a little too small, and a rove: a cup of copper that is driven over the point.

![[Rivet.svg]]

1. Drill. For a nail of 3.5 mm a hole of 3.2.
2. Drive the nail, head just under the wood.
3. One person holds the dolly against the head. The other sets the rove, *hollow side down*.
4. Cut the nail at 2 mm above the rove.
5. Many light taps around the edge. A hard blow bends the nail inside the wood, where you will not see it.

It takes two people who like each other. For the garboards that is [[Farid]] and me, 140 rivets a side.

> [!question] How do you know it is tight?
> By ear. The tick gets shorter and higher. Then stop.
`),
  draft('Shed/Caulking', 260, 210, `---
tags:
  - technique
---

Cotton in the seam, then something soft over it. On a clinker boat only the garboard is caulked, against the keel; the other planks hold each other.

- Roll the cotton between your hands, do not twist it.
- The iron opens nothing. If it does not go in, the seam is too tight, and then it does not need it.
- Paint the seam before the cotton goes in, or it drinks the oil out of the putty.

Too much is worse than too little. Dry cotton swells as well, and a plank pushed off its rivets costs more than a wet foot. That is what happened to [[Zwaluw]], with something from a tube.
`),
  draft('Shed/Varnish', 250, 2, `---
tags:
  - technique
  - paint
---

Eight thin coats. Not four thick ones.

| Coat | Thinner | Sand with |
| --- | ---: | --- |
| 1 | 50 % | 180 |
| 2 | 25 % | 240 |
| 3 to 6 | 5 % | 320 |
| 7 and 8 | 0 | 400, wet |

- Between 15 and 22 degrees, and falling light is fine but falling temperature is not: dew.
- Pour what you need in a jar. What was in the jar never goes back in the tin.
- Tip off with the brush almost flat, towards the wet edge.

On [[Juno]] I am at coat 4.

> [!warning] Rags
> Oily rags catch fire by themselves. In water, with the lid on, outside. The same goes for [[Linseed oil paint]].
`),
  draft('Shed/Linseed oil paint', 244, 70, `---
tags:
  - paint
---

Slow, cheap, and it moves with the wood. It does not peel, it chalks, and then you wipe it and paint once more.

- Three coats, each so thin that it looks like too little.
- A day to dry when it is warm, three when it is not.
- Under water it is not enough alone: first [[Red lead]] on iron, and primer on the garboards.

Rags in water. See the warning at [[Varnish]].
`),
  draft('Shed/Red lead', 230, 15, `---
tags:
  - paint
  - keel
---

For iron, and for iron only. The old tin in the shed came with the shed.

> [!danger] It is lead
> Gloves, a real mask, no sanding, ever. Scrape wet and keep what comes off in a bag for the depot. Wash before eating, also when it is only a biscuit.

For the keel of [[Zwaluw]]: scrape to bright metal, wipe, first coat within the hour. Iron starts to rust while you look for the brush.

[[Marga]] knows what may and may not be used in the harbour. #question whether this is still allowed under water: ask her.
`),
  draft('Shed/Moisture in wood', 220, 33, `---
tags:
  - wood
---

Wood is never dry, it only agrees with the air around it.

| State | Moisture |
| --- | ---: |
| Just sawn | 60 % and more |
| All pores empty | 28 % |
| Under a roof, outside | 16 % |
| In a heated room | 9 % |

Below 28 % it shrinks, across the grain and hardly along it. For a plank of 220 mm wide, larch, from 16 % to 26 %:

\`\`\`python
width = 220          # mm
swell = 0.0024       # per percent, larch, flat sawn
print(width * swell * (26 - 16))   # 5.3 mm
\`\`\`

Five millimetres is a lot of push. That is why the first night is spent in the slings: [[Launch day#The first night]].

The meter is in the drawer with the pencils. It lies in the end grain, so measure in the middle.
`),
  draft('Shed/Sharpening', 210, 44, `---
tags:
  - technique
---

1. The back flat, once in its life.
2. 1000 until there is a burr along the whole edge.
3. 6000, ten strokes.
4. Leather, ten strokes, pull only.

Test it on end grain of pine. If it shines you can stop. If it crumbles go back to 2.

Five minutes every morning, before the stove is warm. It is the only thing I learned from [[Wim]] on the first day.
`),
  draft('Shed/Tools to give back', 58, 12, `- [ ] The long clamps, to [[Farid]]
- [ ] Slick, 80 mm, to [[Wim]]. He has not asked. He has looked.
- [x] The heat gun, to [[Marga]]
- [ ] Bevel gauge. Whose is it?
`),
];
