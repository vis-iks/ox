import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, model, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { copyAndClear, copyText } from './copy-field-model';
import { CopyFieldStyle } from './copy-field-style';

/** How long the button says "Copied" before it reads "Copy" again. */
const COPIED_MS = 2000;

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CopyFieldPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  open?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

/** The texts it speaks, keys of Optimus's `translation.aria`. */
export const COPY_FIELD_TRANSLATION_KEYS = {
  copy: 'oxCopyFieldCopy',
  copied: 'oxCopyFieldCopied',
  open: 'oxCopyFieldOpen',
  show: 'oxCopyFieldShow',
  hide: 'oxCopyFieldHide',
} as const;

const DEFAULT_TEXTS = {
  copy: 'Copy',
  copied: 'Copied',
  open: 'Open in a new tab',
  show: 'Show',
  hide: 'Hide',
};

/** The icons of the buttons, as classes. Give `icons` an entry to draw another set. */
export type CopyFieldIcon = 'copy' | 'copied' | 'open' | 'show' | 'hide';

const ICONS: Readonly<Record<CopyFieldIcon, string>> = {
  copy: 'pi pi-copy',
  copied: 'pi pi-check',
  open: 'pi pi-external-link',
  show: 'pi pi-eye',
  hide: 'pi pi-eye-slash',
};

const ACTIVE_STYLE = { background: 'var(--p-highlight-background)', color: 'var(--p-highlight-color)' };

const COPY_FIELD_INSTANCE = new InjectionToken<OxCopyField>('COPY_FIELD_INSTANCE');

/**
 * A value to hand on, a share link, an API key, an id: a read-only field that selects its text on
 * focus, with *Copy* inside it at the right edge, and for a link *Open* (a new tab). Copy confirms
 * in place (a check, "Copied", said to a screen reader) and reports `onCopy` (`false` when the
 * browser refused: the text is selected, ready for Ctrl+C). With `secret` the value is masked
 * until *Show* and the clipboard is emptied `clearAfter` seconds after a copy.
 *
 * ```html
 * <ox-copy-field [value]="link" [href]="link" ariaLabel="Share link" />
 * <ox-copy-field [value]="key" secret ariaLabel="API key" />
 * ```
 */
@Component({
  selector: 'ox-copy-field',
  imports: [Bind, Button, InputText, Tooltip],
  template: `
    <input
      #field
      pInputText
      class="ox-copy-field-input"
      readonly
      [attr.id]="id() ?? null"
      [attr.type]="masked() ? 'password' : 'text'"
      [attr.aria-label]="ariaLabel()"
      [value]="value()"
      (focus)="field.select()"
    />
    <span [class]="cx('actions')" [pBind]="ptm('actions')">
      @if (secret() && maskable()) {
        <p-button
          [autofocus]="false"
          [buttonProps]="noAutofocus"
          type="button"
          size="small"
          severity="secondary"
          [class]="cx('action')"
          [text]="true"
          [rounded]="true"
          [icon]="icon(revealed() ? 'hide' : 'show')"
          [ariaLabel]="revealed() ? texts().hide : texts().show"
          [pt]="{ root: { 'aria-pressed': revealed() } }"
          [style]="revealed() ? activeStyle : null"
          [pTooltip]="revealed() ? texts().hide : texts().show"
          [showDelay]="150"
          (onClick)="revealed.set(!revealed())"
        />
      }
      <p-button
          [autofocus]="false"
          [buttonProps]="noAutofocus"
        type="button"
        size="small"
        severity="secondary"
        [class]="cx('action')"
        [text]="true"
        [rounded]="true"
        [icon]="icon(done() ? 'copied' : 'copy')"
        [ariaLabel]="done() ? texts().copied : texts().copy"
        [pTooltip]="done() ? texts().copied : texts().copy"
        [showDelay]="150"
        (onClick)="copy(field)"
      />
      @if (href(); as link) {
        <a [class]="cx('open')" [pBind]="ptm('open')" [href]="link" target="_blank" rel="noopener" [attr.aria-label]="texts().open" [attr.title]="texts().open">
          <i [class]="icon('open')" aria-hidden="true"></i>
        </a>
      }
    </span>
    <span [class]="cx('status')" [pBind]="ptm('status')" role="status" aria-live="polite">{{ done() ? texts().copied : '' }}</span>
  `,
  providers: [CopyFieldStyle, { provide: COPY_FIELD_INSTANCE, useExisting: OxCopyField }, { provide: PARENT_INSTANCE, useExisting: OxCopyField }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[attr.id]': 'null', '[style.--ox-copy-field-actions]': 'actionCount()' },
  hostDirectives: [Bind],
})
export class OxCopyField extends BaseComponent<CopyFieldPassThrough> {
  componentName = 'OxCopyField';
  $pcOxCopyField: OxCopyField | undefined = inject(COPY_FIELD_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  /** Optimus writes `autofocus` on every button unless told not to, and a popover or dialog then focuses the first one. */
  protected readonly noAutofocus = { autofocus: false };
  _componentStyle = inject(CopyFieldStyle);

  /** The text to show and copy. */
  readonly value = input.required<string>();
  /** The field's accessible name (already translated). */
  readonly ariaLabel = input.required<string>();
  /** Shows *Open*, which opens this address in a new tab. */
  readonly href = input<string | null>(null);
  /** Names the inner input, for a `<label for>`; the host keeps no `id`. */
  readonly id = input<string | null>(null);
  /** A secret: masked until *Show* (see `maskable`) and the clipboard emptied `clearAfter` seconds after a copy. */
  readonly secret = input(false, { transform: booleanAttribute });
  /** With `secret`, `false` never masks (a username, a one-time code) and keeps the timed clear. */
  readonly maskable = input(true, { transform: booleanAttribute });
  /** Shown in clear text; two-way, so a page can reveal every field at once or hide on lock. Only for `secret`. */
  readonly revealed = model(false);
  /** A monospaced face; by default on for a secret. */
  readonly monospace = input<boolean | null>(null);
  /** Seconds until the clipboard is emptied after copying a `secret`; 0 keeps it. */
  readonly clearAfter = input(30);
  /** Icon classes per button, over the default ones. */
  readonly icons = input<Readonly<Partial<Record<CopyFieldIcon, string>>>>({});
  /** After Copy: `true` when it reached the clipboard. */
  readonly onCopy = output<boolean>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly done = signal(false);
  protected readonly activeStyle = ACTIVE_STYLE;
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly mono = computed(() => this.monospace() ?? this.secret());
  protected readonly masked = computed(() => this.secret() && this.maskable() && !this.revealed());
  protected readonly actionCount = computed(() => 1 + (this.secret() && this.maskable() ? 1 : 0) + (this.href() ? 1 : 0));
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected icon(name: CopyFieldIcon): string {
    return this.icons()[name] ?? ICONS[name];
  }

  /** Copies the value, and for a `secret` empties the clipboard after `clearAfter` seconds. */
  async copy(field: HTMLInputElement = this.field().nativeElement): Promise<void> {
    const ok = this.secret() ? await copyAndClear(this.value(), this.clearAfter()) : await copyText(this.value());
    if (!ok) {
      // Blocked: the text is selected for a Ctrl+C by hand.
      field.focus();
      field.select();
    }
    this.done.set(ok);
    clearTimeout(this.timer());
    if (ok) this.timer.set(setTimeout(() => this.done.set(false), COPIED_MS));
    this.onCopy.emit(ok);
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as (keyof typeof DEFAULT_TEXTS)[]).map((name) => {
      const value = aria[COPY_FIELD_TRANSLATION_KEYS[name]];
      return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
    })) as Record<keyof typeof DEFAULT_TEXTS, string>;
  }
}
