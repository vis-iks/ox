import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, forwardRef, inject, input, output } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { SwatchesStyle } from './swatches-style';

/** One colour to pick: `label` is its accessible name and tooltip, in the reader's language. */
export interface Swatch<T = string> {
  readonly value: T;
  readonly color: string;
  readonly label: string;
}

/** A pick: the event that made it and the new value. */
export interface SwatchesChangeEvent<T = string> {
  readonly originalEvent: Event;
  readonly value: T;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SwatchesPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
}

const SWATCHES_INSTANCE = new InjectionToken<OxSwatches>('SWATCHES_INSTANCE');

export const SWATCHES_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxSwatches),
  multi: true,
};

/**
 * Pick one colour from a set, as a row of round swatches: one radio group, so Tab reaches the
 * chosen swatch (or the first) and the arrow keys move the choice. A form control
 * (`ngModel`, `formControl`) like every Optimus input. Projected content joins the end of the row
 * and wraps with it, such as a ColorPicker for a colour outside the set.
 *
 * ```html
 * <ox-swatches [options]="colours" [(ngModel)]="colour" ariaLabel="Colour" />
 * ```
 */
@Component({
  selector: 'ox-swatches',
  imports: [Bind],
  template: `
    @for (swatch of options(); track swatch.value; let i = $index) {
      <button
        type="button"
        role="radio"
        [class]="cx('swatch', { checked: swatch.value === modelValue() })"
        [pBind]="ptm('swatch')"
        [style.background]="swatch.color"
        [attr.aria-checked]="swatch.value === modelValue()"
        [attr.aria-label]="swatch.label"
        [title]="swatch.label"
        [disabled]="$disabled()"
        [tabindex]="i === focusIndex() ? 0 : -1"
        (click)="pick($event, swatch.value)"
        (keydown)="onKey($event)"
      ></button>
    }
    <ng-content />
  `,
  providers: [SWATCHES_VALUE_ACCESSOR, SwatchesStyle, { provide: SWATCHES_INSTANCE, useExisting: OxSwatches }, { provide: PARENT_INSTANCE, useExisting: OxSwatches }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'radiogroup',
    '[attr.aria-label]': 'ariaLabel()',
    '[attr.aria-labelledby]': 'ariaLabelledBy()',
    '[attr.aria-disabled]': '$disabled() || null',
  },
  hostDirectives: [Bind],
})
export class OxSwatches<T = string> extends BaseEditableHolder<SwatchesPassThrough> {
  componentName = 'OxSwatches';
  $pcOxSwatches: OxSwatches | undefined = inject(SWATCHES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SwatchesStyle);

  /** The colours to pick from. */
  readonly options = input.required<readonly Swatch<T>[]>();
  /** `small`: 1rem discs that keep a dense row (an inspector) on one line. */
  readonly size = input<'small' | undefined>(undefined);
  /** The group's accessible name (already translated), when there is no visible label to point to. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** The `id` of the element that names the group, for a visible label. */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** A swatch was picked, by click or arrow key. */
  readonly onChange = output<SwatchesChangeEvent<T>>();

  /** The swatch Tab reaches: the chosen one, else the first. */
  protected readonly focusIndex = computed(() => Math.max(0, this.options().findIndex((swatch) => swatch.value === this.modelValue())));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(value);
  }

  protected pick(event: Event, value: T): void {
    if (this.$disabled()) return;
    this.writeModelValue(value);
    this.onModelChange(value);
    this.onModelTouched();
    this.onChange.emit({ originalEvent: event, value });
  }

  protected onKey(event: KeyboardEvent): void {
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const list = this.options();
    if (list.length === 0) return;
    const index = list.findIndex((swatch) => swatch.value === this.modelValue());
    const next = index < 0 ? (step > 0 ? 0 : list.length - 1) : (index + step + list.length) % list.length;
    this.pick(event, list[next].value);
    const host = (event.currentTarget as HTMLElement).parentElement;
    queueMicrotask(() => host?.querySelectorAll<HTMLElement>('[role="radio"]')[next]?.focus());
  }
}
