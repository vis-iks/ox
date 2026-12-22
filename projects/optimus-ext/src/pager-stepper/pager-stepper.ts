import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ChevronLeftIcon } from '@openng/optimus-ui/icons/chevronleft';
import { ChevronRightIcon } from '@openng/optimus-ui/icons/chevronright';
import { map } from 'rxjs';
import { PagerStepperStyle } from './pager-stepper-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PagerStepperPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  position?: Record<string, unknown>;
}

/**
 * The texts it speaks and shows, as keys of Optimus's `translation`: the two button names are under
 * `aria` (`{what}` is `label`), the visible position is a top-level key (`{n}` and `{total}`).
 */
export const PAGER_STEPPER_TRANSLATION_KEYS = {
  previous: 'oxPagerStepperPrevious',
  next: 'oxPagerStepperNext',
  position: 'oxPagerStepperPosition',
} as const;

const DEFAULT_TEXTS = { previous: 'Previous {what}', next: 'Next {what}', position: '{n} of {total}' };

const PAGER_STEPPER_INSTANCE = new InjectionToken<OxPagerStepper>('PAGER_STEPPER_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Previous, "2 of 3", next: steps through the versions of one thing (the answers to a prompt, the
 * drafts of a document). `index` counts from 0; it emits the index asked for (`onChange`) and the
 * caller moves `index`. Hidden while there is only one. Left and Right arrows step too, and the
 * position is announced politely.
 *
 * ```html
 * <ox-pager-stepper [index]="i" [total]="3" label="Response" (onChange)="i = $event" />
 * ```
 */
@Component({
  selector: 'ox-pager-stepper',
  imports: [Bind, ButtonModule, ChevronLeftIcon, ChevronRightIcon],
  template: `
    <p-button
      type="button"
      [styleClass]="cx('button')"
      [disabled]="index() <= 0"
      [ariaLabel]="previousText()"
      [pt]="buttonPt()"
      (onClick)="step(-1)"
    >
      <svg data-p-icon="chevron-left" aria-hidden="true"></svg>
    </p-button>
    <span [class]="cx('position')" [pBind]="ptm('position')" aria-live="polite">{{ positionText() }}</span>
    <p-button
      type="button"
      [styleClass]="cx('button')"
      [disabled]="index() >= last()"
      [ariaLabel]="nextText()"
      [pt]="buttonPt()"
      (onClick)="step(1)"
    >
      <svg data-p-icon="chevron-right" aria-hidden="true"></svg>
    </p-button>
  `,
  providers: [PagerStepperStyle, { provide: PAGER_STEPPER_INSTANCE, useExisting: OxPagerStepper }, { provide: PARENT_INSTANCE, useExisting: OxPagerStepper }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'group',
    '[attr.aria-label]': 'label() || null',
    '[hidden]': 'total() < 2',
    '(keydown.arrowleft)': 'step(-1)',
    '(keydown.arrowright)': 'step(1)',
  },
  hostDirectives: [Bind],
})
export class OxPagerStepper extends BaseComponent<PagerStepperPassThrough> {
  componentName = 'OxPagerStepper';
  $pcOxPagerStepper: OxPagerStepper | undefined = inject(PAGER_STEPPER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PagerStepperStyle);

  /** The version shown, from 0. */
  readonly index = input(0);
  /** How many versions there are; the stepper is hidden below 2. */
  readonly total = input(0);
  /** What is being switched (`Response`): the group's name and part of the buttons'. */
  readonly label = input('');
  /** The previous button's accessible name, already translated; default from Optimus's translation with `label`. */
  readonly previousLabel = input<string | null>(null);
  /** The next button's accessible name, already translated; default from Optimus's translation with `label`. */
  readonly nextLabel = input<string | null>(null);
  /** The visible position text (`2 of 3`), already translated; default from Optimus's translation. */
  readonly positionLabel = input<string | null>(null);
  /** The index asked for, always within 0 … total − 1. */
  readonly onChange = output<number>();

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly last = computed(() => this.total() - 1);
  protected readonly previousText = computed(() => this.previousLabel() ?? fill(this.texts().previous, { what: this.label() }).trim());
  protected readonly nextText = computed(() => this.nextLabel() ?? fill(this.texts().next, { what: this.label() }).trim());
  protected readonly positionText = computed(() => this.positionLabel() ?? fill(this.texts().position, { n: this.index() + 1, total: this.total() }));
  protected readonly buttonPt = computed(() => ({ root: this.ptm('button') }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected step(delta: number): void {
    const next = Math.max(0, Math.min(this.last(), this.index() + delta));
    if (next !== this.index() && this.total() > 1) this.onChange.emit(next);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const visible = translation[PAGER_STEPPER_TRANSLATION_KEYS.position];
    return {
      previous: aria[PAGER_STEPPER_TRANSLATION_KEYS.previous] ?? DEFAULT_TEXTS.previous,
      next: aria[PAGER_STEPPER_TRANSLATION_KEYS.next] ?? DEFAULT_TEXTS.next,
      position: typeof visible === 'string' ? visible : DEFAULT_TEXTS.position,
    };
  }
}
