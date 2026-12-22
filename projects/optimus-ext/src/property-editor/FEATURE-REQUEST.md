# Feature request: PropertyEditor

Draft for an issue in `openng-org/optimus-ui`. Checked against Optimus UI 2.0.2.

## The gap

Optimus has every control and `FloatLabel`/`Fluid` for laying them out, but no form that is built
from a description. Settings pages, inspectors and admin screens are the same form again and again:
a label with a required mark, a control by type, help under it, the default with a reset, a
read-only row, and a validation message that appears after a field is left (or at once after a
failed save). Each app writes the validation, the "touched" state and the markup per field.

## Who needs it

The template's inspector panels (the Lab page's re-run parameters) and the Widget Lab, through
`app-property-editor`; any settings or inspector screen.

## API

`<p-property-editor>` here is `<ox-property-editor>` (class `OxPropertyEditor`,
`optimus-ext/property-editor`).

| Input | Type | Default | What |
|---|---|---|---|
| `fields` | `{ key, label, type, required?, readonly?, default?, help?, placeholder?, options?, min?, max?, decimals?, suffix?, pattern?, patternMessage?, maxLength?, validate? }[]` | `[]` | `type` is `string`, `number`, `boolean`, `enum`, `date`, `multiline`, or a kind of your own |
| `value` | `Record<string, string \| number \| boolean \| null>` | `{}` | A missing key takes the field's default |
| `showErrors` | `boolean` | `false` | Every problem now, not only for fields already left |
| `locale` | `string` | `en-GB` | Numbers and dates |
| `formatValue` | `(field, value) => string \| null` | `null` | How a value reads in a read-only row and the default hint |

**Outputs:** `onChange` (`{ value, valid, errors }`).
**Templates:** `oxPropertyField="kind"` (the control of every field with that `type`, or of a built-in
type: `id`, `field`, `value`, `invalid`, `describedBy`, `set`, `touch`) and `oxPropertyState` (in place
of the fields while the schema loads); also the inputs `fieldTemplates` (by kind) and `stateTemplate`.
**Pure, exported:** `validateField`, `validateAll`, `withDefaults`, `isEmpty`, `displayValue`.
**Pass-through sections:** `host`, `root`, `field`, `label`, `required`, `control`, `input`, `number`,
`select`, `checkbox`, `textarea`, `reset`, `readonly`, `error`, `hint`, `default`, `srOnly`.
**Tokens:** `oxpropertyeditor.*`: gap, label, hint, error colour, read-only colour and font.
**Translation:** `oxPropertyEditorChoose|Default|None|Yes|No|ErrorRequired|ErrorMin|ErrorMax|ErrorPattern|ErrorMaxLength|ErrorOption`
and `aria.oxPropertyEditorRequired|ReadOnly|Reset`.

## Accessibility

- Every control has a `<label for>`; a required field says "(required)" to a screen reader and a read-only row says "(read-only)".
- A problem is a `role="alert"` message that the control points at with `aria-describedby`, plus `aria-invalid`.
- The reset button is named for its field ("Reset Replicas to its default").
- A yes/no field puts the checkbox before its label; a slot receives the `id` to put on its control so the label still works.

## Presets

Aura, Lara, Nora and Material, light and dark, through the token set above.

## Demo

- The template's Widget Lab: `/widgets/components/property-editor`.
- Unit tests in headless Chromium: `property-editor.test.ts`.

## Open questions for the maintainers

1. A component of its own, or a schema-driven mode for the Forms guide?
2. Should the schema be Optimus's own type, or accept a JSON Schema?
3. The date control defaults to the browser's date input, to keep `DatePicker` out of the bundle; is that the right default?
