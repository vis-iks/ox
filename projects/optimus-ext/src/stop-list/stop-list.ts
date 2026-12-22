import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { StopListStyle } from './stop-list-style';

/** What a stop's template gets: the stop, where it is in the list, and whether it is the first or the last. */
export interface OxStopContext<T> {
  readonly $implicit: T;
  readonly index: number;
  readonly first: boolean;
  readonly last: boolean;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface StopListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  mark?: Record<string, unknown>;
  way?: Record<string, unknown>;
  stop?: Record<string, unknown>;
  action?: Record<string, unknown>;
  swap?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/** The spoken names of the first and last stop and of the swap buttons (`{a}`, `{b}`): keys of Optimus's `translation.aria`. */
export const STOP_LIST_TRANSLATION_KEYS = { start: 'oxStopListStart', end: 'oxStopListEnd', swap: 'oxStopListSwap' } as const;

const DEFAULT_TEXTS = { start: 'Start', end: 'End', swap: 'Swap stops {a} and {b}' };

const STOP_LIST_INSTANCE = new InjectionToken<OxStopList>('STOP_LIST_INSTANCE');

/**
 * Stops one under the other, joined by a dotted line: a ring at the first, small rings between, a
 * pin at the last, and the content of each stop is the caller's `<ng-template #stop>` (a field, a
 * name with a remove button). The first and the last are flagged for screen readers too. For exactly
 * two stops an action button (swap them, say) sits centred on the line between; give it a label to
 * show it. `swappable` puts a button between every two stops, however many there are, to change their
 * order. One grid, so every row's content shares the same two edges; a form that lines more
 * controls up under it uses the same columns (the mark width and the action width are the CSS
 * variables `--ox-stop-list-mark-width` and `--ox-stop-list-action-width`).
 *
 * ```html
 * <ox-stop-list [stops]="['from', 'to']" actionLabel="Swap" (onAction)="swap()">
 *   <ng-template #stop let-end><input [placeholder]="end" /></ng-template>
 * </ox-stop-list>
 * ```
 */
@Component({
  selector: 'ox-stop-list',
  imports: [Bind, NgTemplateOutlet, ButtonModule],
  template: `
    @let texts = texts$();
    @for (stop of stops(); track $index; let index = $index, first = $first, last = $last) {
      <i
        [class]="cx('mark', { first, last }) + ' ' + (last && !first ? endIcon() : first ? startIcon() : viaIcon())"
        [pBind]="ptm('mark')"
        [style.grid-row]="index + 1"
        aria-hidden="true"
      ></i>
      @if (!last) {
        <span [class]="cx('way')" [pBind]="ptm('way')" [style.grid-row]="index + 1 + ' / ' + (index + 3)" aria-hidden="true"></span>
      }
      <div [class]="cx('stop')" [pBind]="ptm('stop')" [style.grid-row]="index + 1">
        @if (first || last) {
          <span [class]="cx('hidden')" [pBind]="ptm('hidden')">{{ first ? (startLabel() ?? texts.start) : (endLabel() ?? texts.end) }}</span>
        }
        <ng-container [ngTemplateOutlet]="activeTemplate()" [ngTemplateOutletContext]="{ $implicit: stop, index, first, last }" />
      </div>
    }
    @if (swappable() && !hasAction()) {
      @for (stop of stops().slice(1); track $index; let index = $index) {
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [text]="true"
          [rounded]="true"
          [icon]="actionIcon()"
          [class]="cx('swap')"
          [style.grid-row]="index + 1 + ' / ' + (index + 3)"
          [ariaLabel]="swapWords(index)"
          [attr.title]="swapWords(index)"
          [pt]="swapPt()"
          (onClick)="onSwap.emit(index)"
        />
      }
    }
    @if (hasAction()) {
      <p-button
        type="button"
        severity="secondary"
        [text]="true"
        [rounded]="true"
        [icon]="actionIcon()"
        [styleClass]="cx('action')"
        [ariaLabel]="actionLabel()"
        [attr.title]="actionHint() ?? actionLabel()"
        [pt]="actionPt()"
        (onClick)="onAction.emit()"
      />
    }
  `,
  providers: [StopListStyle, { provide: STOP_LIST_INSTANCE, useExisting: OxStopList }, { provide: PARENT_INSTANCE, useExisting: OxStopList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root', { hasAction: hasAction() || (swappable() && stops().length > 1) })", '[style.--ox-stop-list-rows]': 'stops().length' },
  hostDirectives: [Bind],
})
export class OxStopList<T = unknown> extends BaseComponent<StopListPassThrough> {
  componentName = 'OxStopList';
  $pcOxStopList: OxStopList | undefined = inject(STOP_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(StopListStyle);

  /** The stops in order, of any type; the first is the start, the last the end. Drawn with the `stop` template. */
  readonly stops = input<readonly T[]>([]);
  /** The icon class of the first stop's mark (a ring). */
  readonly startIcon = input('pi pi-circle');
  /** The icon class of the marks between. */
  readonly viaIcon = input('pi pi-circle');
  /** The icon class of the last stop's mark (a pin). */
  readonly endIcon = input('pi pi-map-marker');
  /** The action button's name; shown only for exactly two stops. Leave empty for no button. */
  readonly actionLabel = input('');
  /** The action button's icon class. */
  readonly actionIcon = input('pi pi-sort-alt');
  /** The action button's tooltip; its name when absent. */
  readonly actionHint = input<string | null>(null);
  /** The first and last stop's spoken names; default from the translation. */
  readonly startLabel = input<string | null>(null);
  /** The spoken name of the last stop's mark; the default from the translation when `null`. */
  readonly endLabel = input<string | null>(null);
  /** A template to use instead of a projected `<ng-template #stop>`. */
  readonly template = input<TemplateRef<OxStopContext<T>> | null>(null);
  /** A button between every two stops, to exchange them (`onSwap`). With two stops and an `actionLabel` the action button takes its place. */
  readonly swappable = input(false, { transform: booleanAttribute });
  /** The action button was pressed. */
  readonly onAction = output<void>();
  /** Exchange the stop at this index with the one after it. */
  readonly onSwap = output<number>();

  /** `<ng-template #stop let-stop>`: what each stop shows; its context is the stop, its `index`, `first` and `last`. */
  private readonly projected = contentChild<TemplateRef<OxStopContext<T>>>('stop');
  protected readonly activeTemplate = computed(() => this.template() ?? this.projected() ?? null);
  protected readonly hasAction = computed(() => this.stops().length === 2 && this.actionLabel() !== '');
  protected readonly actionPt = computed(() => ({ root: this.ptm('action') }));
  protected readonly swapPt = computed(() => ({ root: this.ptm('swap') }));
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** "Swap stops 1 and 2". */
  protected swapWords(index: number): string {
    return this.texts$().swap.replace('{a}', String(index + 1)).replace('{b}', String(index + 2));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { start: aria[STOP_LIST_TRANSLATION_KEYS.start] ?? DEFAULT_TEXTS.start, end: aria[STOP_LIST_TRANSLATION_KEYS.end] ?? DEFAULT_TEXTS.end, swap: aria[STOP_LIST_TRANSLATION_KEYS.swap] ?? DEFAULT_TEXTS.swap };
  }
}
