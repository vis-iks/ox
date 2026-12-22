import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { type DepthLadderRow, type DepthLevel, buildDepthLadder } from './depth-ladder-model';
import { DepthLadderStyle } from './depth-ladder-style';

export type DepthLadderSeverity = 'primary' | 'secondary' | 'success' | 'warn' | 'danger';

/** Attributes for each element, through `pt` (`{ row: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface DepthLadderPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  table?: Record<string, unknown>;
  header?: Record<string, unknown>;
  row?: Record<string, unknown>;
  valueCell?: Record<string, unknown>;
  button?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  spread?: Record<string, unknown>;
  note?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/** What a row's spoken text is built from. */
export interface DepthLadderRowText {
  readonly row: DepthLadderRow;
  /** The side's name (`upperLabel` or `lowerLabel`). */
  readonly side: string;
  readonly value: string;
  readonly size: string;
  readonly total: string;
}

/**
 * The texts it shows or speaks. Spoken ones are keys of Optimus's `translation.aria` (`label`, the
 * table's name; `row` with `{side}`, `{value}`, `{size}`, `{total}`; `upper` and `lower`, the side
 * names); visible ones are top-level keys of the translation (`value`, `size` and `total`, the column
 * headers; `spread` with `{spread}` and `{ratio}`; `noSpread`; `empty`). Set them with `Optimus.setTranslation`.
 */
export const DEPTH_LADDER_TRANSLATION_KEYS = {
  label: 'oxDepthLadderLabel',
  row: 'oxDepthLadderRow',
  upper: 'oxDepthLadderUpper',
  lower: 'oxDepthLadderLower',
  value: 'oxDepthLadderValue',
  size: 'oxDepthLadderSize',
  total: 'oxDepthLadderTotal',
  spread: 'oxDepthLadderSpread',
  noSpread: 'oxDepthLadderNoSpread',
  empty: 'oxDepthLadderEmpty',
} as const;

const DEFAULT_TEXTS = {
  label: 'Depth ladder',
  row: '{side} {value}, size {size}, total {total}',
  upper: 'Upper',
  lower: 'Lower',
  value: 'Price',
  size: 'Size',
  total: 'Total',
  spread: 'Spread {spread} ({ratio})',
  noSpread: 'No spread: one side is empty',
  empty: 'No levels',
};

type DepthLadderTexts = typeof DEFAULT_TEXTS;

const DEPTH_LADDER_INSTANCE = new InjectionToken<OxDepthLadder>('DEPTH_LADDER_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A depth ladder: two sides of levels (a value and a size) with the cumulative total and a depth
 * bar behind each, the spread between them. The upper side lists the highest value first, so its
 * nearest level sits just above the spread; the lower side the nearest first. A level is a button
 * and a click on its row emits its value through `onSelect`, to prefill a form or filter a list.
 * It serves anything with two sides facing a gap: an order book (asks above, bids below), a
 * marketplace's offers and requests, an auction's bids.
 *
 * ```html
 * <ox-depth-ladder [upper]="asks" [lower]="bids" upperLabel="Ask" lowerLabel="Bid" (onSelect)="price.set($event)" />
 * ```
 */
@Component({
  selector: 'ox-depth-ladder',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @let data = ladder();
    @let texts = texts$();
    <table [class]="cx('table')" [pBind]="ptm('table')" [attr.aria-label]="label() ?? texts.label">
      <thead>
        <tr>
          <th scope="col" [class]="cx('header')" [pBind]="ptm('header')">{{ valueHeader() ?? texts.value }}</th>
          <th scope="col" [class]="cx('header')" [pBind]="ptm('header')">{{ sizeHeader() ?? texts.size }}</th>
          <th scope="col" [class]="cx('header')" [pBind]="ptm('header')">{{ totalHeader() ?? texts.total }}</th>
        </tr>
      </thead>
      <tbody>
        @for (row of data.upper; track row.value) {
          <ng-container *ngTemplateOutlet="level; context: { $implicit: row, texts }" />
        }
        <tr>
          <td colspan="3" [class]="cx('spread')" [pBind]="ptm('spread')">
            <div [class]="cx('spreadInner')">
              <span>{{ spreadText(texts) }}</span>
              @if (spreadNote()) {
                <span [class]="cx('note')" [pBind]="ptm('note')">{{ spreadNote() }}</span>
              }
            </div>
          </td>
        </tr>
        @for (row of data.lower; track row.value) {
          <ng-container *ngTemplateOutlet="level; context: { $implicit: row, texts }" />
        }
        @if (data.upper.length === 0 && data.lower.length === 0) {
          <tr>
            <td colspan="3" [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts.empty }}</td>
          </tr>
        }
      </tbody>
    </table>
    <ng-template #level let-row let-texts="texts">
      <tr
        [class]="cx('row', { severity: severityOf(row), selected: row.value === selected() })"
        [pBind]="ptm('row')"
        [style.--ox-depth-ladder-depth]="row.depth"
        (click)="onSelect.emit(row.value)"
      >
        <td [class]="cx('valueCell')" [pBind]="ptm('valueCell')">
          <button
            type="button"
            [class]="cx('button')"
            [pBind]="ptm('button')"
            [attr.aria-pressed]="row.value === selected()"
            [attr.aria-label]="rowText(texts, row)"
          >
            {{ formatValue()(row.value) }}
          </button>
        </td>
        <td [class]="cx('cell')" [pBind]="ptm('cell')">{{ formatSize()(row.size) }}</td>
        <td [class]="cx('cell', { total: true })" [pBind]="ptm('cell')">{{ formatSize()(row.total) }}</td>
      </tr>
    </ng-template>
  `,
  providers: [
    DepthLadderStyle,
    { provide: DEPTH_LADDER_INSTANCE, useExisting: OxDepthLadder },
    { provide: PARENT_INSTANCE, useExisting: OxDepthLadder },
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDepthLadder extends BaseComponent<DepthLadderPassThrough> {
  componentName = 'OxDepthLadder';
  $pcOxDepthLadder: OxDepthLadder | undefined = inject(DEPTH_LADDER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DepthLadderStyle);

  /** The side above the spread (asks, offers): the lowest value is nearest to the spread. */
  readonly upper = input<readonly DepthLevel[]>([]);
  /** The side below the spread (bids, requests): the highest value is nearest to the spread. */
  readonly lower = input<readonly DepthLevel[]>([]);
  /** Levels shown per side. */
  readonly levels = input(8);
  /** The selected level's value; its row is marked pressed. */
  readonly selected = input<number | null>(null);
  /** The colour of the upper side's rows; `danger` by default. */
  readonly upperSeverity = input<DepthLadderSeverity>('danger');
  /** The colour of the lower side's rows; `success` by default. */
  readonly lowerSeverity = input<DepthLadderSeverity>('success');
  /** The upper side's name in a row's spoken text (`Ask`); default from the translation. */
  readonly upperLabel = input<string | null>(null);
  /** The lower side's name in a row's spoken text (`Bid`). */
  readonly lowerLabel = input<string | null>(null);
  /** The table's accessible name; default from the translation. */
  readonly label = input<string | null>(null);
  /** The value column's header (`Price`), already translated; `null` takes the translation. */
  readonly valueHeader = input<string | null>(null);
  /** The size column's header, already translated; `null` takes the translation. */
  readonly sizeHeader = input<string | null>(null);
  /** The running-total column's header, already translated; `null` takes the translation. */
  readonly totalHeader = input<string | null>(null);
  /** Shown instead of the translated text when there is no level. */
  readonly emptyText = input<string | null>(null);
  /** A small tag in the spread row (`Simulated`). */
  readonly spreadNote = input<string | null>(null);
  /** Builds a row's spoken text itself, for a language the one template does not fit. */
  readonly rowLabel = input<((text: DepthLadderRowText) => string) | null>(null);
  /** How a level's value reads; by default `Intl.NumberFormat` in `locale`. */
  readonly valueFormatter = input<((value: number) => string) | null>(null);
  /** How a size or total reads. */
  readonly sizeFormatter = input<((value: number) => string) | null>(null);
  /** How the spread over the mid value reads (`0.01%`). */
  readonly ratioFormatter = input<((ratio: number) => string) | null>(null);
  /** The language of the default formatters (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  /** A level was pressed: its value. */
  readonly onSelect = output<number>();

  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), {
    initialValue: this.readTexts(),
  });

  protected readonly ladder = computed(() => buildDepthLadder(this.upper(), this.lower(), this.levels()));

  protected readonly formatValue = computed(() => {
    const custom = this.valueFormatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 8 });
    return (value: number) => number.format(value);
  });

  protected readonly formatSize = computed(() => {
    const custom = this.sizeFormatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { maximumFractionDigits: 3 });
    return (value: number) => number.format(value);
  });

  protected readonly formatRatio = computed(() => {
    const custom = this.ratioFormatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { style: 'percent', maximumFractionDigits: 3 });
    return (value: number) => number.format(value);
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected severityOf(row: DepthLadderRow): DepthLadderSeverity {
    return row.side === 'upper' ? this.upperSeverity() : this.lowerSeverity();
  }

  protected spreadText(texts: DepthLadderTexts): string {
    const data = this.ladder();
    if (data.spread === null) return texts.noSpread;
    return fill(texts.spread, {
      spread: this.formatValue()(data.spread),
      ratio: data.spreadRatio === null ? '' : this.formatRatio()(data.spreadRatio),
    });
  }

  protected rowText(texts: DepthLadderTexts, row: DepthLadderRow): string {
    const parts: DepthLadderRowText = {
      row,
      side: (row.side === 'upper' ? this.upperLabel() : this.lowerLabel()) ?? (row.side === 'upper' ? texts.upper : texts.lower),
      value: this.formatValue()(row.value),
      size: this.formatSize()(row.size),
      total: this.formatSize()(row.total),
    };
    const custom = this.rowLabel();
    return custom ? custom(parts) : fill(texts.row, parts as unknown as Record<string, string>);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): DepthLadderTexts {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = (key: string): string | undefined => (typeof translation[key] === 'string' ? (translation[key] as string) : undefined);
    const keys = DEPTH_LADDER_TRANSLATION_KEYS;
    return {
      label: aria[keys.label] ?? DEFAULT_TEXTS.label,
      row: aria[keys.row] ?? DEFAULT_TEXTS.row,
      upper: aria[keys.upper] ?? DEFAULT_TEXTS.upper,
      lower: aria[keys.lower] ?? DEFAULT_TEXTS.lower,
      value: top(keys.value) ?? DEFAULT_TEXTS.value,
      size: top(keys.size) ?? DEFAULT_TEXTS.size,
      total: top(keys.total) ?? DEFAULT_TEXTS.total,
      spread: top(keys.spread) ?? DEFAULT_TEXTS.spread,
      noSpread: top(keys.noSpread) ?? DEFAULT_TEXTS.noSpread,
      empty: top(keys.empty) ?? DEFAULT_TEXTS.empty,
    };
  }
}
