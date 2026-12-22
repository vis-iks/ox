# Feature request: FilterBuilder

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

An advanced filter: rows of *field, operator, value* joined by All or Any, with a nested group.
Optimus has `DataTable` column filters (one field at a time, no OR across fields) and inputs, but
no way to build a rule set. The operators depend on the field's type (text, number, date, one of a
list), and a date or a number between two values takes two boxes.

## Who needs it

The template's list pages: the issue tracker, the data grid and the maps' attribute table all
filter with one `Query` tree that a filter bar types and this component edits.

## API

`<p-filterbuilder>` here is `<ox-filter-builder>` (class `OxFilterBuilder<T>`, `optimus-ext/filter-builder`). It edits a draft and sets `query` on *Apply*.

| Input | Type | Default | What |
|---|---|---|---|
| `query` | `Query` | empty | The applied query (two-way, `queryChange`); the draft follows it when it changes from outside |
| `fields` | `{ key, label, type: 'text' \| 'number' \| 'date' \| 'enum', options?, value }[]` | `[]` | What can be filtered |
| `texts` | `Partial<Record<FilterBuilderTextKey, string>>` | `{}` | Replaces any word (35 of them, operators included) |
| `dateFormat` | `string` | `'yy-mm-dd'` | The date box's pattern; values are `yyyy-mm-dd` |
| `firstDayOfWeek` | `number` | `1` | |

*Apply* drops rows without a value. A query's root is always an AND group, so "match any" is one
OR group inside it, shown as the root's *Any*. A nested group goes one level down.

**The query model** moves with it, as its own entry, `optimus-ext/query`: `Query`,
`parseQuery` and `formatQuery` (the text syntax `status:open -label:x "two words"`), `matchesQuery`
and `filterRows`, `FILTER_OPERATORS` and `operatorArity`. Pure functions, no Angular. The server
has the same parser (shared test vectors).

**Pass-through sections:** `host`, `root`, `group`, `join`, `joinLabel`, `joinButtons`, `row`,
`field`, `operator`, `value`, `input`, `remove`, `empty`, `add`, `addButton`, `footer`, `dirty`,
`clear`, `apply`.
**Tokens:** `oxfilterbuilder.*` (`root`, `group`, `nested`, `row`, `label`, `footer`, `dirty`).
**Translation:** `aria.oxFilterBuilder{Group,Condition,Field,Operator,Value,RangeFrom,RangeTo,RemoveCondition,RemoveGroup}`
(`{index}` in `Condition`), and top level `oxFilterBuilder{Match,All,Any,AnyText,ValuePlaceholder,AddCondition,AddGroup,NoConditions,Unapplied,Clear,Apply}`
and `oxFilterBuilderOp{Is,IsNot,Contains,NotContains,Equals,NotEquals,StartsWith,EndsWith,Lt,Lte,Gt,Gte,Between,On,Before,After,Today,Last7,ThisMonth,Blank,NotBlank}`.

Built from `p-select`, `p-selectbutton`, `p-datepicker`, `p-inputnumber`, `pInputText` and `p-button`.
Below 40rem a row puts the value under the field and the operator.

## Accessibility

- Each group and each row is a named `group` (*Condition group*, *Condition 3*).
- Every control names itself (*Field*, *Operator*, *Value*, or *From* and *To* for a range).
- *Changes not applied* is a polite status.

## Demo

- The template's Widget Lab: `/widgets/components/filter-builder`.
- 8 component tests and 4 draft tests in headless Chromium: `filter-builder.test.ts`, `filter-builder-draft.test.ts`.

## Open questions for the maintainers

1. Is the query model (parser, evaluator) Optimus's to own, or should the component take a plain
   rule tree and leave the text syntax to the app?
2. Apply on a button, or live as you type? The template keeps both: the bar is live, the builder applies.
3. More than one level of nesting.
