# Feature request: JourneyCard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

The result of a journey search is a list of options that each say a lot in little room: times with delays, the
time it takes, the lines, transfers, platform, crowding, price. Optimus has the box (`Card`, `Panel`) but not
the content, nor a card that is itself the choice.

## Who needs it

Journey planners, travel booking, event pages with "how to get here".

## API

`<p-journey-card>` here is `<ox-journey-card>` (class `OxJourneyCard`, `optimus-ext/journey-card`).

| Input | Type | Default | What |
|---|---|---|---|
| `journey` | `JourneyCardData` | required | `departure`, `arrival`, `durationMin`, `transfers`, `legs`, and `platform`, `plannedPlatform`, `crowding`, `fare`, `notice`, `cancelled` |
| `selectable` | `boolean` | `false` | The card is a button |
| `selected` | `boolean` | `false` | A ring in the primary colour |
| `href` | `string \| null` | `null` | The card is a link |

**Outputs:** `onSelect` (the mouse event).
**Content:** what is projected comes below the rest.
**Pass-through sections:** `host`, `root`, `box`, `head`, `times`, `arrow`, `duration`, `legs`, `separator`, `meta`, `fare`, `notice`, `off`.
**Tokens:** `oxjourneycard.*`. The chosen card has a ring and no highlight ground, since the lines and delays on it keep their own colours.
**Translation:** `oxJourneyCardDirect`, `oxJourneyCardTransfer`, `oxJourneyCardTransfers` (`{count}`), `oxJourneyCardCancelled`, and those of `transit-line`.

## Accessibility

- A `button` with `aria-pressed`, or a link with `aria-current` for the selected one. Its name is its content: "08:18, 4 minutes late, to 09:21, 2 minutes late, 1 h 3 min, Metro E, …".
- Focus is the focus ring of the preset around the whole card.

## Presets

Aura, Lara, Nora and Material, light and dark, through the tokens above.

## Demo

- `demos/journey-card.ts`; tests: `journey-card.test.ts`.

## Open questions for the maintainers

1. A list of cards is a set of toggle buttons here. Should there be a group around them with one tab stop, as `SelectButton` has?
