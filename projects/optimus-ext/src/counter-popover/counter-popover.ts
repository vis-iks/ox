import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, inject, input, output, viewChild, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { MinusIcon } from '@openng/optimus-ui/icons/minus';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { map } from 'rxjs';
import { type CounterItem, type CounterRule, type CounterValues, stepCounter } from './counter-popover-model';
import { CounterPopoverStyle } from './counter-popover-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CounterPopoverPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  step?: Record<string, unknown>;
  value?: Record<string, unknown>;
  done?: Record<string, unknown>;
}

/**
 * The texts: the two step buttons are spoken, keys of Optimus's `translation.aria` (`{name}` is the
 * counter's label); the close button's word is a top-level key.
 */
export const COUNTER_POPOVER_TRANSLATION_KEYS = {
  fewer: 'oxCounterPopoverFewer',
  more: 'oxCounterPopoverMore',
  done: 'oxCounterPopoverDone',
} as const;

const DEFAULT_TEXTS = { fewer: 'Fewer {name}', more: 'More {name}', done: 'Done' };

const COUNTER_POPOVER_INSTANCE = new InjectionToken<OxCounterPopover>('COUNTER_POPOVER_INSTANCE');

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/**
 * A button that says how many (`2 adults · 1 child · 1 room`) and opens a popover with a minus and
 * a plus per counter, each within its own limits and, through `rule`, within each other's (never
 * more rooms than adults). Dumb: the values in, the changed values out (`onChange`). It serves
 * guests, seats, ticket types, a cart's quantities. The summary is the caller's, so it can pluralise.
 *
 * ```html
 * <ox-counter-popover [counters]="[{ key: 'adults', label: 'Adults', min: 1, max: 16 }]" [values]="{ adults: 2 }" summary="2 adults" (onChange)="set($event)" />
 * ```
 */
@Component({
  selector: 'ox-counter-popover',
  imports: [Bind, ButtonModule, MinusIcon, OxFocusBack, PlusIcon, Popover],
  template: `
    <p-button
      type="button"
      severity="secondary"
      [outlined]="true"
      [icon]="icon() ?? ''"
      [label]="summary()"
      [ariaLabel]="label() ? label() + ': ' + summary() : summary()"
      [styleClass]="cx('trigger')"
      [pt]="{ root: triggerAttributes() }"
      (onClick)="pop.toggle($event)"
    />
    <p-popover #pop appendTo="body" [ariaLabel]="label()" (onShow)="opened.set(true)" (onHide)="opened.set(false)">
      <div [class]="cx('panel')" [pBind]="ptm('panel')">
        @for (item of counters(); track item.key) {
          <div [class]="cx('row')" [pBind]="ptm('row')">
            <span [class]="cx('label')" [pBind]="ptm('label')" [id]="uid + '-' + item.key">{{ item.label }}</span>
            <p-button
              type="button"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('step')"
              [pt]="{ root: ptm('step') }"
              [disabled]="countOf(item) <= min(item)"
              [ariaLabel]="fewerText(item)"
              (onClick)="step(item, -1)"
            >
              <svg data-p-icon="minus" aria-hidden="true"></svg>
            </p-button>
            <output [class]="cx('value')" [pBind]="ptm('value')" [attr.aria-labelledby]="uid + '-' + item.key">{{ countOf(item) }}</output>
            <p-button
              type="button"
              severity="secondary"
              [text]="true"
              [rounded]="true"
              [styleClass]="cx('step')"
              [pt]="{ root: ptm('step') }"
              [disabled]="countOf(item) >= max(item)"
              [ariaLabel]="moreText(item)"
              (onClick)="step(item, 1)"
            >
              <svg data-p-icon="plus" aria-hidden="true"></svg>
            </p-button>
          </div>
        }
        <p-button type="button" size="small" [styleClass]="cx('done')" [pt]="{ root: ptm('done') }" [label]="doneLabel() ?? texts().done" (onClick)="pop.hide()" />
      </div>
    </p-popover>
  `,
  providers: [
    CounterPopoverStyle,
    { provide: COUNTER_POPOVER_INSTANCE, useExisting: OxCounterPopover },
    { provide: PARENT_INSTANCE, useExisting: OxCounterPopover },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxCounterPopover extends BaseComponent<CounterPopoverPassThrough> {
  componentName = 'OxCounterPopover';
  $pcOxCounterPopover: OxCounterPopover | undefined = inject(COUNTER_POPOVER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CounterPopoverStyle);

  /** The counters, in order; a counter's `max` may follow the other values (build the list from them). */
  readonly counters = input<readonly CounterItem[]>([]);
  /** The value of each counter, by key. */
  readonly values = input<CounterValues>({});
  /** What the button says, already translated and pluralised. */
  readonly summary = input('');
  /** What is being counted (`Guests`): the popover's name and the start of the button's spoken name. */
  readonly label = input('');
  /** An icon class for the button (`pi pi-users`). */
  readonly icon = input<string | null>(null);
  /** Keeps a dependency between counters. */
  readonly rule = input<CounterRule | null>(null);
  /** Already-translated replacement for the close button's word. */
  readonly doneLabel = input<string | null>(null);

  /** The values after a step. */
  readonly onChange = output<CounterValues>();

  private readonly popover = viewChild.required(Popover);
  protected readonly uid = `ox-counter-popover-${++nextId}`;
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly opened = signal(false);

  /** What the button says about the panel, over what `pt` gives it. */
  protected triggerAttributes(): Record<string, unknown> {
    return { ...(this.ptm('trigger') as Record<string, unknown> | undefined), 'aria-haspopup': 'dialog', 'aria-expanded': this.opened() };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Closes the popover. */
  hide(): void {
    this.popover().hide();
  }

  protected countOf(item: CounterItem): number {
    return this.values()[item.key] ?? item.min ?? 0;
  }

  protected min(item: CounterItem): number {
    return item.min ?? 0;
  }

  protected max(item: CounterItem): number {
    return item.max ?? Number.POSITIVE_INFINITY;
  }

  protected fewerText(item: CounterItem): string {
    return fill(this.texts().fewer, { name: item.label });
  }

  protected moreText(item: CounterItem): string {
    return fill(this.texts().more, { name: item.label });
  }

  protected step(item: CounterItem, by: number): void {
    const next = stepCounter(this.counters(), this.values(), item.key, by, this.rule());
    if (next !== this.values()) this.onChange.emit(next);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const done = translation[COUNTER_POPOVER_TRANSLATION_KEYS.done];
    return {
      fewer: aria[COUNTER_POPOVER_TRANSLATION_KEYS.fewer] ?? DEFAULT_TEXTS.fewer,
      more: aria[COUNTER_POPOVER_TRANSLATION_KEYS.more] ?? DEFAULT_TEXTS.more,
      done: typeof done === 'string' ? done : DEFAULT_TEXTS.done,
    };
  }
}
