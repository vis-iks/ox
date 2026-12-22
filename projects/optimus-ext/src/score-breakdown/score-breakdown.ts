import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ScoreBreakdownStyle } from './score-breakdown-style';

/** One bar: what it measures (already in the reader's language) and its value out of `max`. */
export interface ScoreBreakdownCategory {
  readonly label: string;
  readonly value: number;
}

/** Attributes for each element, through `pt` (`{ bar: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface ScoreBreakdownPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  score?: Record<string, unknown>;
  text?: Record<string, unknown>;
  label?: Record<string, unknown>;
  caption?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  itemLabel?: Record<string, unknown>;
  value?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  fill?: Record<string, unknown>;
}

const SCORE_BREAKDOWN_INSTANCE = new InjectionToken<OxScoreBreakdown>('SCORE_BREAKDOWN_INSTANCE');

/**
 * An overall score and a bar per category out of a maximum, the highest bar marked: how a review
 * site shows what a place is good at, or a rubric what a submission did well. It has no texts of
 * its own: the verdict (`scoreLabel`, "Superb") and the line under it (`caption`, "1,284 reviews")
 * come from the caller, in the caller's language. Each bar is a `role="meter"` named by its label.
 *
 * ```html
 * <ox-score-breakdown [score]="8.7" scoreLabel="Fabulous" caption="1,284 reviews"
 *   [categories]="[{ label: 'Staff', value: 9.2 }, { label: 'Location', value: 8.4 }]" />
 * ```
 */
@Component({
  selector: 'ox-score-breakdown',
  imports: [Bind],
  template: `
    <div [class]="cx('header')" [pBind]="ptm('header')">
      <span [class]="cx('score')" [pBind]="ptm('score')">{{ format()(score()) }}</span>
      @if (scoreLabel() || caption()) {
        <span [class]="cx('text')" [pBind]="ptm('text')">
          @if (scoreLabel()) {
            <strong [class]="cx('label')" [pBind]="ptm('label')">{{ scoreLabel() }}</strong>
          }
          @if (caption()) {
            <span [class]="cx('caption')" [pBind]="ptm('caption')">{{ caption() }}</span>
          }
        </span>
      }
    </div>
    @if (categories().length) {
      <ul [class]="cx('list')" [pBind]="ptm('list')">
        @for (c of categories(); track $index) {
          <li [class]="cx('item')" [pBind]="ptm('item')">
            <span [class]="cx('itemLabel')" [pBind]="ptm('itemLabel')">{{ c.label }}</span>
            <span [class]="cx('value')" [pBind]="ptm('value')">{{ format()(c.value) }}</span>
            <span
              [class]="cx('bar')"
              [pBind]="ptm('bar')"
              role="meter"
              [attr.aria-valuenow]="c.value"
              aria-valuemin="0"
              [attr.aria-valuemax]="max()"
              [attr.aria-valuetext]="format()(c.value)"
              [attr.aria-label]="c.label"
            >
              <span
                [class]="cx('fill')"
                [class.ox-score-breakdown-fill-top]="highlightTop() && c.value === top()"
                [pBind]="ptm('fill')"
                [style.width.%]="percent(c.value)"
              ></span>
            </span>
          </li>
        }
      </ul>
    }
  `,
  providers: [ScoreBreakdownStyle, { provide: SCORE_BREAKDOWN_INSTANCE, useExisting: OxScoreBreakdown }, { provide: PARENT_INSTANCE, useExisting: OxScoreBreakdown }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxScoreBreakdown extends BaseComponent<ScoreBreakdownPassThrough> {
  componentName = 'OxScoreBreakdown';
  $pcOxScoreBreakdown: OxScoreBreakdown | undefined = inject(SCORE_BREAKDOWN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ScoreBreakdownStyle);

  /** The overall score, out of `max`. */
  readonly score = input(0);
  /** What a full bar is. */
  readonly max = input(10);
  /** The bars, one per category, in this order; each value is out of `max`. */
  readonly categories = input<readonly ScoreBreakdownCategory[]>([]);
  /** The verdict next to the score ("Superb"), already translated. */
  readonly scoreLabel = input('');
  /** The muted line under it ("1,284 reviews"), already translated. */
  readonly caption = input('');
  /** Mark the highest category(ies) in the success colour. */
  readonly highlightTop = input(true, { transform: booleanAttribute });
  /** How a number reads; by default `Intl.NumberFormat` in `locale` with one decimal. */
  readonly formatter = input<((value: number) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);

  protected readonly format = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const number = new Intl.NumberFormat(this.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    return (value: number) => number.format(value);
  });

  protected readonly top = computed(() => Math.max(...this.categories().map((c) => c.value)));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** `value` as a per cent of `max`, clamped to 0-100. */
  protected percent(value: number): number {
    const max = this.max();
    if (!Number.isFinite(value) || !(max > 0)) return 0;
    return Math.min(100, Math.max(0, (value / max) * 100));
  }
}
