# Feature request: AmountSplit

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has `InputNumber`, but nothing that divides a number. Splitting a bill, a commission or a cost
over departments is the same form every time: who is in, evenly, by shares or in exact amounts, and what
is still left. The arithmetic goes wrong as often as the form: 100 divided by three is not three times 33.33.

## Who needs it

Expenses shared by a group, invoices over cost centres, commissions between sellers, hours over projects,
gifts and donations given together.

## API

`<p-amount-split>` here is `<ox-amount-split>` (class `OxAmountSplit`, `optimus-ext/amount-split`). A form
control: its value is an `AmountSplit`, `{ way, parts }`, which says how it is divided and not the amounts,
so a new amount divides itself again.

| Input | Type | Default | What |
|---|---|---|---|
| `amount` | `number` | required | What is divided |
| `parties` | `SplitParty[]` | required | Who can take a part: `{ id, name }` |
| `currency` | `string` | `'EUR'` | The currency; it says how many decimals there are |
| `locale` | `string` | the browser's | The language of the amounts |
| `offered` | `SplitWay[]` | all three | `even`, `shares`, `amounts`; with one there is no choice to make |
| `ariaLabel` | `string` | translation | The name of the list |
| `partyTemplate` | `TemplateRef` | the slot | Draws who takes a part |

| Output | Type | What |
|---|---|---|
| `onChange` | `{ value, left }` | The viewer changed the split; `left` is what is not divided yet |

**Slot:** `oxAmountSplitParty` (`$implicit`, `included`).

**Functions:** `splitAmount` (to the cent, always adding up), `splitLeft`, `splitAs`, and `settleUp`, which
turns what everybody owes or is owed into as few payments as it can.

**Pass-through sections:** `host`, `root`, `ways`, `list`, `row`, `name`, `field`, `part`, `foot`.

## Accessibility

- The ways are a `p-selectbutton` with a name; the people are a list with a checkbox and a label each.
- Every number field is named after who it is for: "Shares of Ada", "Amount of Ada".
- What is left is a status, so it is read when it changes, and it is a sentence as well as a colour.

## Presets

Aura, Lara, Nora and Material, light and dark: the fields are Optimus's own, the rest is `oxamountsplit.*`.

## Demo

- `demos/amount-split.ts`: a bill, a commission by shares with a job under each name, and who pays whom.
- Unit tests in headless Chromium: `amount-split.test.ts`.

## Open questions for the maintainers

1. Are new components welcome, and should this be an issue first, a discussion or an RFC?
2. Should percentages be a fourth way? Shares of 100 do the same.
