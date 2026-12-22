# Feature request: Word bank

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Language and learning apps build a sentence from tiles: a bank of words under an answer line, put
in order by tap, keyboard or drag (Duolingo's "translate this sentence"). Optimus UI has
OrderList and PickList (lists of rows, not tiles that flow and wrap), and a drag-and-drop demo
built on the CDK, but no component that does this with a keyboard path and spoken feedback. Each
app builds it again, and the drag-only versions cannot be used without a pointer.

## Who needs it

The sample apps of the template that this extension kit belongs to use it in the language and
learning family:
- Lingo's lesson page: translate a sentence by ordering words;
- the quiz widget's "put in order" question, used by the other learning apps.

The same shape fits any ordering by tiles: a recipe's steps, a code line's tokens, a proverb.

## API

`<p-word-bank>` here is `<ox-word-bank>` (class `OxWordBank`, `optimus-ext/word-bank`). A
form control like every Optimus input: the value is the tile ids in the answer, in order
(`ngModel`, `formControl`, `disabled`, `invalid`, `required` and `name` from `BaseEditableHolder`).
Checking the answer is the app's; the component only marks the line.

| Input | Type | Default | What |
|---|---|---|---|
| `tiles` | `{ id, text }[]` | `[]` | The tiles; two may share a text, the `id` is what the value holds |
| `status` | `'success' \| 'danger'` | | Marks the answer line once the app has checked it |
| `lang` | `string` | | The language of the tiles, so a screen reader says them right |
| `texts` | `Partial<WordBankTexts>` | `{}` | Any of the texts below, already translated |
| `pt`, `dt`, `unstyled` | | | From `BaseComponent` |

| Output | Payload | When |
|---|---|---|
| `onChange` | `{ originalEvent, value, tile }` | A tile was put in, taken out or moved |

The pure moves (`placeTile`, `removeTile`, `moveTile`) are exported too, for the app's own tests.

**Pass-through sections:** `host`, `root`, `line`, `bank`, `slot`, `tile`, `empty`.

**Classes:**
- `ox-word-bank` on the root, plus `p-disabled`;
- `ox-word-bank-line` on the answer line, plus `ox-word-bank-line-success` or `-danger`;
- `ox-word-bank-bank`, `ox-word-bank-slot`, `ox-word-bank-tile`, `ox-word-bank-tile-gone` (the empty
  slot of a tile that is in the answer) and `ox-word-bank-empty`.

**Tokens:** `oxwordbank.*`, in `../theme/word-bank-tokens.ts` (with every extension component's, as Optimus keeps component tokens in its themes package).
- `root.gap`
- `line.gap`, `line.ruleColor`, `line.borderRadius`, `line.successColor`, `line.dangerColor`
- `bank.gap`
- `tile.height`, `tile.padding`, `tile.background`, `tile.hoverBackground`, `tile.color`,
  `tile.borderColor`, `tile.borderRadius`, `tile.fontSize`, `tile.shadowColor`, `tile.focusRing.*`
- `empty.color`, `empty.fontSize`

They point at semantic tokens (and the green and red primitives for the verdict), so one set fits
Aura, Lara, Nora and Material.

## Accessibility

- Every tile is a real `button`: Tab, Enter and Space work as anywhere. Tapping a bank tile puts
  it at the end of the answer, tapping an answer tile sends it back; focus moves on to the next
  tile so one can keep going.
- With focus on a tile in the answer: Alt+Left and Alt+Right move it, Backspace and Delete take it out.
- Dragging (CDK) is an addition, never the only way: into the line at any place, along it, or back
  down. Both lists are `role="list"` with named `listitem`s.
- Every change is announced through a polite live region ("drink added: I drink").
- A tile in the answer says its place and the keys ("drink, tile 2 of 3 in the answer. ..."); the
  empty slot it leaves in the bank is hidden from the screen reader and replaced by "drink, in the answer".
- The verdict is a coloured ring on the line: the app says it in words (the colour is not alone).
- Reduced motion removes the drop animation and the line's transition.
- Texts: the placeholder is visible, so it is a top-level key of the translation (`oxWordBankEmpty`);
  the spoken ones are keys of `translation.aria` (`oxWordBankAnswer`, `oxWordBankBank`,
  `oxWordBankInAnswer`, `oxWordBankUsed`, `oxWordBankAdded`, `oxWordBankRemoved`,
  `oxWordBankMoved`), with `{word}`, `{answer}`, `{position}` and `{count}`. They update when
  `setTranslation` is called; `texts` overrides any of them per instance.

## Demo

- The template's Widget Lab: `/widgets/components/word-bank`.
- 9 unit tests in headless Chromium: `word-bank.test.ts` (tap, keys, ngModel, reactive forms,
  announcements, disabled, status, `pt`, texts and a live `setTranslation` change).

## Open questions for the maintainers

1. Is a tile-ordering component in scope, or should OrderList grow a "tiles" layout with an answer line?
2. `{answer}` joins the tile texts with a space, which is wrong for languages written without
   spaces: should the app give the separator, or the whole spoken sentence?
3. The texts are `aria` keys and one top-level key, read with a cast as the `Translation` type has
   no catch-all: should they be added to the type?
