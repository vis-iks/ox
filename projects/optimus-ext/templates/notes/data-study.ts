import { type Draft, draft } from './draft';
import { dayFromNow } from './words';

/** The evening course, and what does not fit anywhere yet. */
export const STUDY: readonly Draft[] = [
  draft('Study/Evening course', 110, 2, `---
tags:
  - study
exam: ${dayFromNow(47)}
---

Small craft design, ten evenings in the old school behind the harbour. [[Tijmen]] teaches it, with chalk.

- [x] 1 [[Displacement]]
- [x] 2 [[Simpson's rule]]
- [x] 3 [[Stability]]
- [x] 4 [[Centre of gravity]]
- [ ] 5 Resistance and hull speed
- [ ] 6 Balance of the sails
- [ ] 7 [[Tides]], because somebody asked

The exam is one boat, from drawing to numbers. I take [[Zwaluw]]. The questions I keep getting wrong are in [[Exam questions]].
`),
  draft('Study/Stability', 74, 4, `---
tags:
  - study
aliases:
  - GM
  - metacentric height
---

A boat that leans pushes its centre of buoyancy to the low side. Where the push goes up through the middle line is **M**. As long as M is above G she comes back.

![[Midship section.svg]]

- **K** keel, **B** buoyancy, **G** [[Centre of gravity]], **M** metacentre
- GM = KB + BM − KG
- BM = I / V, with V from [[Displacement]]

For [[Zwaluw]], afloat and empty:

| | m |
| --- | ---: |
| KB | 0.82 |
| BM | 0.79 |
| KG | 0.74 |
| **GM** | **0.87** |

> [!abstract] In words
> *Wide* helps at first, *deep and heavy* helps when it matters. A folkboat has the second.

The keel does the work: see [[Centre of gravity#With and without the keel]].
`),
  draft('Study/Centre of gravity', 66, 23, `---
tags:
  - study
---

Weigh everything and measure how high it is. Then it is only a shopping list.

## With and without the keel

| Part | kg | Height | kg × m |
| --- | ---: | ---: | ---: |
| Iron keel | 1000 | 0.35 | 350 |
| Hull | 640 | 0.95 | 608 |
| Mast and rig | 90 | 4.10 | 369 |
| Gear | 200 | 0.55 | 110 |
| **All** | **1930** | **0.74** | **1437** |

Without the keel it is 1.17 m. That is the whole reason for iron.

Moving the anchor from the bow to the bilge does more than a week of worrying. #boats/zwaluw
`),
  draft('Study/Displacement', 104, 50, `---
tags:
  - study
---

A boat weighs what the water weighs that it pushes away. In fresh water she lies a little deeper than at sea.

- Fresh 1000 kg/m³, salt 1025
- [[Zwaluw]]: 1930 kg, so 1.93 m³ here and 1.88 at sea
- On her waterline of 9.3 m² that is 5 mm. Nobody will see it. I will.

The volume comes from the drawing with [[Simpson's rule]].
`),
  draft("Study/Simpson's rule", 96, 51, `---
tags:
  - study
---

The area under a curve from a few measurements: an odd number of them, at equal distances.

A = h / 3 × (y₀ + 4y₁ + 2y₂ + 4y₃ + y₄)

\`\`\`python
def simpson(h, y):
    assert len(y) % 2 == 1
    return h / 3 * (y[0] + 4 * sum(y[1:-1:2]) + 2 * sum(y[2:-1:2]) + y[-1])

# half areas of the stations of Zwaluw, m2
print(2 * simpson(1.5, [0, 0.21, 0.42, 0.19, 0]))   # 2.44
\`\`\`

2.44 is too much, it has to be 1.93. I measured outside the planks. See [[Exam questions]].
`),
  draft('Study/Tides', 30, 18, `---
tags:
  - study
---

There is none in our harbour, and past the lock there is.

The rule of twelfths, for how much it rises in each hour:

| Hour | Part |
| ---: | --- |
| 1 | 1/12 |
| 2 | 2/12 |
| 3 | 3/12 |
| 4 | 3/12 |
| 5 | 2/12 |
| 6 | 1/12 |

So half of the water comes in the two hours in the middle. That is when you want to be going the same way.

At [[Spring tide]] the same rule, more water.
`),
  draft('Study/Exam questions', 45, 2, `---
tags:
  - study
  - question
---

- [ ] Why do you measure *inside* the planks for [[Displacement]], and outside for drag?
- [x] What happens to GM when you fill the water tank halfway? *It gets less, the water runs to the low side*
- [ ] Draw the curve of [[Stability]] to 120 degrees, by hand
- [ ] [[Simpson's rule]] with an even number of stations. **You cannot. Say so.**

> [!example]- One to practise
> A barge of 12 × 3 m, straight sides, draws 0.60 m. How much does she weigh in fresh water? And how much deeper does she lie with 1800 kg of peat?
>
> 21 600 kg. 5 cm.
`),
  draft('Inbox/Ideas', 200, 14, `- A cradle on wheels, so that two people can move [[Zwaluw]]
- Sell half of [[Tante Cor]] to a third person, and own a third each? [[Farid]] is thinking about it, which means no
- A shelf for the varnish that is *not* above the sourdough
- Write down what [[Wim]] knows. Ask whether I may record it
- Course on [[Splicing]] at the museum yard
`),
  draft('Inbox/Questions for the museum yard', 33, 29, `They have a folkboat with her number three below mine.

1. Are her garboards original, and which wood?
2. How far apart are the rivets at the keel? I have 70 mm and I think it was 60.
3. May I take a rubbing of the stem? See [[Lines of Zwaluw.svg]].

Mail them, or go there with [[Ilse]] and a cake.
`),
  draft('Inbox/Untangled', 21, 21, `Thoughts from the train, to file later.

Every job in the shed has three parts: getting to it, doing it, and putting back what you took off to get to it. I only ever plan the middle one.

Riveting goes faster with music, Steaming frames does not.
`),
];
