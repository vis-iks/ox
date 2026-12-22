# Feature request: PropertyList

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Every record page (a contact, a deployment, an order) shows label and value rows. Optimus has no
description list: `DataView` and `Table` are for collections, `Fieldset` and `Card` only frame
content. Each app hand-writes a `<dl>` and then re-solves the same details: a dash for an empty
value, monospace ids, a link, chips for many values, a long value cut with the whole in a tooltip,
a Copy button, and a fold for rarely used rows.

## Who needs it

The template's sample apps use it on 14 record pages (CRM company, talent person, shop product,
patients chart, pulse deploy, ontology, graph, flow, connect and others).

## API

`<p-propertylist>` here is `<ox-property-list>` (class `OxPropertyList`, `optimus-ext/property-list`).

| Input | Type | Default | What |
|---|---|---|---|
| `sections` | `{ heading?, items }[]` | `[]` | Rows under optional headings |
| `labelWidth` | CSS length | `8rem` | The label column |
| `maxChips` | `number` | `3` | Chips shown before *+N* |
| `headingLevel` | `number` | `3` | `aria-level` of a heading |
| `valueTemplates` | `Record<string, TemplateRef>` | `{}` | Replace a row's value by the row's `id`; or project `<ng-template oxPropertyValue="id">` |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

An item is `{ id?, label, icon?, value?, kind?: 'text' | 'mono', href?, chips?, copyable?, note?, more? }`.

| Output | Payload | When |
|---|---|---|
| `onCopy` | `{ label, text, ok }` | *Copy* was pressed |
| `onLinkClick` | `{ originalEvent, item }` | An in-app link was clicked: `preventDefault()` it to route yourself |

**Pass-through sections:** `host`, `root`, `heading`, `list`, `row`, `label`, `labelText`, `value`, `text`, `chip`, `empty`, `note`, `copy`, `copied`, `more`.

**Tokens:** `oxpropertylist.*`, in `../theme/property-list-tokens.ts`: `root`, `heading`, `label`, `row`, `value`, `link`, `muted`, `chip`, `copy`. Semantic tokens only.

**Translation:** `aria.oxPropertyListNoValue`, `aria.oxPropertyListCopy` (`{label}`), `oxPropertyListCopied`, `oxPropertyListShowAll`, `oxPropertyListShowFewer`.

## Accessibility

- A real `dl` with `dt` and `dd`.
- An empty value is a dash with the spoken name *No value*.
- The Copy button names its row; the result is a `role="status"` text.
- The fold toggle has `aria-expanded`; external links open with `rel="noopener noreferrer"`.

## Demo

- The template's Widget Lab: `/widgets/components/property-list`.
- 7 unit tests in headless Chromium: `property-list.test.ts`.

## Open questions for the maintainers

1. Icons are `pi` class names (Optimus ships no copy icon). Use `icon` classes or add SVG icons?
2. Should `href` always be a plain `href` plus `onLinkClick`, or take a router link as `p-breadcrumb` does?
