import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { FilterIcon } from '@openng/optimus-ui/icons/filter';
import { FilterFillIcon } from '@openng/optimus-ui/icons/filterfill';
import { SortAltIcon } from '@openng/optimus-ui/icons/sortalt';
import { SortAmountDownIcon } from '@openng/optimus-ui/icons/sortamountdown';
import { SortAmountUpAltIcon } from '@openng/optimus-ui/icons/sortamountupalt';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Listbox } from '@openng/optimus-ui/listbox';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import {
  LOG_LEVEL_ICONS,
  type LogFilters,
  type LogLevel,
  type LogViewerColumn,
  type LogViewerEntry,
  type TextSegment,
  filterLogEntries,
  formatLogTime,
  highlightSegments,
  logFilterOptions,
  logGridTemplate,
  moveSelection,
  newestAt,
  sortLogEntries,
} from './log-viewer-model';
import { LogViewerStyle } from './log-viewer-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LogViewerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  search?: Record<string, unknown>;
  follow?: Record<string, unknown>;
  wrapToggle?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  status?: Record<string, unknown>;
  live?: Record<string, unknown>;
  body?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  head?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  sort?: Record<string, unknown>;
  filter?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  option?: Record<string, unknown>;
  optionCount?: Record<string, unknown>;
  viewport?: Record<string, unknown>;
  entry?: Record<string, unknown>;
  time?: Record<string, unknown>;
  level?: Record<string, unknown>;
  levelText?: Record<string, unknown>;
  column?: Record<string, unknown>;
  message?: Record<string, unknown>;
  mark?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  jump?: Record<string, unknown>;
  probe?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: the buttons (`follow`, `pause`, `followHint`,
 * `wrap`, `noWrap`), the status (`following`, `paused`: `{count}` lines), `newEntries` (`{count}`),
 * `empty`, `noMatches` (the filters leave nothing), `shownOf` (`{shown}` of `{count}` lines), `inOrder` (`{count}` lines, in an order with nothing to follow), `search`,
 * `clear`, the headings (`headTime`, `headLevel`, `headMessage`) and one word per level
 * (`levelTrace` … `levelFatal`). The grid's name, `label`, and the filter buttons' (`filterBy`,
 * `filteredBy`) are spoken, so they are under `translation.aria`.
 */
export const LOG_VIEWER_TRANSLATION_KEYS = {
  follow: 'oxLogViewerFollow',
  pause: 'oxLogViewerPause',
  followHint: 'oxLogViewerFollowHint',
  wrap: 'oxLogViewerWrap',
  noWrap: 'oxLogViewerNoWrap',
  following: 'oxLogViewerFollowing',
  paused: 'oxLogViewerPaused',
  newEntries: 'oxLogViewerNewEntries',
  empty: 'oxLogViewerEmpty',
  noMatches: 'oxLogViewerNoMatches',
  shownOf: 'oxLogViewerShownOf',
  inOrder: 'oxLogViewerInOrder',
  search: 'oxLogViewerSearch',
  clear: 'oxLogViewerClear',
  headTime: 'oxLogViewerHeadTime',
  headLevel: 'oxLogViewerHeadLevel',
  headMessage: 'oxLogViewerHeadMessage',
  levelTrace: 'oxLogViewerLevelTrace',
  levelDebug: 'oxLogViewerLevelDebug',
  levelInfo: 'oxLogViewerLevelInfo',
  levelWarn: 'oxLogViewerLevelWarn',
  levelError: 'oxLogViewerLevelError',
  levelFatal: 'oxLogViewerLevelFatal',
  label: 'oxLogViewerLabel',
  filterBy: 'oxLogViewerFilterBy',
  filteredBy: 'oxLogViewerFilteredBy',
} as const;

type TextKey = keyof typeof LOG_VIEWER_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  follow: 'Follow',
  pause: 'Pause',
  followHint: 'Keep to the newest entry; scrolling up pauses',
  wrap: 'Wrap lines',
  noWrap: 'One line each',
  following: 'Following · {count} entries',
  paused: 'Paused · {count} entries',
  newEntries: '{count} new',
  empty: 'No log entries.',
  noMatches: 'No entries match the filters.',
  shownOf: '{shown} of {count}',
  inOrder: '{count} entries',
  search: 'Search',
  clear: 'Clear filters',
  headTime: 'Time',
  headLevel: 'Level',
  headMessage: 'Message',
  levelTrace: 'Trace',
  levelDebug: 'Debug',
  levelInfo: 'Info',
  levelWarn: 'Warn',
  levelError: 'Error',
  levelFatal: 'Fatal',
  label: 'Log',
  filterBy: 'Filter {name}',
  filteredBy: 'Filter {name}, {count} chosen',
};

/** The texts that are only spoken. */
const SPOKEN: readonly TextKey[] = ['label', 'filterBy', 'filteredBy'];

/** A line with its words resolved, for a template that draws it. */
export interface LogLineView {
  readonly entry: LogViewerEntry;
  readonly index: number;
  readonly selected: boolean;
  /** The time, formatted. */
  readonly time: string;
  /** The level in words. */
  readonly level: string;
  /** The level's icon classes. */
  readonly icon: string;
  /** The text of each visible extra column, in order. */
  readonly cells: readonly string[];
  /** The message cut at the search matches. */
  readonly segments: readonly TextSegment[];
}
export interface LogLineContext {
  readonly $implicit: LogLineView;
}

/**
 * Draws the cells of a line in place of the time, level, columns and message. The row, its
 * `aria-selected`, the selection and the keys stay; match the grid with the `columns` input.
 */
@Directive({ selector: 'ng-template[oxLogLine]' })
export class OxLogLine {
  readonly template = inject<TemplateRef<LogLineContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogLine, context: unknown): context is LogLineContext {
    void context;
    return true;
  }
}

/** What stands in place of the rows (a skeleton while loading, an error message). The bar stays and works. */
@Directive({ selector: 'ng-template[oxLogState]' })
export class OxLogState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

/** Draws the message cell: a link, JSON, a badge. The search highlight is in `segments`. */
@Directive({ selector: 'ng-template[oxLogMessage]' })
export class OxLogMessage {
  readonly template = inject<TemplateRef<LogLineContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogMessage, context: unknown): context is LogLineContext {
    void context;
    return true;
  }
}

const LOG_VIEWER_INSTANCE = new InjectionToken<OxLogViewer>('LOG_VIEWER_INSTANCE');

/** How close to the end (in rows) still counts as "at the end" for follow mode. */
const END_SLACK_ROWS = 1.5;
let instances = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A streaming log for large volumes, virtualized with the CDK so only the rows on screen are in the
 * DOM, whether there are 50 lines or 100,000. Columns are time, level, the ones you add and the
 * message; each level has an icon, a word and a tone. In follow mode it stays on the newest line;
 * scrolling up pauses it and a "N new" button jumps back. Arrow keys, Page Up and Down, Home and End
 * move the selection.
 *
 * `sortable` makes the headings sort, as in `p-table`: up, down, and back to the order the lines came
 * in. `filterable` puts a filter with the values and their counts on the level and on your columns, and
 * a search field in the bar. It still follows with a filter on, and with the newest line on top. Without
 * `filterable`, `search` only marks its matches.
 *
 * ```html
 * <ox-log-viewer [entries]="lines()" [columns]="columns" [(follow)]="following" (onSelect)="open($event)" />
 * ```
 */
@Component({
  selector: 'ox-log-viewer',
  imports: [Bind, FormsModule, NgTemplateOutlet, ScrollingModule, ButtonModule, FilterFillIcon, FilterIcon, IconField, InputIcon, InputText, Listbox, Popover, SortAltIcon, SortAmountDownIcon, SortAmountUpAltIcon, Tooltip],
  template: `
    <ng-template #cells let-view>
      @if (ownLine(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
      } @else {
        <span role="gridcell" [class]="cx('time')" [pBind]="ptm('time')">{{ view.time }}</span>
        <span role="gridcell" [class]="cx('level')" [pBind]="ptm('level')">
          <i [class]="view.icon" aria-hidden="true"></i><span [class]="cx('levelText')" [pBind]="ptm('levelText')">{{ view.level }}</span>
        </span>
        @for (column of shownColumns(); track column.id; let c = $index) {
          <span role="gridcell" [class]="cx('column', { accent: column.accent })" [pBind]="ptm('column')">
            @for (part of marked(view.cells[c]); track $index) {
              @if (part.match) {
                <mark [class]="cx('mark')" [pBind]="ptm('mark')">{{ part.text }}</mark>
              } @else {
                <span>{{ part.text }}</span>
              }
            }
          </span>
        }
        <span role="gridcell" [class]="cx('message')" [pBind]="ptm('message')">
          @if (ownMessage(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
          } @else {
            @for (part of view.segments; track $index) {
              @if (part.match) {
                <mark [class]="cx('mark')" [pBind]="ptm('mark')">{{ part.text }}</mark>
              } @else {
                <span>{{ part.text }}</span>
              }
            }
          }
        </span>
      }
    </ng-template>

    @if (showToolbar()) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
        @if (filterable()) {
          <p-iconfield [class]="cx('search')" [pt]="part('search')" iconPosition="left">
            <p-inputicon class="pi pi-search" />
            <input pInputText pSize="small" type="search" [attr.placeholder]="texts().search" [attr.aria-label]="texts().search" [value]="search()" (input)="search.set($any($event.target).value)" />
          </p-iconfield>
        }
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [class]="cx('follow')"
          [pt]="part('follow')"
          [text]="true"
          [icon]="follow() ? 'pi pi-pause' : 'pi pi-play'"
          [label]="follow() ? texts().pause : texts().follow"
          [pTooltip]="texts().followHint"
          [disabled]="newest() === null"
          [autofocus]="false"
          [buttonProps]="noAutofocus"
          (onClick)="follow.set(!follow())"
        />
        <p-button
          type="button"
          size="small"
          severity="secondary"
          [class]="cx('wrapToggle')"
          [pt]="part('wrapToggle')"
          [text]="true"
          icon="pi pi-align-left"
          [label]="wrap() ? texts().noWrap : texts().wrap"
          [autofocus]="false"
          [buttonProps]="noAutofocus"
          (onClick)="wrap.set(!wrap())"
        />
        @if (filterable() && filtered()) {
          <p-button type="button" size="small" severity="secondary" [class]="cx('clear')" [pt]="part('clear')" [text]="true" icon="pi pi-filter-slash" [label]="texts().clear" [autofocus]="false" [buttonProps]="noAutofocus" (onClick)="clearFilters()" />
        }
        <span [class]="cx('status')" [pBind]="ptm('status')" role="status">
          @if (newest() === null) {
            {{ countText('inOrder') }}
          } @else if (follow()) {
            <i [class]="cx('live') + ' pi pi-circle-fill'" [pBind]="ptm('live')" aria-hidden="true"></i>
            {{ countText('following') }}
          } @else {
            {{ countText('paused') }}
          }
        </span>
      </div>
    }

    @if (ownState(); as state) {
      <div [class]="cx('body')" [pBind]="ptm('body')">
        <ng-container [ngTemplateOutlet]="state" />
      </div>
    } @else {
    <div [class]="cx('body')" [pBind]="ptm('body')">
      <div
        [class]="cx('grid')"
        [pBind]="ptm('grid')"
        role="grid"
        tabindex="0"
        aria-readonly="true"
        [attr.aria-label]="ariaLabel() ?? texts().label"
        [attr.aria-rowcount]="shownEntries().length + 1"
        [attr.aria-colcount]="shownColumns().length + 3"
        [attr.aria-activedescendant]="activeDescendant()"
        [style.--ox-log-columns]="template()"
        (keydown)="onKeydown($event)"
        (click)="onClick($event)"
      >
        <div [class]="cx('head')" [pBind]="ptm('head')" role="row" aria-rowindex="1">
          @for (heading of headings(); track heading.id) {
            <span role="columnheader" [class]="cx('heading')" [pBind]="ptm('heading')" [attr.aria-sort]="!sortable() || !heading.sort ? null : heading.sort === 1 ? 'ascending' : 'descending'">
              @if (sortable()) {
                <button type="button" [class]="cx('sort', { on: heading.sort, level: heading.id === 'level' })" [pBind]="ptm('sort')" (click)="sortBy(heading.id, heading.sort)">
                  <span [class]="heading.id === 'level' ? 'ox-log-viewer-heading-text' : ''">{{ heading.label }}</span>
                  @switch (heading.sort) {
                    @case (1) { <svg data-p-icon="sort-amount-up-alt" style="width: 0.875rem; height: 0.875rem" aria-hidden="true"></svg> }
                    @case (-1) { <svg data-p-icon="sort-amount-down" style="width: 0.875rem; height: 0.875rem" aria-hidden="true"></svg> }
                    @default { <svg data-p-icon="sort-alt" style="width: 0.875rem; height: 0.875rem" aria-hidden="true"></svg> }
                  }
                </button>
              } @else {
                <span [class]="heading.id === 'level' ? 'ox-log-viewer-heading-text' : ''">{{ heading.label }}</span>
              }
              @if (heading.filter) {
                <button
                  type="button"
                  [class]="cx('filter', { on: heading.picks })"
                  [pBind]="ptm('filter')"
                  aria-haspopup="dialog"
                  [attr.aria-expanded]="filterOpen() && filterField() === heading.id"
                  [attr.aria-label]="filterName(heading.id)"
                  [attr.data-filter]="heading.id"
                  (click)="openFilter($event, heading.id)"
                >
                  @if (heading.picks) {
                    <svg data-p-icon="filter-fill" style="width: 0.875rem; height: 0.875rem" aria-hidden="true"></svg>
                  } @else {
                    <svg data-p-icon="filter" style="width: 0.875rem; height: 0.875rem" aria-hidden="true"></svg>
                  }
                </button>
              }
            </span>
          }
        </div>
        @if (shownEntries().length === 0) {
          <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ entries().length ? texts().noMatches : (emptyText() ?? texts().empty) }}</p>
        }
        <cdk-virtual-scroll-viewport [class]="cx('viewport')" [pBind]="ptm('viewport')" role="rowgroup" tabindex="0" [itemSize]="itemSize()" [style.height]="height()" (scroll)="onScroll()">
          <div
            *cdkVirtualFor="let entry of shownEntries(); let index = index; trackBy: trackId"
            [class]="cx('entry', { level: entry.level, selected: entry.id === selectedId() })"
            [pBind]="ptm('entry')"
            role="row"
            [id]="rowId(entry.id)"
            [attr.data-log-index]="index"
            [attr.aria-rowindex]="index + 2"
            [attr.aria-selected]="entry.id === selectedId()"
          >
            <ng-container [ngTemplateOutlet]="cells" [ngTemplateOutletContext]="{ $implicit: viewOf(entry, index) }" />
          </div>
        </cdk-virtual-scroll-viewport>
      </div>
      @if (newCount() > 0) {
        <p-button type="button" size="small" [rounded]="true" [icon]="newest() === 'start' ? 'pi pi-arrow-up' : 'pi pi-arrow-down'" [class]="cx('jump')" [pt]="part('jump')" [label]="countText('newEntries', newCount())" (onClick)="follow.set(true)" />
      }
    </div>
    }
    @if (filterable()) {
      <p-popover #panel appendTo="body" [ariaLabel]="filterName(filterField())" (onShow)="filterOpen.set(true)" (onHide)="filterOpen.set(false)">
        <ng-template #content>
          <div [class]="cx('panel')" [pBind]="ptm('panel')">
            <p-listbox
              [options]="filterOptions()"
              optionLabel="label"
              optionValue="value"
              [multiple]="true"
              [checkbox]="true"
              [showToggleAll]="false"
              [filter]="filterOptions().length > 8"
              [ariaLabel]="filterName(filterField())"
              [ngModel]="picked()"
              (ngModelChange)="pick(filterField(), $event)"
            >
              <ng-template #item let-option>
                <span [class]="cx('option')" [pBind]="ptm('option')">{{ option.label }}</span>
                <span [class]="cx('optionCount')" [pBind]="ptm('optionCount')">{{ option.count }}</span>
              </ng-template>
            </p-listbox>
          </div>
        </ng-template>
      </p-popover>
    }
    <div #probe [class]="cx('probe')" [pBind]="ptm('probe')" aria-hidden="true"></div>
  `,
  providers: [LogViewerStyle, { provide: LOG_VIEWER_INSTANCE, useExisting: OxLogViewer }, { provide: PARENT_INSTANCE, useExisting: OxLogViewer }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxLogViewer extends BaseComponent<LogViewerPassThrough> {
  componentName = 'OxLogViewer';
  $pcOxLogViewer: OxLogViewer | undefined = inject(LOG_VIEWER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LogViewerStyle);

  /** The lines, oldest first. */
  readonly entries = input<readonly LogViewerEntry[]>([]);
  /** Columns between the level and the message; each hides while the viewer is narrower than its `minWidth`. */
  readonly columns = input<readonly LogViewerColumn[]>([]);
  /** Text to mark in the lines; with `filterable` only the lines that contain it stay. Two-way. */
  readonly search = model('');
  /** The headings sort. */
  readonly sortable = input(false, { transform: booleanAttribute });
  /** The heading it is sorted by: `time`, `level`, `message` or the `id` of a column; `null` is the order the lines came in. Two-way. */
  readonly sortField = model<string | null>(null);
  /** 1 is upwards, -1 downwards. Two-way. */
  readonly sortOrder = model<1 | -1>(1);
  /** The level and your columns have a filter, and the bar a search field. */
  readonly filterable = input(false, { transform: booleanAttribute });
  /** The picked values per column (`{ level: ['warn', 'error'] }`). Two-way. */
  readonly filters = model<LogFilters>({});
  /** Stays on the newest line as lines arrive; scrolling up turns it off, reaching the end turns it on. Two-way. */
  readonly follow = model(true);
  /** Shows up to three lines of each message instead of one. Two-way. */
  readonly wrap = model(false);
  /** The `id` of the selected line, `null` for none. Two-way. */
  readonly selectedId = model<string | null>(null);
  /** Height of the scrolling area (a CSS length). */
  readonly height = input('24rem');
  /** The bar with follow, wrap and the count. */
  readonly showToolbar = input(true, { transform: booleanAttribute });
  /** Below this width in pixels the level is only its icon (the word stays for a screen reader). */
  readonly compactBelow = input(416);
  /** How a time reads; by default `HH:mm:ss.SSS` in `locale` and `timeZone`. */
  readonly formatTime = input<((iso: string) => string) | null>(null);
  /** The locale of the default time format. */
  readonly locale = input('en-GB');
  /** The time zone of the default time format; the browser's when `null`. */
  readonly timeZone = input<string | null>(null);
  /** Text for no lines (already translated); the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The accessible name of the grid (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A line was selected, by click, keys or Enter. */
  readonly onSelect = output<LogViewerEntry>();

  /** `oxLogLine` and `oxLogMessage` as inputs, for a wrapper that passes its own content on. */
  readonly lineTemplate = input<TemplateRef<LogLineContext> | null>(null);
  /** The template for the message cell, as an input; the same as projecting `oxLogMessage`. */
  readonly messageTemplate = input<TemplateRef<LogLineContext> | null>(null);

  /** What replaces the grid, for a wrapper; the same as projecting `oxLogState`. The bar stays. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  private readonly stateSlot = contentChild(OxLogState);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  private readonly line = contentChild(OxLogLine);
  private readonly message = contentChild(OxLogMessage);
  protected readonly ownLine = computed(() => this.lineTemplate() ?? this.line()?.template ?? null);
  protected readonly ownMessage = computed(() => this.messageTemplate() ?? this.message()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly viewport = viewChild(CdkVirtualScrollViewport);
  private readonly probe = viewChild<ElementRef<HTMLElement>>('probe');
  private readonly scope = inject(Injector);
  private readonly instance = ++instances;
  private readonly width = signal(Number.POSITIVE_INFINITY);

  /** Measured height of one row in px (follows the density and wrap). */
  protected readonly itemSize = signal(28);
  /** How many lines there were when follow paused; `null` while following. */
  private readonly pausedAt = signal<number | null>(null);
  protected readonly compact = computed(() => this.width() < this.compactBelow());
  protected readonly shownColumns = computed(() => this.columns().filter((column) => this.width() >= (column.minWidth ?? 0)));
  protected readonly template = computed(() => logGridTemplate(this.shownColumns(), this.compact(), this.sortable() || this.filterable()));

  protected readonly noAutofocus = { autofocus: false };
  /** Where the newest line is; `null` when the order has no place for it, so there is nothing to follow. */
  protected readonly newest = computed(() => newestAt(this.sortField(), this.sortOrder()));
  private readonly narrowed = (entries: readonly LogViewerEntry[]): readonly LogViewerEntry[] => filterLogEntries(entries, this.columns(), this.filters(), this.filterable() ? this.search() : '');
  /** The lines on show: what the filters and the search leave, in the chosen order. */
  readonly shownEntries = computed(() => sortLogEntries(this.narrowed(this.entries()), this.columns(), this.sortField(), this.sortOrder()));
  protected readonly filtered = computed(() => (this.filterable() && !!this.search().trim()) || Object.values(this.filters()).some((values) => values.length));
  protected readonly counted = computed(() => {
    const count = this.entries().length;
    return this.filtered() ? fill(this.texts().shownOf, { shown: this.shownEntries().length, count }) : `${count}`;
  });

  /** The headings with what each can do. */
  protected readonly headings = computed(() => {
    const texts = this.texts();
    const field = this.sortField() ?? 'time';
    const order = this.sortField() ? this.sortOrder() : 1;
    const heading = (id: string, label: string, filter: boolean) => ({
      id,
      label,
      sort: field === id ? order : 0,
      filter: filter && this.filterable(),
      picks: this.filters()[id]?.length ?? 0,
    });
    return [heading('time', texts.headTime, false), heading('level', texts.headLevel, true), ...this.shownColumns().map((column) => heading(column.id, column.label, column.filterable !== false)), heading('message', texts.headMessage, false)];
  });

  private readonly panel = viewChild<Popover>('panel');
  /** The column whose filter is open, or was last. */
  protected readonly filterField = signal('level');
  protected readonly filterOpen = signal(false);
  protected readonly filterOptions = computed(() => {
    if (!this.filterOpen()) return [];
    const field = this.filterField();
    return logFilterOptions(this.entries(), this.columns(), field, this.filters(), this.search()).map((option) => ({ ...option, label: field === 'level' ? this.levelWord(option.value as LogLevel) : option.value }));
  });
  protected readonly picked = computed(() => [...(this.filters()[this.filterField()] ?? [])]);

  protected readonly newCount = computed(() => {
    const paused = this.pausedAt();
    return paused === null || this.newest() === null ? 0 : this.narrowed(this.entries().slice(paused)).length;
  });
  protected readonly selectedIndex = computed(() => {
    const id = this.selectedId();
    return id === null ? -1 : this.shownEntries().findIndex((entry) => entry.id === id);
  });
  protected readonly activeDescendant = computed(() => {
    const index = this.selectedIndex();
    return index === -1 ? null : this.rowId(this.shownEntries()[index].id);
  });

  constructor() {
    super();
    effect(() => {
      if (this.follow()) this.pausedAt.set(null);
      else if (untracked(this.pausedAt) === null) this.pausedAt.set(untracked(this.entries).length);
    });
    // Following: every new batch (or switching follow on) scrolls to the newest line.
    effect(() => {
      const count = this.shownEntries().length;
      const newest = this.newest();
      this.itemSize();
      if (!this.follow() || newest === null || count === 0) return;
      afterNextRender(
        () => this.scrollToNewest(),
        { injector: this.scope },
      );
    });
    // Paused with the newest on top: lines that come in above must not push away the ones being read.
    let had = 0;
    effect(() => {
      const entries = this.entries();
      const added = entries.length - had;
      const from = had;
      had = entries.length;
      untracked(() => {
        const viewport = this.viewport();
        if (!viewport || added <= 0 || this.follow() || this.newest() !== 'start') return;
        const top = viewport.measureScrollOffset('top') + this.narrowed(entries.slice(from)).length * this.itemSize();
        afterNextRender(() => viewport.scrollToOffset(top), { injector: this.scope });
      });
    });

    const measure = new ResizeObserver(() => this.measure());
    effect(() => {
      const probe = this.probe()?.nativeElement;
      measure.disconnect();
      if (probe) {
        measure.observe(probe);
        this.measure();
      }
    });
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const sizing = new ResizeObserver(([entry]) => this.width.set(entry.contentRect.width));
    sizing.observe(host);
    inject(DestroyRef).onDestroy(() => {
      measure.disconnect();
      sizing.disconnect();
    });
  }

  protected rowId(id: string): string {
    return `ox-log-${this.instance}-${id.replace(/[^\w-]/g, '_')}`;
  }

  protected trackId(_: number, entry: LogViewerEntry): string {
    return entry.id;
  }

  /** A line's view: the time, the level's word and icon, the extra cells and the highlighted message. */
  protected viewOf(entry: LogViewerEntry, index: number): LogLineView {
    const format = this.formatTime();
    return {
      entry,
      index,
      selected: entry.id === this.selectedId(),
      time: format ? format(entry.time) : formatLogTime(entry.time, this.locale(), this.timeZone() ?? undefined),
      level: this.levelWord(entry.level),
      icon: LOG_LEVEL_ICONS[entry.level],
      cells: this.shownColumns().map((column) => column.value(entry)),
      segments: this.marked(entry.message),
    };
  }

  protected marked(text: string): readonly TextSegment[] {
    return highlightSegments(text, this.search().trim());
  }

  protected filterName(field: string): string {
    const heading = this.headings().find(({ id }) => id === field);
    const texts = this.texts();
    return fill(heading?.picks ? texts.filteredBy : texts.filterBy, { name: heading?.label ?? '', count: heading?.picks ?? 0 });
  }

  /** Up, down, then back to the order the lines came in; time is in that order already, so it turns round. */
  protected sortBy(field: string, sorted: number): void {
    this.sortField.set(sorted === -1 ? null : field);
    this.sortOrder.set(sorted === 1 ? -1 : 1);
    if (this.newest() === null) afterNextRender(() => this.viewport()?.scrollToOffset(0), { injector: this.scope });
  }

  protected openFilter(event: Event, field: string): void {
    this.filterField.set(field);
    this.panel()?.toggle(event);
  }

  protected pick(field: string, values: readonly string[] | null): void {
    this.filters.update((filters) => ({ ...filters, [field]: values ?? [] }));
  }

  protected clearFilters(): void {
    this.filters.set({});
    this.search.set('');
  }

  protected levelWord(level: LogLevel): string {
    const key = `level${level.charAt(0).toUpperCase()}${level.slice(1)}` as TextKey;
    return this.texts()[key];
  }

  protected countText(key: 'following' | 'paused' | 'inOrder' | 'newEntries', count: string | number = this.counted()): string {
    return fill(this.texts()[key], { count });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof LogViewerPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  protected onScroll(): void {
    const viewport = this.viewport();
    const newest = this.newest();
    if (!viewport || !newest) return;
    const atEnd = viewport.measureScrollOffset(newest === 'end' ? 'bottom' : 'top') <= this.itemSize() * END_SLACK_ROWS;
    // Scrolling away from the newest line pauses follow; coming back to it (wheel, End, the scrollbar) resumes.
    if (!atEnd && this.follow()) this.follow.set(false);
    else if (atEnd && !this.follow() && this.pausedAt() !== null) this.follow.set(true);
  }

  protected onClick(event: MouseEvent): void {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-log-index]');
    if (row) this.selectIndex(Number(row.dataset['logIndex']), false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // The sort and filter buttons are in the grid too: their keys are their own.
    if ((event.target as HTMLElement).closest('[role=columnheader]')) return;
    const entries = this.shownEntries();
    if (event.key === 'Enter') {
      const current = this.selectedIndex();
      if (current !== -1) this.onSelect.emit(entries[current]);
      event.preventDefault();
      return;
    }
    const page = Math.max(1, Math.floor((this.viewport()?.getViewportSize() ?? 0) / this.itemSize()) - 1);
    const next = moveSelection(event.key, this.selectedIndex(), entries.length, page);
    if (next === null) return;
    event.preventDefault();
    this.selectIndex(next, true);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private selectIndex(index: number, reveal: boolean): void {
    const entry = this.shownEntries()[index];
    if (!entry) return;
    this.selectedId.set(entry.id);
    this.onSelect.emit(entry);
    if (reveal) this.reveal(index);
  }

  /** Scrolls just enough to show row `index`. */
  private reveal(index: number): void {
    const viewport = this.viewport();
    if (!viewport) return;
    const size = this.itemSize();
    const top = viewport.measureScrollOffset('top');
    const height = viewport.getViewportSize();
    if (index * size < top) viewport.scrollToOffset(index * size);
    else if ((index + 1) * size > top + height) viewport.scrollToOffset((index + 1) * size - height);
  }

  /** The list gets its full height some frames after the lines are set, so it goes on until it is there. */
  private scrollToNewest(frames = 10): void {
    const viewport = this.viewport();
    if (!viewport) return;
    viewport.checkViewportSize();
    if (this.newest() === 'start') return viewport.scrollTo({ top: 0 });
    viewport.scrollTo({ bottom: 0 });
    const full = this.shownEntries().length * this.itemSize();
    if (frames && viewport.elementRef.nativeElement.scrollHeight < full - 1) requestAnimationFrame(() => this.follow() && this.newest() === 'end' && this.scrollToNewest(frames - 1));
  }

  private measure(): void {
    const height = this.probe()?.nativeElement.getBoundingClientRect().height ?? 0;
    if (height > 0 && Math.abs(height - this.itemSize()) > 0.5) this.itemSize.set(height);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[LOG_VIEWER_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
