import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TimesIcon } from '@openng/optimus-ui/icons/times';
import { ToolbarModule } from '@openng/optimus-ui/toolbar';
import { map } from 'rxjs';
import { SelectionBarStyle } from './selection-bar-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SelectionBarPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  toolbar?: Record<string, unknown>;
  start?: Record<string, unknown>;
  count?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  end?: Record<string, unknown>;
}

/**
 * The texts it speaks and shows, as keys of Optimus's `translation`: the group's name is under
 * `aria`; the visible texts are top-level keys (`{count}` and `{total}` are filled in).
 */
export const SELECTION_BAR_TRANSLATION_KEYS = {
  region: 'oxSelectionBarRegion',
  selected: 'oxSelectionBarSelected',
  selectedOf: 'oxSelectionBarSelectedOf',
  selectAll: 'oxSelectionBarSelectAll',
  clear: 'oxSelectionBarClear',
} as const;

const DEFAULT_TEXTS = {
  region: 'Bulk actions',
  selected: '{count} selected',
  selectedOf: '{count} of {total} selected',
  selectAll: 'Select all {total}',
  clear: 'Clear selection',
};

const SELECTION_BAR_INSTANCE = new InjectionToken<OxSelectionBar>('SELECTION_BAR_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * The strip that appears while rows are selected: "3 of 120 selected", the page's actions for them
 * (projected `p-button`s), "Select all 120" when asked, and "Clear selection". Nothing is drawn at
 * `count` 0. The count is a polite live region. `floating` makes it a pill over the bottom edge of
 * the nearest positioned ancestor (a list, a board). It holds no selection: the caller does.
 *
 * ```html
 * <ox-selection-bar [count]="selected().length" [total]="rows().length" (onClear)="selected.set([])">
 *   <p-button label="Resolve" size="small" (onClick)="resolve()" />
 * </ox-selection-bar>
 * ```
 */
@Component({
  selector: 'ox-selection-bar',
  imports: [Bind, ButtonModule, ToolbarModule, TimesIcon],
  template: `
    @if (count() > 0) {
      <p-toolbar [styleClass]="cx('toolbar')" [pt]="toolbarPt()">
        <ng-template #start>
          <div [class]="cx('start')" [pBind]="ptm('start')">
            <span [class]="cx('count')" [pBind]="ptm('count')" role="status">{{ countText() }}</span>
            <span [class]="cx('actions')" [pBind]="ptm('actions')" role="group" [attr.aria-label]="regionText()">
              <ng-content />
            </span>
          </div>
        </ng-template>
        <ng-template #end>
          <div [class]="cx('end')" [pBind]="ptm('end')">
            @if (total() !== null && count() < total()! && selectAllVisible()) {
              <p-button type="button" size="small" severity="secondary" [text]="true" [label]="selectAllText()" (onClick)="onSelectAll.emit()" />
            }
            <p-button type="button" size="small" severity="secondary" [text]="true" (onClick)="onClear.emit()">
              <svg data-p-icon="times" class="p-button-icon p-button-icon-left" aria-hidden="true"></svg>
              <span class="p-button-label">{{ clearText() }}</span>
            </p-button>
          </div>
        </ng-template>
      </p-toolbar>
    }
  `,
  providers: [SelectionBarStyle, { provide: SELECTION_BAR_INSTANCE, useExisting: OxSelectionBar }, { provide: PARENT_INSTANCE, useExisting: OxSelectionBar }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'region',
    '[attr.aria-label]': 'regionText()',
    '[hidden]': 'count() < 1',
  },
  hostDirectives: [Bind],
})
export class OxSelectionBar extends BaseComponent<SelectionBarPassThrough> {
  componentName = 'OxSelectionBar';
  $pcOxSelectionBar: OxSelectionBar | undefined = inject(SELECTION_BAR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SelectionBarStyle);

  /** How many rows are selected; the bar is empty at 0. */
  readonly count = input(0);
  /** How many rows there are to select, for "3 of 120 selected". */
  readonly total = input<number | null>(null);
  /** Offer "Select all N". */
  readonly selectAllVisible = input(false, { transform: booleanAttribute });
  /** A pill over the bottom edge of the nearest positioned ancestor instead of a bar in the flow. */
  readonly floating = input(false, { transform: booleanAttribute });
  /** Replaces the name of the bar's group for screen readers (already translated). */
  readonly regionLabel = input<string | null>(null);
  /** Replaces the whole "3 of 120 selected" text, for when the default wording does not fit. */
  readonly countLabel = input<string | null>(null);
  /** Replaces the "Select all N" button's text. */
  readonly selectAllLabel = input<string | null>(null);
  /** Replaces the "Clear selection" button's text. */
  readonly clearLabel = input<string | null>(null);
  /** "Clear selection" was pressed. */
  readonly onClear = output<void>();
  /** "Select all N" was pressed. */
  readonly onSelectAll = output<void>();

  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly regionText = computed(() => this.regionLabel() ?? this.texts().region);
  protected readonly countText = computed(() => {
    const total = this.total();
    const params = { count: this.count(), total: total ?? 0 };
    return this.countLabel() ?? fill(total !== null ? this.texts().selectedOf : this.texts().selected, params);
  });
  protected readonly selectAllText = computed(() => this.selectAllLabel() ?? fill(this.texts().selectAll, { total: this.total() ?? 0 }));
  protected readonly clearText = computed(() => this.clearLabel() ?? this.texts().clear);
  protected readonly toolbarPt = computed(() => ({ root: this.ptm('toolbar') }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const visible = (key: keyof typeof DEFAULT_TEXTS): string => {
      const value = translation[SELECTION_BAR_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return {
      region: aria[SELECTION_BAR_TRANSLATION_KEYS.region] ?? DEFAULT_TEXTS.region,
      selected: visible('selected'),
      selectedOf: visible('selectedOf'),
      selectAll: visible('selectAll'),
      clear: visible('clear'),
    };
  }
}
