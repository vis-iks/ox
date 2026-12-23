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
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { type AnsiSpan, type LogSegment, logSegments } from './log-viewer-ansi';
import {
  LOG_LEVEL_ICONS,
  type LogLevel,
  type LogViewerColumn,
  type LogViewerEntry,
  formatLogTime,
  hasMilliseconds,
  logGridTemplate,
  moveSelection,
} from './log-viewer-model';
import { type TextSegment, highlightSegments } from './log-viewer-text';
import { LogViewerStyle } from './log-viewer-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LogViewerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  follow?: Record<string, unknown>;
  wrapToggle?: Record<string, unknown>;
  status?: Record<string, unknown>;
  live?: Record<string, unknown>;
  body?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  head?: Record<string, unknown>;
  heading?: Record<string, unknown>;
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
 * `empty`, the headings (`headTime`, `headLevel`, `headMessage`) and one word per level
 * (`levelTrace` … `levelFatal`). The grid's name, `label`, is spoken, so it is under `translation.aria`.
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
};

/** The texts that are only spoken. */
const SPOKEN: readonly TextKey[] = ['label'];

/** A line with its words resolved, for a template that draws it. */
export interface LogLineView {
  readonly entry: LogViewerEntry;
  readonly index: number;
  readonly selected: boolean;
  /** The time, formatted; empty when the line has none. */
  readonly time: string;
  /** The level in words; empty when the line has none. */
  readonly level: string;
  /** The level's icon classes. */
  readonly icon: string;
  /** The text of each visible extra column, in order. */
  readonly cells: readonly string[];
  /** The message cut at the search matches and where its ANSI style changes. */
  readonly segments: readonly LogSegment[];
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
 * It shows the lines you give it: search and filters are fields of your page (`filterLogEntries`,
 * `logFilterOptions`, and the Logs recipe), and `search` marks the matches in the lines.
 *
 * ANSI colours in a message are drawn as tones of the theme. Lines without a time or a level (the output
 * of a build) leave that column out. For the steps of a build, put a viewer in each panel of a `p-accordion`.
 *
 * ```html
 * <ox-log-viewer [entries]="lines()" [columns]="columns" [(follow)]="following" (onSelect)="open($event)" />
 * ```
 */
@Component({
  selector: 'ox-log-viewer',
  imports: [Bind, NgTemplateOutlet, ScrollingModule, ButtonModule, Tooltip],
  template: `
    <ng-template #cells let-view>
      @if (ownLine(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
      } @else {
        @if (parts().time) {
          <span role="gridcell" [class]="cx('time')" [pBind]="ptm('time')">{{ view.time }}</span>
        }
        @if (parts().level) {
          <span role="gridcell" [class]="cx('level')" [pBind]="ptm('level')">
            <i [class]="view.icon" aria-hidden="true"></i><span [class]="cx('levelText')" [pBind]="ptm('levelText')">{{ view.level }}</span>
          </span>
        }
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
                <mark [class]="[cx('mark'), tones(part.style)]" [pBind]="ptm('mark')">{{ part.text }}</mark>
              } @else {
                <span [class]="tones(part.style)">{{ part.text }}</span>
              }
            }
          }
        </span>
      }
    </ng-template>

    @if (showToolbar()) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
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
        <span [class]="cx('status')" [pBind]="ptm('status')" role="status">
          @if (follow()) {
            <i [class]="cx('live') + ' pi pi-circle-fill'" [pBind]="ptm('live')" aria-hidden="true"></i>
            {{ countText('following', entries().length) }}
          } @else {
            {{ countText('paused', entries().length) }}
          }
        </span>
      </div>
    }

    @if (ownState(); as state) {
      <div [class]="cx('body', { state: true })" [pBind]="ptm('body')" [style.height]="height()">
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
        [attr.aria-rowcount]="entries().length + firstRow() - 1"
        [attr.aria-colcount]="headings().length"
        [attr.aria-activedescendant]="activeDescendant()"
        [style.--ox-log-columns]="template()"
        (keydown)="onKeydown($event)"
        (click)="onClick($event)"
      >
        @if (showHeadings()) {
          <div [class]="cx('head')" [pBind]="ptm('head')" role="row" aria-rowindex="1">
            @for (heading of headings(); track heading.id) {
              <span role="columnheader" [class]="cx('heading')" [pBind]="ptm('heading')"><span [class]="heading.id === 'level' ? 'ox-log-viewer-heading-text' : ''">{{ heading.label }}</span></span>
            }
          </div>
        }
        @if (entries().length === 0) {
          <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts().empty }}</p>
        }
        <cdk-virtual-scroll-viewport [class]="cx('viewport')" [pBind]="ptm('viewport')" role="rowgroup" tabindex="0" [itemSize]="itemSize()" [style.height]="height()" (scroll)="onScroll()">
          <div
            *cdkVirtualFor="let entry of entries(); let index = index; trackBy: trackId"
            [class]="cx('entry', { level: entry.level, selected: entry.id === selectedId() })"
            [pBind]="ptm('entry')"
            role="row"
            [id]="rowId(entry.id)"
            [attr.data-log-index]="index"
            [attr.aria-rowindex]="index + firstRow()"
            [attr.aria-selected]="entry.id === selectedId()"
          >
            <ng-container [ngTemplateOutlet]="cells" [ngTemplateOutletContext]="{ $implicit: viewOf(entry, index) }" />
          </div>
        </cdk-virtual-scroll-viewport>
      </div>
      @if (newCount() > 0) {
        <p-button type="button" size="small" [rounded]="true" icon="pi pi-arrow-down" [class]="cx('jump')" [pt]="part('jump')" [label]="countText('newEntries', newCount())" (onClick)="follow.set(true)" />
      }
    </div>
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
  /** Text to mark in the lines. */
  readonly search = input('');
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
  /** The row of headings. */
  readonly showHeadings = input(true, { transform: booleanAttribute });
  /** Below this width in pixels the level is only its icon (the word stays for a screen reader). */
  readonly compactBelow = input(416);
  /** How a time reads; by default `HH:mm:ss.SSS` in `locale` and `timeZone`, without the milliseconds when a line has none. */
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
  /** The newest line when follow paused; `null` while following. */
  private readonly pausedAt = signal<string | null>(null);
  private readonly newest = computed(() => this.entries().at(-1)?.id ?? '');
  protected readonly compact = computed(() => this.width() < this.compactBelow());
  protected readonly shownColumns = computed(() => this.columns().filter((column) => this.width() >= (column.minWidth ?? 0)));
  /** The columns the lines have something for; both while there are no lines yet. */
  protected readonly parts = computed(() => {
    const entries = this.entries();
    return { time: !entries.length || entries.some((entry) => entry.time), level: !entries.length || entries.some((entry) => entry.level), short: !!entries.length && !this.formatTime() && !entries.some((entry) => entry.time && hasMilliseconds(entry.time)) };
  });
  protected readonly template = computed(() => logGridTemplate(this.shownColumns(), this.compact(), this.parts()));
  /** The `aria-rowindex` of the first line. */
  protected readonly firstRow = computed(() => (this.showHeadings() ? 2 : 1));

  protected readonly noAutofocus = { autofocus: false };
  /** The headings of the columns on show. */
  protected readonly headings = computed(() => {
    const texts = this.texts();
    const { time, level } = this.parts();
    return [...(time ? [{ id: 'time', label: texts.headTime }] : []), ...(level ? [{ id: 'level', label: texts.headLevel }] : []), ...this.shownColumns().map(({ id, label }) => ({ id, label })), { id: 'message', label: texts.headMessage }];
  });

  protected readonly newCount = computed(() => {
    const paused = this.pausedAt();
    if (paused === null) return 0;
    const at = this.entries().findIndex((entry) => entry.id === paused);
    return at === -1 ? 0 : this.entries().length - 1 - at;
  });
  protected readonly selectedIndex = computed(() => {
    const id = this.selectedId();
    return id === null ? -1 : this.entries().findIndex((entry) => entry.id === id);
  });
  protected readonly activeDescendant = computed(() => {
    const index = this.selectedIndex();
    return index === -1 ? null : this.rowId(this.entries()[index].id);
  });

  constructor() {
    super();
    effect(() => {
      if (this.follow()) this.pausedAt.set(null);
      // Also when the page's own filter takes that line away: count on from the newest one left.
      else if (!this.entries().some((entry) => entry.id === untracked(this.pausedAt))) this.pausedAt.set(untracked(this.newest));
    });
    // Following: every new batch (or switching follow on) scrolls to the newest line.
    effect(() => {
      const count = this.entries().length;
      this.newest();
      this.itemSize();
      if (!this.follow() || count === 0) return;
      afterNextRender(
        () => this.scrollToNewest(),
        { injector: this.scope },
      );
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
    const sizing = new ResizeObserver(([entry]) => {
      this.width.set(entry.contentRect.width);
      // Drawn while hidden (a closed panel, a tab), the list measured nothing and shows no lines.
      this.viewport()?.checkViewportSize();
    });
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
      time: !entry.time ? '' : format ? format(entry.time) : formatLogTime(entry.time, this.locale(), this.timeZone() ?? undefined),
      level: entry.level ? this.levelWord(entry.level) : '',
      icon: entry.level ? LOG_LEVEL_ICONS[entry.level] : '',
      cells: this.shownColumns().map((column) => column.value(entry)),
      segments: logSegments(entry.message, this.search().trim()),
    };
  }

  protected marked(text: string): readonly TextSegment[] {
    return highlightSegments(text, this.search().trim());
  }

  /** The class names of an ANSI colour and weight. */
  protected tones(style: AnsiSpan | undefined): string {
    if (!style) return '';
    const names = [style.color, style.bold && 'bold', style.dim && 'dim', style.italic && 'italic', style.underline && 'underline'];
    return names.flatMap((name) => (name ? [`ox-log-viewer-ansi-${name}`] : [])).join(' ');
  }

  protected levelWord(level: LogLevel): string {
    const key = `level${level.charAt(0).toUpperCase()}${level.slice(1)}` as TextKey;
    return this.texts()[key];
  }

  protected countText(key: 'following' | 'paused' | 'newEntries', count: number): string {
    return fill(this.texts()[key], { count });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof LogViewerPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  protected onScroll(): void {
    const viewport = this.viewport();
    if (!viewport) return;
    const atEnd = viewport.measureScrollOffset('bottom') <= this.itemSize() * END_SLACK_ROWS;
    // Scrolling away from the newest line pauses follow; coming back to it (wheel, End, the scrollbar) resumes.
    if (!atEnd && this.follow()) this.follow.set(false);
    else if (atEnd && !this.follow() && this.pausedAt() !== null) this.follow.set(true);
  }

  protected onClick(event: MouseEvent): void {
    const row = (event.target as HTMLElement).closest<HTMLElement>('[data-log-index]');
    if (row) this.selectIndex(Number(row.dataset['logIndex']), false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const entries = this.entries();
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
    const entry = this.entries()[index];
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
    viewport.scrollTo({ bottom: 0 });
    const full = this.entries().length * this.itemSize();
    if (frames && viewport.elementRef.nativeElement.scrollHeight < full - 1) requestAnimationFrame(() => this.follow() && this.scrollToNewest(frames - 1));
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
