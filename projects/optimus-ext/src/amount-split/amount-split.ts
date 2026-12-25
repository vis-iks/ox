import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, forwardRef, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { fillText, readMapTexts } from 'optimus-ext/geo';
import { map } from 'rxjs';
import { type AmountSplit, type SplitParty, type SplitWay, splitAmount, splitAs, splitLeft } from './amount-split-model';
import { AmountSplitStyle } from './amount-split-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface AmountSplitPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  ways?: Record<string, unknown>;
  list?: Record<string, unknown>;
  row?: Record<string, unknown>;
  name?: Record<string, unknown>;
  field?: Record<string, unknown>;
  part?: Record<string, unknown>;
  foot?: Record<string, unknown>;
}

/** The texts, as keys of Optimus's `translation`; `{amount}`, `{count}` and `{name}` are filled in. The names of the fields (`ways`, `sharesOf`, `amountOf`) are under `translation.aria`. */
export const AMOUNT_SPLIT_TRANSLATION_KEYS = {
  even: 'oxAmountSplitEven',
  shares: 'oxAmountSplitShares',
  amounts: 'oxAmountSplitAmounts',
  each: 'oxAmountSplitEach',
  about: 'oxAmountSplitAbout',
  left: 'oxAmountSplitLeft',
  over: 'oxAmountSplitOver',
  nobody: 'oxAmountSplitNobody',
  complete: 'oxAmountSplitComplete',
  ways: 'oxAmountSplitWays',
  sharesOf: 'oxAmountSplitSharesOf',
  amountOf: 'oxAmountSplitAmountOf',
} as const;
type TextKey = keyof typeof AMOUNT_SPLIT_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  even: 'Evenly',
  shares: 'By shares',
  amounts: 'Exact amounts',
  each: '{amount} each, for {count}',
  about: 'About {amount} each, for {count}',
  left: '{amount} still to divide',
  over: '{amount} too much',
  nobody: 'Nobody is in yet',
  complete: 'All of it is divided',
  ways: 'How to divide it',
  sharesOf: 'Shares of {name}',
  amountOf: 'Amount of {name}',
};

/** What a slot for somebody gets. */
export interface AmountSplitPartyContext<T extends SplitParty = SplitParty> {
  readonly $implicit: T;
  /** Whether they take a part. */
  readonly included: boolean;
}

/** Draws who takes a part, in place of the name: a face beside it, a job under it. */
@Directive({ selector: 'ng-template[oxAmountSplitParty]' })
export class OxAmountSplitParty {
  readonly template = inject<TemplateRef<AmountSplitPartyContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxAmountSplitParty, context: unknown): context is AmountSplitPartyContext {
    void context;
    return true;
  }
}

/** The split changed: the new value, and what is not divided yet. */
export interface AmountSplitChangeEvent {
  readonly value: AmountSplit;
  readonly left: number;
}

const AMOUNT_SPLIT_INSTANCE = new InjectionToken<OxAmountSplit>('AMOUNT_SPLIT_INSTANCE');

export const AMOUNT_SPLIT_VALUE_ACCESSOR = { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => OxAmountSplit), multi: true };

/**
 * Divides an amount between people: evenly between those who are ticked, by shares, or in exact amounts. It
 * shows what everybody takes, to the cent, and says what is still to divide. A form control (`ngModel`,
 * `formControl`) like every Optimus input; its value says how it is divided, so a new amount divides itself
 * again. `splitAmount` gives the amounts, `settleUp` who pays whom in the end.
 *
 * ```html
 * <ox-amount-split [amount]="86.4" currency="EUR" [parties]="people" [(ngModel)]="split" />
 * ```
 */
@Component({
  selector: 'ox-amount-split',
  imports: [Bind, Checkbox, FormsModule, InputNumber, NgTemplateOutlet, SelectButton],
  template: `
    @if (ways().length > 1) {
      <p-selectbutton
        size="small"
        [class]="cx('ways')"
        [pBind]="ptm('ways')"
        [ariaLabel]="texts().ways"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [options]="$any(ways())"
        [disabled]="$disabled()"
        [ngModel]="way()"
        [ngModelOptions]="{ standalone: true }"
        (ngModelChange)="turn($event)"
      />
    }
    <ul [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="ariaLabel() ?? texts().ways">
      @for (row of rows(); track row.party.id) {
        <li [class]="cx('row', { out: !row.included })" [pBind]="ptm('row')">
          <p-checkbox [binary]="true" [inputId]="uid + row.party.id" [disabled]="$disabled()" [ngModel]="row.included" [ngModelOptions]="{ standalone: true }" (ngModelChange)="include(row.party.id, $event)" />
          <label [class]="cx('name')" [pBind]="ptm('name')" [for]="uid + row.party.id">
            @if (ownParty(); as own) { <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row.party, included: row.included }" /> } @else { {{ row.party.name }} }
          </label>
          @if (way() === 'shares') {
            <p-inputnumber size="small" [class]="cx('field', { way: 'shares' })" [pBind]="ptm('field')" showButtons buttonLayout="horizontal" incrementButtonIcon="pi pi-plus" decrementButtonIcon="pi pi-minus" [min]="0" [max]="99" [ariaLabel]="fill(texts().sharesOf, row.party.name)" [disabled]="$disabled()" [ngModel]="row.value" [ngModelOptions]="{ standalone: true }" (onInput)="put(row.party.id, $event.value)" />
          }
          @if (way() === 'amounts') {
            <p-inputnumber size="small" [class]="cx('field')" [pBind]="ptm('field')" mode="currency" [currency]="currency()" [locale]="locale()" [min]="0" [minFractionDigits]="decimals()" [maxFractionDigits]="decimals()" [ariaLabel]="fill(texts().amountOf, row.party.name)" [disabled]="$disabled()" [ngModel]="row.value || null" [ngModelOptions]="{ standalone: true }" (onInput)="put(row.party.id, $event.value)" />
          } @else {
            <span [class]="cx('part')" [pBind]="ptm('part')">{{ money(row.part) }}</span>
          }
        </li>
      }
    </ul>
    <p [class]="cx('foot', { problem: !!left() })" [pBind]="ptm('foot')" role="status">{{ summary() }}</p>
  `,
  providers: [AMOUNT_SPLIT_VALUE_ACCESSOR, AmountSplitStyle, { provide: AMOUNT_SPLIT_INSTANCE, useExisting: OxAmountSplit }, { provide: PARENT_INSTANCE, useExisting: OxAmountSplit }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxAmountSplit<T extends SplitParty = SplitParty> extends BaseEditableHolder<AmountSplitPassThrough> {
  componentName = 'OxAmountSplit';
  $pcOxAmountSplit: OxAmountSplit | undefined = inject(AMOUNT_SPLIT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(AmountSplitStyle);

  /** What is divided. */
  readonly amount = input.required<number>();
  /** Who can take a part, in order. */
  readonly parties = input.required<readonly T[]>();
  /** The currency of the amounts, as in `Intl.NumberFormat`: it also says how many decimals there are. */
  readonly currency = input('EUR');
  /** The language of the amounts (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** The ways to divide it that are offered; with one, there is no choice to make. */
  readonly offered = input<readonly SplitWay[]>(['even', 'shares', 'amounts']);
  /** The name of the list of people, already translated. */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** `oxAmountSplitParty` as an input, for a wrapper that passes its own content on. */
  readonly partyTemplate = input<TemplateRef<AmountSplitPartyContext> | null>(null);
  /** The viewer changed the split. */
  readonly onChange = output<AmountSplitChangeEvent>();

  private readonly partyChild = contentChild(OxAmountSplitParty);
  protected readonly ownParty = computed(() => this.partyTemplate() ?? this.partyChild()?.template ?? null);
  protected readonly uid = `ox-amount-split-${++made}-`;
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly format = computed(() => new Intl.NumberFormat(this.locale(), { style: 'currency', currency: this.currency(), currencyDisplay: 'narrowSymbol' }));
  protected readonly decimals = computed(() => this.format().resolvedOptions().maximumFractionDigits ?? 2);
  /** Without a value yet, everybody is in. */
  private readonly split = computed<AmountSplit>(() => (this.modelValue() as AmountSplit | null | undefined) ?? { way: 'even', parts: Object.fromEntries(this.parties().map(({ id }) => [id, 1])) });
  /** How it is divided now. */
  readonly way = computed(() => this.split().way);
  protected readonly ways = computed(() => this.offered().map((value) => ({ value, label: this.texts()[value] })));
  protected readonly rows = computed(() => {
    const [split, parts] = [this.split(), splitAmount(this.amount(), this.split(), this.decimals())];
    return this.parties().map((party) => ({ party, value: split.parts[party.id] ?? 0, included: (split.parts[party.id] ?? 0) > 0, part: parts[party.id] ?? 0 }));
  });
  /** What is not divided yet; below zero it is too much. */
  readonly left = computed(() => splitLeft(this.amount(), this.split(), this.decimals()));
  protected readonly summary = computed(() => {
    const [texts, left] = [this.texts(), this.left()];
    const included = this.rows().filter((row) => row.included);
    if (!included.length) return texts.nobody;
    if (left) return fillText(left > 0 ? texts.left : texts.over, { amount: this.money(Math.abs(left)) });
    if (this.way() !== 'even') return texts.complete;
    const [least, most] = [Math.min(...included.map(({ part }) => part)), Math.max(...included.map(({ part }) => part))];
    return fillText(least === most ? texts.each : texts.about, { amount: this.money(least), count: included.length });
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(value);
  }

  protected turn(way: SplitWay): void {
    this.write(splitAs(way, this.amount(), this.split(), this.decimals()));
  }
  /** Ticking somebody with exact amounts gives them what is left. */
  protected include(id: string, on: boolean): void {
    this.put(id, !on ? 0 : this.way() === 'amounts' ? Math.max(this.left(), 1 / 10 ** this.decimals()) : 1);
  }
  protected put(id: string, part: number | string | null | undefined): void {
    this.write({ way: this.way(), parts: { ...this.split().parts, [id]: Math.max(0, Number(part) || 0) } });
  }
  protected money(amount: number): string {
    return this.format().format(amount);
  }
  protected fill(text: string, name: string): string {
    return fillText(text, { name });
  }

  private write(value: AmountSplit): void {
    if (this.$disabled()) return;
    this.writeModelValue(value);
    this.onModelChange(value);
    this.onModelTouched();
    this.onChange.emit({ value, left: this.left() });
  }
  private readTexts(): Readonly<Record<TextKey, string>> {
    return readMapTexts(this.config.translation, AMOUNT_SPLIT_TRANSLATION_KEYS, DEFAULT_TEXTS, ['ways', 'sharesOf', 'amountOf']);
  }
}
let made = 0;
