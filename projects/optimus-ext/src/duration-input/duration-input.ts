import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, forwardRef, inject, input, linkedSignal, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { InputText } from '@openng/optimus-ui/inputtext';
import { map } from 'rxjs';
import { formatDuration, parseDuration } from './duration';
import { DurationInputStyle } from './duration-input-style';

/** A committed length: the event that committed it and the seconds (`null` when emptied). */
export interface DurationInputChangeEvent {
  readonly originalEvent: Event;
  readonly value: number | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DurationInputPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  input?: Record<string, unknown>;
  error?: Record<string, unknown>;
}

/** The one visible text it shows, as a key of Optimus's translation (top level). */
export const DURATION_INPUT_TRANSLATION_KEYS = { invalid: 'oxDurationInputInvalid' } as const;

const DEFAULT_TEXTS = { invalid: 'That is not a length of time. Try 1h 30m, 2 days or 1:30.' };

let nextId = 0;

const DURATION_INPUT_INSTANCE = new InjectionToken<OxDurationInput>('DURATION_INPUT_INSTANCE');

export const DURATION_INPUT_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxDurationInput),
  multi: true,
};

/**
 * A length of time typed in words: the model is seconds (`null` when empty), the text accepts
 * `1h 30m`, `2 days`, `1:30`, or a bare number of seconds (`parseDuration`). It is read on blur or
 * Enter: text that cannot be read keeps the box open with a message and leaves the saved value
 * alone; Escape puts the saved value back. A form control (`ngModel`, `formControl`) like every
 * Optimus input.
 *
 * ```html
 * <ox-duration-input [(ngModel)]="slaSeconds" ariaLabel="First response within" />
 * ```
 */
@Component({
  selector: 'ox-duration-input',
  imports: [Bind, InputText],
  template: `
    <input
      pInputText
      type="text"
      [class]="cx('input')"
      [pBind]="ptm('input')"
      [attr.id]="inputId()"
      [attr.name]="name()"
      [attr.placeholder]="placeholder()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-invalid]="invalidText() || invalid() ? 'true' : null"
      [attr.aria-describedby]="invalidText() ? errorId : null"
      [invalid]="invalidText() || invalid()"
      [disabled]="$disabled()"
      [value]="text()"
      (input)="typed($event)"
      (keydown.enter)="commit($event)"
      (keydown.escape)="revert()"
      (blur)="onBlurred($event)"
    />
    @if (invalidText()) {
      <p [class]="cx('error')" [pBind]="ptm('error')" role="alert" [id]="errorId">{{ texts().invalid }}</p>
    }
  `,
  providers: [DURATION_INPUT_VALUE_ACCESSOR, DurationInputStyle, { provide: DURATION_INPUT_INSTANCE, useExisting: OxDurationInput }, { provide: PARENT_INSTANCE, useExisting: OxDurationInput }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDurationInput extends BaseEditableHolder<DurationInputPassThrough> {
  componentName = 'OxDurationInput';
  $pcOxDurationInput: OxDurationInput | undefined = inject(DURATION_INPUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DurationInputStyle);

  /** The `id` of the inner input, for a `<label for>`. */
  readonly inputId = input<string | undefined>(undefined);
  /** The input's accessible name, already translated; use it when no `<label>` points at it. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** The `id` of an element that names the input. */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** Hint text while the box is empty (`1h 30m`). */
  readonly placeholder = input<string | undefined>(undefined);
  /** How the saved value is written back into the box: `1h 30m` or `1 hour, 30 minutes`. */
  readonly format = input<'short' | 'long'>('short');
  /** The language of the written-back value (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** A length was read and saved (not for text that could not be read). */
  readonly onChange = output<DurationInputChangeEvent>();
  /** The box lost focus. */
  readonly onBlur = output<Event>();

  protected readonly errorId = `ox-duration-input-error-${nextId++}`;
  protected readonly invalidText = signal(false);
  /** What the box shows: the saved value written out, until the person types. */
  protected readonly text = linkedSignal(() => this.written(this.modelValue() as number | null | undefined));

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly texts = this.translated;

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(value ?? null);
    this.invalidText.set(false);
    this.text.set(this.written(value as number | null | undefined));
  }

  protected typed(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
    this.invalidText.set(false);
  }

  /** Reads the text: a value is saved and written back in full; text that is not a duration stays open with the message. */
  protected commit(event: Event): void {
    const parsed = parseDuration(this.text());
    if (parsed === undefined) {
      this.invalidText.set(true);
      return;
    }
    this.invalidText.set(false);
    const current = (this.modelValue() as number | null | undefined) ?? null;
    if (parsed !== current) {
      this.writeModelValue(parsed);
      this.onModelChange(parsed);
      this.onChange.emit({ originalEvent: event, value: parsed });
    }
    this.text.set(this.written(parsed));
  }

  /** Puts the saved value back, as Escape does. */
  protected revert(): void {
    this.invalidText.set(false);
    this.text.set(this.written(this.modelValue() as number | null | undefined));
  }

  protected onBlurred(event: Event): void {
    this.commit(event);
    this.onModelTouched();
    this.onBlur.emit(event);
  }

  private written(seconds: number | null | undefined): string {
    return formatDuration(seconds ?? null, this.format(), this.locale());
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const invalid = translation[DURATION_INPUT_TRANSLATION_KEYS.invalid];
    return { invalid: typeof invalid === 'string' ? invalid : DEFAULT_TEXTS.invalid };
  }
}
