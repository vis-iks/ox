# Feature request: BookingCard

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `Card` and `Timeline`, but nothing for a reservation: from here to there or from day to day,
with the code one needs at the desk. Every booking, travel and business-trip app draws its own ticket, and
trips over the same things: a flight that lands tomorrow, two clocks, a hotel that is booked by the day and
a table that has no end.

## Who needs it

Travel and trip planners, business travel and expenses, hotels and rentals, event tickets, appointments at a
clinic or a garage, a customer's reservations in a CRM.

## API

`<p-booking-card>` here is `<ox-booking-card>` (class `OxBookingCard`, `optimus-ext/booking-card`).

| Input | Type | Default | What |
|---|---|---|---|
| `booking` | `BookingCardData` | required | `kind`, `title`, `by`, `from`, `to`, `duration`, `state`, `code`, `facts`, `price`, `notice`, `files` |
| `openable` | `boolean` | `false` | The title is a button (`onOpen`) |
| `showBooked` | `boolean` | `false` | Says *Booked* too; without it only what needs attention has a word |
| `locale` | `string` | the browser's | The language of the days |
| `iconTemplate` | `TemplateRef` | the slot | Draws the icon |

| Output | Type | What |
|---|---|---|
| `onOpen` | `MouseEvent` | The title was pressed |
| `onCopy` | `boolean` | After a copy of the code: whether it reached the clipboard |

**Slots:** `oxBookingCardIcon` (a logo in place of the icon), `[oxBookingCardActions]` (buttons in the head), and
the content, which comes below it all.

A flight shows its times large with the days under them; a room and a car the days with the times under them.
Times are text in the time of the place, so nothing is converted; the duration is given, because the clocks at
both ends may differ.

**Pass-through sections:** `host`, `root`, `head`, `icon`, `names`, `title`, `by`, `state`, `body`, `end`,
`label`, `main`, `place`, `detail`, `way`, `line`, `notice`, `foot`, `facts`, `fact`, `code`, `price`, `files`.

## Accessibility

- The card is a group named after its title.
- `+1` is hidden from screen readers and read as "1 days later" (key `oxBookingCardDaysLater` in `translation.aria`).
- The copy button is named after the code, and its name becomes "Copied" when it is done.
- The state is a word in a `p-tag`; a cancelled booking is struck through as well.
- Facts are a description list, the files a list with a name.

## Presets

Aura, Lara, Nora and Material, light and dark, through `oxbookingcard.*`.

## Demo

- `demos/booking-card.ts`: a flight, a hotel, a table, one on hold, and one with a logo and buttons.
- Unit tests in headless Chromium: `booking-card.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should a barcode be part of it? `ox-qr-code` in the content does it now.
