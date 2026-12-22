import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { KeyValueEditorStyle } from './key-value-editor-style';
import { type KeyValueRow, patchRow } from './key-value-rows';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface KeyValueEditorPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  head?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  key?: Record<string, unknown>;
  value?: Record<string, unknown>;
  tools?: Record<string, unknown>;
  secret?: Record<string, unknown>;
  reveal?: Record<string, unknown>;
  remove?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  add?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows, as keys of Optimus's translation: `enable`, `remove`, `markSecret`,
 * `unmarkSecret`, `reveal` and `hide` under `translation.aria` (`{key}` is the row's key, or its
 * number), `key`, `value` and `add` at the top level.
 */
export const KEY_VALUE_EDITOR_TRANSLATION_KEYS = {
  enable: 'oxKeyValueEditorEnable',
  remove: 'oxKeyValueEditorRemove',
  markSecret: 'oxKeyValueEditorMarkSecret',
  unmarkSecret: 'oxKeyValueEditorUnmarkSecret',
  reveal: 'oxKeyValueEditorReveal',
  hide: 'oxKeyValueEditorHide',
  key: 'oxKeyValueEditorKey',
  value: 'oxKeyValueEditorValue',
  add: 'oxKeyValueEditorAdd',
} as const;

const DEFAULT_TEXTS = {
  enable: 'Use {key}',
  remove: 'Remove {key}',
  markSecret: 'Mark {key} as secret',
  unmarkSecret: '{key} is secret, make it plain',
  reveal: 'Show the value of {key}',
  hide: 'Hide the value of {key}',
  key: 'Key',
  value: 'Value',
  add: 'Add row',
};

const KEY_VALUE_EDITOR_INSTANCE = new InjectionToken<OxKeyValueEditor>('KEY_VALUE_EDITOR_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A table of key-value rows (headers, query parameters, variables, form fields): per row an on/off
 * switch, the key, the value and a remove button, and optionally a lock that marks the value secret
 * (typed masked, shown as dots until revealed). Controlled: `rows` in, the whole new list out on
 * every edit through `onChange`.
 *
 * ```html
 * <ox-key-value-editor [rows]="headers()" (onChange)="headers.set($event)" [secrets]="true" ariaLabel="Headers" />
 * ```
 */
@Component({
  selector: 'ox-key-value-editor',
  imports: [Bind, FormsModule, ButtonModule, InputText, ToggleSwitch, Tooltip],
  template: `
    <div [class]="cx('grid')" [pBind]="ptm('grid')" role="group" [attr.aria-label]="ariaLabel()">
      @if (rows().length) {
        <span [class]="cx('head')" [pBind]="ptm('head')" aria-hidden="true"></span>
        <span [class]="cx('head')" [pBind]="ptm('head')">{{ keyLabel() ?? texts().key }}</span>
        <span [class]="cx('head')" [pBind]="ptm('head')">{{ valueLabel() ?? texts().value }}</span>
        <span [class]="cx('head')" [pBind]="ptm('head')" aria-hidden="true"></span>
      }
      @for (row of rows(); track $index; let i = $index) {
        @let name = row.key || i + 1;
        @if (toggles()) {
          <p-toggleswitch
            [class]="cx('toggle')"
            [pt]="part('toggle')"
            [autofocus]="false"
            [ariaLabel]="fill(texts().enable, name)"
            [ngModel]="row.enabled"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="edit(i, { enabled: $event })"
          />
        } @else {
          <span [class]="cx('toggle')" aria-hidden="true"></span>
        }
        <input
          pInputText
          type="text"
          [class]="cx('key', { off: !row.enabled })"
          [pBind]="ptm('key')"
          [value]="row.key"
          [attr.placeholder]="keyPlaceholder()"
          [attr.aria-label]="texts().key + ' ' + (i + 1)"
          (input)="edit(i, { key: $any($event.target).value })"
        />
        <input
          pInputText
          [attr.type]="row.secret && !revealed().has(i) ? 'password' : 'text'"
          [class]="cx('value', { off: !row.enabled })"
          [pBind]="ptm('value')"
          [value]="row.value"
          [attr.placeholder]="valuePlaceholder()"
          [attr.aria-label]="texts().value + ' ' + name"
          (input)="edit(i, { value: $any($event.target).value })"
        />
        <span [class]="cx('tools')" [pBind]="ptm('tools')">
          @if (secrets()) {
            <p-button
              type="button"
              [class]="cx('secret')"
              [pt]="part('secret')"
              [text]="true"
              [rounded]="true"
              size="small"
              severity="secondary"
              [icon]="row.secret ? 'pi pi-lock' : 'pi pi-lock-open'"
              [ariaLabel]="fill(row.secret ? texts().unmarkSecret : texts().markSecret, name)"
              [pTooltip]="fill(row.secret ? texts().unmarkSecret : texts().markSecret, name)"
              (onClick)="edit(i, { secret: !row.secret || undefined })"
            />
            @if (row.secret) {
              <p-button
                type="button"
                [class]="cx('reveal')"
                [pt]="part('reveal')"
                [text]="true"
                [rounded]="true"
                size="small"
                severity="secondary"
                [icon]="revealed().has(i) ? 'pi pi-eye-slash' : 'pi pi-eye'"
                [ariaLabel]="fill(revealed().has(i) ? texts().hide : texts().reveal, name)"
                [pTooltip]="fill(revealed().has(i) ? texts().hide : texts().reveal, name)"
                (onClick)="toggleReveal(i)"
              />
            }
          }
          <p-button
            type="button"
            [class]="cx('remove')"
            [pt]="part('remove')"
            [text]="true"
            [rounded]="true"
            size="small"
            severity="secondary"
            icon="pi pi-times"
            [ariaLabel]="fill(texts().remove, name)"
            [pTooltip]="fill(texts().remove, name)"
            (onClick)="remove(i)"
          />
        </span>
      }
    </div>
    @if (!rows().length && emptyText()) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() }}</p>
    }
    <p-button type="button" [class]="cx('add')" [pt]="part('add')" size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="addLabel() ?? texts().add" (onClick)="add()" />
  `,
  providers: [KeyValueEditorStyle, { provide: KEY_VALUE_EDITOR_INSTANCE, useExisting: OxKeyValueEditor }, { provide: PARENT_INSTANCE, useExisting: OxKeyValueEditor }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxKeyValueEditor extends BaseComponent<KeyValueEditorPassThrough> {
  componentName = 'OxKeyValueEditor';
  $pcOxKeyValueEditor: OxKeyValueEditor | undefined = inject(KEY_VALUE_EDITOR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(KeyValueEditorStyle);

  /** The rows to show, in order; the editor holds no copy, so pass the list from `onChange` back in. */
  readonly rows = input<readonly KeyValueRow[]>([]);
  /** The accessible name of the group of rows: what the pairs are (`Headers`). */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Show the on/off switch per row. */
  readonly toggles = input(true, { transform: booleanAttribute });
  /** Show the lock that marks a value secret. */
  readonly secrets = input(false, { transform: booleanAttribute });
  /** The key column's heading; the translation's *Key* when unset. */
  readonly keyLabel = input<string | null>(null);
  /** The value column's heading; the translation's *Value* when unset. */
  readonly valueLabel = input<string | null>(null);
  /** Greyed hint in an empty key field; none when unset. */
  readonly keyPlaceholder = input<string | null>(null);
  /** Greyed hint in an empty value field; none when unset. */
  readonly valuePlaceholder = input<string | null>(null);
  /** The add button's label; the translation's *Add row* when unset. */
  readonly addLabel = input<string | null>(null);
  /** Shown when there are no rows. */
  readonly emptyText = input<string | null>(null);
  /** The whole new list, on every edit, add and remove. */
  readonly onChange = output<KeyValueRow[]>();

  /** Rows whose secret value is shown, by index (this viewer, this session only). */
  protected readonly revealed = signal<ReadonlySet<number>>(new Set());
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected fill(text: string, key: string | number): string {
    return fill(text, { key });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof KeyValueEditorPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  protected edit(index: number, change: Partial<KeyValueRow>): void {
    this.onChange.emit(patchRow(this.rows(), index, change));
  }

  protected add(): void {
    this.onChange.emit([...this.rows(), { key: '', value: '', enabled: true }]);
  }

  protected remove(index: number): void {
    this.revealed.set(new Set());
    this.onChange.emit(this.rows().filter((_, at) => at !== index));
  }

  protected toggleReveal(index: number): void {
    const next = new Set(this.revealed());
    if (next.has(index)) next.delete(index);
    else next.add(index);
    this.revealed.set(next);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = (key: string, fallback: string): string => (typeof translation[key] === 'string' ? (translation[key] as string) : fallback);
    const keys = KEY_VALUE_EDITOR_TRANSLATION_KEYS;
    return {
      enable: aria[keys.enable] ?? DEFAULT_TEXTS.enable,
      remove: aria[keys.remove] ?? DEFAULT_TEXTS.remove,
      markSecret: aria[keys.markSecret] ?? DEFAULT_TEXTS.markSecret,
      unmarkSecret: aria[keys.unmarkSecret] ?? DEFAULT_TEXTS.unmarkSecret,
      reveal: aria[keys.reveal] ?? DEFAULT_TEXTS.reveal,
      hide: aria[keys.hide] ?? DEFAULT_TEXTS.hide,
      key: top(keys.key, DEFAULT_TEXTS.key),
      value: top(keys.value, DEFAULT_TEXTS.value),
      add: top(keys.add, DEFAULT_TEXTS.add),
    };
  }
}
