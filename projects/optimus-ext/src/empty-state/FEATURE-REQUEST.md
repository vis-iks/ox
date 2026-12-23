# Feature request: EmptyState

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus UI has `Skeleton`, `ProgressSpinner`, `Message` and `Button`, but nothing that says *why a
list or panel shows no content* in one consistent way: still loading, nothing yet, nothing
matches the filters, it failed (with a retry), no access, offline, or the data on screen is stale.
Every app ends up with one hand-made variant per page.

## Who needs it

The sample apps of the template that this extension kit belongs to use it on most list and panel
pages (mail, tickets, files, directory, dashboards): as the loading placeholder, the empty and
no-results states, the failed load and the "may be out of date" bar.

## API

`<p-empty-state>` here is `<ox-empty-state>` (class `OxEmptyState`, `optimus-ext/empty-state`),
built on `p-skeleton`, `p-progressspinner` and `p-button`.

| Input | Type | Default | What |
|---|---|---|---|
| `kind` | `'loading' \| 'empty' \| 'no-results' \| 'error' \| 'permission' \| 'offline' \| 'stale'` | `'empty'` | Which state |
| `title`, `text` | `string \| null` | `null` | Replace the kind's texts; `text=""` shows the title alone |
| `icon` | `string \| null` | the kind's | An icon class (`pi pi-bell`) |
| `actionLabel` | `string \| null` | the kind's | Replaces the action label; setting it adds an action to kinds without one |
| `actionIcon` | `string \| null` | the kind's | The action's icon class, `''` for none; `empty` and `permission` have none of their own |
| `showActionButton` | `boolean` | `true` | `false` hides the action |
| `compact` | `boolean` | `false` | One row instead of a centred block |
| `loadingShape` | `'lines' \| 'table' \| 'spinner'` | `'lines'` | |
| `lines`, `columns` | `number` | `4`, `3` | The skeleton's size |
| `delay` | `number` | `300` | Milliseconds before loading shows anything; `0` at once |
| `contentTemplate`, `view` | `TemplateRef`, `Type` | `null` | Draw it with a template or a component of your own (below) |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | When |
|---|---|
| `onAction` | The action was pressed: clear the filters, retry, reconnect, refresh |

Content projected into it goes after the action. Defaults: `no-results`, `error`, `offline` and
`stale` have an action; `empty` with its own `title` shows no default text.

**Your own look.** The component keeps resolving the texts, announcing the state and emitting
`onAction`; what draws it can be replaced, for one use or for all of them:

| How | Scope |
|---|---|
| `<ng-template oxEmptyStateContent let-state>` (typed: `kind`, `title`, `text`, `icon`, `actionLabel`, `actionIcon`, `act()`) | One use |
| `[view]="MyErrorCard"`, a component with a `state` input | One use, or a wrapper |
| `provideEmptyStateViews({ error: MyErrorCard })` | The whole app or a route, per kind |

**Pass-through sections:** `host`, `root`, `icon`, `text`, `title`, `body`, `action`, `skeleton`.

**Classes:** `ox-empty-state` on the root, plus `-<kind>` and `-compact`; `-icon`, `-text`, `-title`, `-body`, `-action`, `-skeleton`.

**Tokens:** `oxemptystate.*`, in `../theme/empty-state-tokens.ts`.
- `root.gap|padding|color`, `compact.gap|padding`, `title.color|fontWeight`, `text.maxWidth|fontSize`
- `icon.size|fontSize|compactSize|compactFontSize|backgroundMix`
- `stale.surface|borderMix|backgroundMix|borderRadius`
- per colour scheme: `error.color`, `warn.color`

## Accessibility

- An error is `role="alert"`; the others are `role="status"`. Loading announces itself through its
  skeleton or spinner (`role="status"`, `aria-busy`, named by the title), and only once it shows.
- The icon is decorative (`aria-hidden`). The action is a `p-button`.
- Texts are top-level keys of `translation`, `oxEmptyState<Kind><Title|Text|Action>` (18 of them, e.g.
  `oxEmptyStateNoResultsTitle`); they update when `setTranslation` is called.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: the state story.
- Unit tests in headless Chromium: `empty-state.test.ts`.

## Open questions for the maintainers

1. Should it be split into `EmptyState` (a message) and a loading mode on `Skeleton`?
2. Icons are classes (`pi pi-inbox`) as Optimus's `icon` inputs are; there are no SVG icons for inbox, lock, wifi or history. Add them?
3. 18 visible texts under the top level of `translation`: is a nested `emptyState` object better?
