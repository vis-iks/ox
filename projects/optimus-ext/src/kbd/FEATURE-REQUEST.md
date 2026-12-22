# Feature request: Kbd

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has no key cap. Menus, tooltips, command palettes and help panels show shortcuts, and each
app draws its own `<kbd>` with its own border, so they look different on every page and ignore the
preset.

## Who needs it

The template's shortcuts panel (every page's `?` list) and the Widget Lab.

## API

`<p-kbd>` here is `<ox-kbd>` (class `OxKbd`, `optimus-ext/kbd`).

| Input | Type | Default | What |
|---|---|---|---|
| `keys` | `string[]` | required | The keys in order, shown as given (`⌘`, `Ctrl`, `K`) |
| `separator` | `string` | `'+'` | What stands between two keys; hidden from screen readers |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

**Pass-through sections:** `host`, `root`, `key`, `separator`.

**Classes:** `ox-kbd` on the root, `ox-kbd-key` on each `<kbd>`, `ox-kbd-separator` between them.

**Tokens:** `oxkbd.*`, in `../theme/kbd-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.gap`
- `key.minWidth`, `key.padding`, `key.background`, `key.borderColor`, `key.borderWidth`
  (thicker at the bottom), `key.borderRadius`, `key.color`, `key.fontSize`, `key.lineHeight`
- `separator.color`, `separator.fontSize`

They point at semantic tokens only, so one set fits Aura, Lara, Nora and Material.

## Accessibility

- Each key is a real `<kbd>`, read one by one.
- The separator is `aria-hidden`, so a screen reader hears "Ctrl K", not "Ctrl plus K".
- No strings of its own: the keys are the caller's words.

## Demo

- The template's Widget Lab: `/widgets/components/kbd`.
- 3 unit tests in headless Chromium: `kbd.test.ts`.

## Open questions for the maintainers

1. Should it map platform names itself (`Mod` → `⌘` or `Ctrl`), or leave that to the app?
2. A sequence (`G` then `I`) uses `separator`: enough, or a separate mode?
