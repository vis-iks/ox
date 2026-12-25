# The extension kit (`optimus-ext`)

Components Optimus UI does not have yet, built the way Optimus builds its own, so each one can
become an Optimus feature request. The showcase (`projects/showcase`) is where to see them.
Paths inside this folder are relative to it, the others are from
the workspace root.

## Start here

- `docs/optimus-extension-kit.md` (kept out of the repository): the plan, the contract a component meets, the inventory and the order.
- `projects/showcase/src/app/boundary.spec.ts`: what it may import (R-ext-boundary), as a test.
- `node_modules/@openng/optimus-ui/fesm2022/openng-optimus-ui-knob.mjs`: an Optimus component to copy the shape of.
- `.claude/skills/optimus-ui-design/SKILL.md`: how a component should look, before you write or change its
  `*-style.ts`, `*-tokens.ts` or template; its `scripts/audit.mjs <name>` finds what leaves Optimus's look.

## Owns / not here

| Here | Not here (goes to) |
|---|---|
| A component or directive Optimus lacks, or an addition to an Optimus component | A wrapper over Optimus (`app-button`) → the app that uses it |
| Its tokens, `pt` sections, tests (`*.test.ts`) and feature-request write-up | Transloco keys, NgRx, anything app-specific → the app (R-ext-boundary) |
| Dependencies Optimus itself has: Angular, the CDK, RxJS | A heavy library (PDF.js) → the app; MapLibre is allowed in `maplibre`, `map` and `map-…` only, Tiptap in `rich-text` only, both as optional peers |

## Map

| Path | What |
|---|---|
| `src/public-api.ts` | The root entry; exports nothing, so one component never brings the others |
| `src/package.json` | The package: peers are Angular, the CDK, RxJS and Optimus 2.0.x, and optional ones for the map and the rich text field |
| `src/<name>/` | One component per entry point (`ng-package.json`, `public-api.ts`), imported as `optimus-ext/<name>`, with its `*-style.ts`, `*-tokens.ts`, `*.test.ts` and `FEATURE-REQUEST.md` |
| `src/sparkline/` | `ox-sparkline`, the first one: copy its shape for a display component |
| `src/swatches/` | `ox-swatches`: copy its shape for a form control |
| `src/floating-toolbar/` | `p-toolbar[oxFloating]`: copy its shape for an addition to an Optimus component (a directive that extends `BaseComponent`) |
| `src/query/` | An entry with no component: the query model grids, filter chips and `ox-filter-builder` share, so one can be used without the others |
| `src/facets-switch/` | An optional part of `src/facets/`, an entry of its own; copy its shape for a feature not everyone wants |
| `src/geo/` | Positions, distances, camera maths and `MAP_CONTROLLER`; no map library |
| `src/maplibre/` | What the map's parts share: `OX_MAP`, `injectDrawing`, layer slots, `syncSource`/`syncLayer`, theme colours. MapLibre's types only, never a runtime import |
| `src/map/` | `ox-map`; the parts are `map-…` entries that find the map by injection. Copy `src/map-layers/` for one that draws |
| `src/scheduler/`, `src/time-scale/` | Models without a component: dates, zones, layout and moves of the `scheduler-…` views; the axis and zoom of `src/event-timeline/` and `src/span-waterfall/` |
| `src/calendar/` | `ox-calendar`: the bar, small month (`src/mini-month/`) and views as one calendar. Day to agenda are built in; `year`, `timeline` and others come through `oxCalendarView`, so they are only downloaded when used |
| `src/pan-zoom/` | Zooming and panning a drawing that is not a map; `src/pan-zoom-minimap/` is the overview in its corner |
| `demos/map-shell.ts` | *A map app*: a whole map page from the parts, the place to start one |
| `src/app-shell/`, `src/nav-rail/`, `src/app-bar/`, `src/account-menu/` | The frame of an app. Each works alone and finds the frame by `APP_SHELL`; parts are attributes on the app's own links, so no router here. `demos/app-shell.ts` is a whole app to copy |
| `src/page-layout/`, `src/page-bar/`, `src/row-list/` | What is inside the frame: side, item and main part; the bars over a pane and over a page (`oxPaneBar`, `oxPageToolbar`), which work on any page; a list of links to open |
| `src/tree/` | `ox-tree`: navigation, arranging and picking in nested nodes. It proposes moves and never changes `nodes`; its model is plain functions (`tree-model.ts`) |
| `src/command-palette/`, `src/shortcuts/`, `src/query-input/` | Finding: what to open, which keys there are, and words with filter chips (its model is `src/query/`) |
| `src/inline-edit/`, `src/copy-field/`, `src/column-manager/`, `src/datetime-picker/`, `src/icon-picker/` | Small fields; the icon picker takes its icon sets from the app and knows no font |
| `src/file-drop/` | `ox-file-drop`, the box to choose, drop or paste files in, and `oxFileTarget`, which makes any part of a page take them. Both check type and size, and leave the uploading to the app |
| `src/media-scrubber/` | The seek bar of `src/video-player/`, and `ox-frame-player`: that bar with buttons and a clock, for frames in time; `src/audio-clip/` seeks on its waveform, `src/filmstrip/` is the strip of stills |
| `src/announcement/`, `src/activity-feed/`, `src/settings-layout/`, `src/tool-rail/`, `src/message-composer/` | Parts of a page. `oxComposerField` puts an editor of your own in the composer (`demos/rich-text.ts`) |
| `src/rich-text/` | `ox-rich-text`, its toolbar and `ox-rich-text-view`, on Tiptap: the field for mail, issues, posts and chat. The only place that imports Tiptap; its value is HTML |
| `templates/<name>.ts` | Whole example pages to copy, with made-up data. The large ones are apps with the whole experience of their model (code host, community feed, CRM, explore, feedback button, fleet, forum, HRM, inbox, issue tracker, live stream, monitoring, notes, password manager, photo feed, photos, ride, team chat, trips, wiki): a small page, and a folder `templates/<name>/` with the types, the data, one injectable store with all that can happen, and a file per part. `src/template-<name>.test.ts` goes through what an app can do, with `openPage` from `testing/page.ts`; `src/templates.test.ts` renders all pages. The showcase shows them as recipes. Not in the package |
| `testing/map.ts` | `provideTestMap()`: tests show a real map in headless Chromium |
| `src/docs/` | Generated by `npm run ext:docs`, ships in the package: `manifest.json` (Optimus's schema), a page per component, `llms.txt` |
| `demos/<name>.ts` | The docs' examples, one `…Demo` component each; `src/demos.test.ts` renders them all |
| `src/additions/` | Write-ups of additions that cannot be built from outside Optimus, or that Optimus already has |
| `src/focus-back/` | `OxFocusBack`: a `p-popover` that closes gives the focus back to what opened it. Import it wherever you import `Popover` |
| `src/snackbar/`, `src/time-ago/`, `src/person-avatar/`, `src/avatar-stack/` | What nearly every app needs: one message with Undo, "3 hours ago" that keeps up, somebody's photo or initials, and a few people with `+3`. Use them in a recipe instead of an own version |
| `src/theme/` | `OxStyle`, the base of every component's style: it adds the component's tokens to the preset in use |
| `src/maplibre-config/` | `provideOxMap`, apart from the map so an app's config stays light |

## Small parts, whole things as recipes

A component does one job, and works without the others. A whole thing (a console, a page, a panel with
its own list, search and details) is a recipe in `templates/`, made of Optimus's components and ours.

- Before you add an input, ask whether it is the same job. A second job is a second component, or a recipe
  that puts the two together: a build log is a `p-accordion` with an `ox-log-viewer` in each step
  (`templates/build-log.ts`), not a log viewer with steps.
- What Optimus already draws (an accordion, a table, a toolbar) stays Optimus's: the recipe uses it.

## Making it your own

An app must be able to change the look without leaving the component (levels and reasons: the plan,
"Making it your own").

- A part a design may change is a slot: `@Directive({ selector: 'ng-template[ox<Name><Part>]' })` with
  `template = inject<TemplateRef<Context>>(TemplateRef)` and a static `ngTemplateContextGuard`
  (`src/stage-progress/`). Its context is a resolved view (words, icon, state, item). The component
  keeps the element around it, with the role, keys and events.
- Each slot is an input too (`<part>Template`), so a wrapper can pass on its own content.
- An optional feature is an entry `<base>-<part>`, put in a slot; the base never imports it
  (`optimus-ext-boundary.spec.ts`).
- The logic is plain functions in `<name>-model.ts`, exported.
- When slots and tokens are not enough, copy the source: `npm run ext:eject -- <name> <folder>` (from the root,
  `tools/ext-eject.mjs`) puts one component in the app under the app's own prefix
  (`--prefix`, default `app`). `<name>-page` copies an example page instead. A copy no longer gets our fixes.

## Parts of the map

- A control injects `MAP_CONTROLLER` (`optimus-ext/geo`) and takes an optional `map` input
  for use outside `ox-map`; it imports no MapLibre. A part that draws uses `injectDrawing` (`OX_MAP`).
- `injectDrawing(draw, erase)` runs `draw` again when a signal it reads changes and after a basemap
  swap: read every signal first, then `syncSource` and `syncLayer`. Colours go through `resolvePaint`.
- Every layer has a slot (`MAP_SLOTS`), never a `before` id, and an id from `drawingId`.
- Tiles are one URL or an array (`tileUrls`), everywhere.
- No HTTP: a part takes data and reports what was asked.

## Docs

`npm run ext:docs` after every change to a component: it writes `src/docs/` from
the code, and stops on an input, output, slot or exported function without a doc comment, a component
without a demo, and a `FEATURE-REQUEST.md` without an Accessibility section. `npm run check` runs it with
`-- --check`.

## Checks

From the workspace root: `npm run check` (docs up to date, both test suites in headless Chromium, the
package and the showcase built). A new component also goes into `projects/showcase/src/app/taxonomy.ts`.

## Gotchas


- `p-button` (2.0.2) writes `autofocus` on itself unless told not to, and a popover, dialog or new page then
  focuses it: give it `[autofocus]="false" [buttonProps]="noAutofocus"` (`src/announcement/`) where that matters.
- A component's tokens (`src/<name>/<name>-tokens.ts`) come with the component: its style extends
  `OxStyle` and names them in `tokens`. Never gather them in one entry: they were all in the app's
  first download (80 kB for 112 components). What the app's preset says under `components.ox…` wins.
- An entry the app's own config or the kit's `core` imports is in the first download whole. Check the
  size `make kit-check` prints (R-bundle).
- Signals only, as Optimus is moving to: `input()`, `output()`, `model()`, `viewChild()` and the
  `host` metadata, no decorators or `EventEmitter`; ESLint checks it here (`prefer-signals` and
  companions). Outputs keep Optimus's names (`onChange`), so `no-output-on-prefix` is off here.
- Private state follows Optimus's own rules too, its `angular-signal-migration` skill
  (`packages/optimus-ui/.agents/skills/` in `openng-org/optimus-ui`, branch `next`): a field that changes after
  its declaration is a `signal()`, also a timer or a flag no template reads (`src/file-drop/file-target.ts`).
  Read such a one inside an `effect()` with `untracked()`. The skill's `setAttrsSource()` for the root's `pt` is in
  no release yet (2.2.3), so `onAfterViewChecked` with `setAttrs` stays until it is.
- A form control extends `BaseEditableHolder` and provides `NG_VALUE_ACCESSOR`: the value is
  `modelValue()`, a pick calls `writeModelValue`, `onModelChange` and `onModelTouched` (`src/swatches/`).
- The styles sit in a CSS layer, so any unlayered rule beats them (MapLibre's CSS, an app's `h2`). A
  position the component cannot work without goes on the element itself, as an inline style.
- An untyped `#tpl let-x` is not type-checked by `ngc`: give slots a context guard, and look at the page.
- Strings are keys of Optimus's `translation.aria`, read with a cast (the `Translation` type has no
  catch-all key); `setTranslation` merges only the top level, so the app sends the whole `aria`.
- The kit imports names straight from `optimus-ext/<name>`, never through a kit file that says
  `export * from` it: the packager then writes the constants as types (only `make kit-check` shows it).
- The app kit compiles against `dist/optimus-ext` (`make kit` and `make kit-check` build it first);
  shipping it with a kit release is not solved yet (the plan's open questions).
