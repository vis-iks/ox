import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { formatDuration as defaultDuration, offsetTicks } from 'optimus-ext/time-scale';
import { map } from 'rxjs';
import { type SpanLike, criticalPath, spanExtent, visibleRows } from './span-waterfall-model';
import { SpanWaterfallStyle } from './span-waterfall-style';

/** A span: one bar on the shared time axis, a row in the tree. */
export interface OxSpan extends SpanLike {
  /** The span's name, already translated or data. */
  readonly name: string;
  /** A short tag before the name (a service, a component, a lane); nothing when absent. */
  readonly group?: string | null;
  /** The span failed: an icon, a hatched bar and a word for a screen reader. */
  readonly error?: boolean;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SpanWaterfallPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  total?: Record<string, unknown>;
  count?: Record<string, unknown>;
  errors?: Record<string, unknown>;
  legend?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
  state?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  head?: Record<string, unknown>;
  headName?: Record<string, unknown>;
  headTime?: Record<string, unknown>;
  tick?: Record<string, unknown>;
  item?: Record<string, unknown>;
  name?: Record<string, unknown>;
  twisty?: Record<string, unknown>;
  errorIcon?: Record<string, unknown>;
  group?: Record<string, unknown>;
  label?: Record<string, unknown>;
  time?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  duration?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `summary` (`{spans}`, `{groups}`), `errors`
 * (`{count}`), `criticalPath`, `head` (the heading over the names) and `empty`. The spoken ones are
 * under `translation.aria`: `label` (the grid's name), `error` and `onCriticalPath` (said with a row).
 */
export const SPAN_WATERFALL_TRANSLATION_KEYS = {
  summary: 'oxSpanWaterfallSummary',
  errors: 'oxSpanWaterfallErrors',
  criticalPath: 'oxSpanWaterfallCriticalPath',
  head: 'oxSpanWaterfallHead',
  empty: 'oxSpanWaterfallEmpty',
  label: 'oxSpanWaterfallLabel',
  error: 'oxSpanWaterfallError',
  onCriticalPath: 'oxSpanWaterfallOnCriticalPath',
} as const;

type TextKey = keyof typeof SPAN_WATERFALL_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'error', 'onCriticalPath'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  summary: '{spans} spans in {groups} groups',
  errors: '{count} with errors',
  criticalPath: 'Critical path',
  head: 'Span',
  empty: 'No spans.',
  label: 'Spans',
  error: 'Error',
  onCriticalPath: 'on the critical path',
};

/** A row with its words and numbers resolved, for a template that draws it. */
export interface SpanView {
  readonly span: OxSpan;
  /** 0 for a root. */
  readonly depth: number;
  readonly hasChildren: boolean;
  readonly expanded: boolean;
  readonly selected: boolean;
  /** On the critical path (and `showCriticalPath` is on). */
  readonly critical: boolean;
  readonly error: boolean;
  /** The span's duration, formatted. */
  readonly duration: string;
  /** Where the bar starts, in percent of the time column. */
  readonly left: number;
  /** How wide the bar is, in percent of the time column. */
  readonly width: number;
  /** The row said as one sentence: group, name, duration, error, critical path. */
  readonly description: string;
}
export interface SpanContext {
  readonly $implicit: SpanView;
}

/**
 * Draws what stands beside the twisty (the group tag and the name). The row, the twisty, its
 * `aria-level`, `aria-expanded` and the keys stay.
 */
@Directive({ selector: 'ng-template[oxSpanLabel]' })
export class OxSpanLabel {
  readonly template = inject<TemplateRef<SpanContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSpanLabel, context: unknown): context is SpanContext {
    void context;
    return true;
  }
}

/** Draws the time cell of a row: the bar and the duration, placed with `left` and `width` (percent). */
@Directive({ selector: 'ng-template[oxSpanBar]' })
export class OxSpanBar {
  readonly template = inject<TemplateRef<SpanContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSpanBar, context: unknown): context is SpanContext {
    void context;
    return true;
  }
}

/** What stands in place of the rows (a skeleton while loading, an error message). The summary stays. */
@Directive({ selector: 'ng-template[oxSpanState]' })
export class OxSpanState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSpanState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const SPAN_WATERFALL_INSTANCE = new InjectionToken<OxSpanWaterfall>('SPAN_WATERFALL_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A tree grid of spans: each row has the span's name beside a bar on one shared time axis, its
 * duration, an error marked by icon and hatching, and the critical path (from the root, always
 * into the child that ends last). Rows collapse and expand; the arrow keys move (Right opens or
 * enters, Left closes or goes up), Enter or Space selects, Home and End jump to the ends.
 *
 * ```html
 * <ox-span-waterfall [spans]="spans()" [selectedId]="id()" (onSelect)="id.set($event.id)" />
 * ```
 */
@Component({
  selector: 'ox-span-waterfall',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (showSummary() && spans().length > 0) {
      <p [class]="cx('summary')" [pBind]="ptm('summary')">
        <strong [class]="cx('total')" [pBind]="ptm('total')">{{ text(total()) }}</strong>
        <span [class]="cx('count')" [pBind]="ptm('count')">· {{ summaryText() }}</span>
        @if (errorCount() > 0) {
          <span [class]="cx('errors')" [pBind]="ptm('errors')"><i class="pi pi-times-circle" aria-hidden="true"></i>{{ errorsText() }}</span>
        }
        @if (showCriticalPath()) {
          <span [class]="cx('legend')" [pBind]="ptm('legend')"><span [class]="cx('swatch')" [pBind]="ptm('swatch')" aria-hidden="true"></span>{{ texts().criticalPath }}</span>
        }
      </p>
    }
    @if (ownState(); as state) {
      <div [class]="cx('state')" [pBind]="ptm('state')"><ng-container [ngTemplateOutlet]="state" /></div>
    } @else if (spans().length === 0) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts().empty }}</p>
    } @else {
      <div #grid [class]="cx('grid')" [pBind]="ptm('grid')" role="treegrid" aria-readonly="true" [attr.aria-label]="ariaLabel() ?? texts().label">
        <div [class]="cx('head')" [pBind]="ptm('head')" role="row">
          <span [class]="cx('headName')" [pBind]="ptm('headName')" role="columnheader">{{ texts().head }}</span>
          <span #axis [class]="cx('headTime')" [pBind]="ptm('headTime')" role="columnheader">
            @for (tick of ticks(); track tick.t) {
              <span [class]="cx('tick')" [pBind]="ptm('tick')" [style.left.%]="tick.at * 100">{{ tick.label }}</span>
            }
          </span>
        </div>
        @for (view of views(); track view.span.id) {
          <div
            [class]="cx('item', { selected: view.selected, error: view.error })"
            [pBind]="ptm('item')"
            role="row"
            [attr.data-span-id]="view.span.id"
            [attr.aria-level]="view.depth + 1"
            [attr.aria-expanded]="view.hasChildren ? view.expanded : null"
            [attr.aria-selected]="view.selected"
            [attr.aria-label]="view.description"
            [tabindex]="tabStop() === view.span.id ? 0 : -1"
            (click)="onClick($event, view.span.id)"
            (keydown)="onKey($event, view.span.id)"
          >
            <span [class]="cx('name')" [pBind]="ptm('name')" role="gridcell" [style.--ox-span-depth]="view.depth">
              @if (view.hasChildren) {
                <i [class]="cx('twisty') + (view.expanded ? ' pi pi-chevron-down' : ' pi pi-chevron-right')" [pBind]="ptm('twisty')" data-ox-twisty aria-hidden="true"></i>
              } @else {
                <span [class]="cx('twisty')" [pBind]="ptm('twisty')" aria-hidden="true"></span>
              }
              @if (ownLabel(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
              } @else {
                @if (view.error) {
                  <i [class]="cx('errorIcon') + ' pi pi-times-circle'" [pBind]="ptm('errorIcon')" aria-hidden="true"></i>
                }
                @if (view.span.group) {
                  <span [class]="cx('group')" [pBind]="ptm('group')">{{ view.span.group }}</span>
                }
                <span [class]="cx('label')" [pBind]="ptm('label')">{{ view.span.name }}</span>
              }
            </span>
            <span [class]="cx('time')" [pBind]="ptm('time')" role="gridcell">
              @if (ownBar(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
              } @else {
                <span [class]="cx('bar', { critical: view.critical })" [pBind]="ptm('bar')" [style.left.%]="view.left" [style.width.%]="view.width"></span>
                <span [class]="cx('duration')" [pBind]="ptm('duration')" [style.left.%]="view.left + view.width">{{ view.duration }}</span>
              }
            </span>
          </div>
        }
      </div>
    }
  `,
  providers: [SpanWaterfallStyle, { provide: SPAN_WATERFALL_INSTANCE, useExisting: OxSpanWaterfall }, { provide: PARENT_INSTANCE, useExisting: OxSpanWaterfall }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSpanWaterfall extends BaseComponent<SpanWaterfallPassThrough> {
  componentName = 'OxSpanWaterfall';
  $pcOxSpanWaterfall: OxSpanWaterfall | undefined = inject(SPAN_WATERFALL_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SpanWaterfallStyle);

  /** The spans, in any order; the tree comes from `parentId`. */
  readonly spans = input<readonly OxSpan[]>([]);
  /** The `id` of the selected span, `null` for none. The component does not set it: answer `onSelect`. */
  readonly selectedId = input<string | null>(null);
  /** Marks the critical path with the accent colour and a legend. */
  readonly showCriticalPath = input(true, { transform: booleanAttribute });
  /** The line above the grid: total duration, counts, errors and the legend. */
  readonly showSummary = input(true, { transform: booleanAttribute });
  /** How a duration reads; `850 ms`, `4.2 s`, `3m 05s` by default. */
  readonly formatDuration = input<((ms: number) => string) | null>(null);
  /** Text for no spans (already translated); the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The accessible name of the grid (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A span was selected, by click, Enter or Space. */
  readonly onSelect = output<OxSpan>();

  /** The template for the name cell, as an input; the same as projecting `oxSpanLabel`. */
  readonly labelTemplate = input<TemplateRef<SpanContext> | null>(null);
  /** The template for the time cell, as an input; the same as projecting `oxSpanBar`. */
  readonly barTemplate = input<TemplateRef<SpanContext> | null>(null);
  /** What replaces the grid, as an input; the same as projecting `oxSpanState`. The summary stays. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  private readonly labelSlot = contentChild(OxSpanLabel);
  private readonly barSlot = contentChild(OxSpanBar);
  private readonly stateSlot = contentChild(OxSpanState);
  protected readonly ownLabel = computed(() => this.labelTemplate() ?? this.labelSlot()?.template ?? null);
  protected readonly ownBar = computed(() => this.barTemplate() ?? this.barSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly grid = viewChild<ElementRef<HTMLElement>>('grid');
  private readonly axis = viewChild<ElementRef<HTMLElement>>('axis');
  private readonly axisWidth = signal(240);
  private readonly collapsed = signal<ReadonlySet<string>>(new Set());
  private readonly focusedId = signal<string | null>(null);

  private readonly extent = computed(() => spanExtent(this.spans()));
  protected readonly total = computed(() => this.extent().end - this.extent().start);
  private readonly critical = computed(() => (this.showCriticalPath() ? criticalPath(this.spans()) : new Set<string>()));
  private readonly rows = computed(() => visibleRows(this.spans(), this.collapsed()));
  protected readonly errorCount = computed(() => this.spans().filter((span) => span.error).length);
  private readonly groupCount = computed(() => new Set(this.spans().map((span) => span.group ?? '')).size);
  protected readonly summaryText = computed(() => fill(this.texts().summary, { spans: this.spans().length, groups: this.groupCount() }));
  protected readonly errorsText = computed(() => fill(this.texts().errors, { count: this.errorCount() }));

  protected readonly ticks = computed(() => {
    const total = this.total();
    return offsetTicks(total, Math.max(2, Math.floor(this.axisWidth() / 64))).ticks.map((t) => ({ t, at: t / total, label: this.text(t) }));
  });

  /** The rows with their words and positions resolved. */
  protected readonly views = computed<readonly SpanView[]>(() => {
    const start = this.extent().start;
    const total = this.total();
    const critical = this.critical();
    const selected = this.selectedId();
    const { error, onCriticalPath } = this.texts();
    return this.rows().map((row) => {
      const span = row.span;
      const duration = this.text(span.duration);
      const isCritical = critical.has(span.id);
      return {
        span,
        depth: row.depth,
        hasChildren: row.hasChildren,
        expanded: row.expanded,
        selected: span.id === selected,
        critical: isCritical,
        error: !!span.error,
        duration,
        left: ((span.start - start) / total) * 100,
        width: (span.duration / total) * 100,
        description: [span.group, span.name].filter(Boolean).join(' ') + `, ${duration}` + (span.error ? `, ${error}` : '') + (isCritical ? `, ${onCriticalPath}` : ''),
      };
    });
  });

  protected readonly tabStop = computed(() => {
    const ids = this.rows().map((row) => row.span.id);
    const focused = this.focusedId();
    if (focused && ids.includes(focused)) return focused;
    const selected = this.selectedId();
    return selected && ids.includes(selected) ? selected : (ids[0] ?? null);
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    effect(() => {
      const element = this.axis()?.nativeElement;
      if (!element || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => this.axisWidth.set(entry.contentRect.width || 240));
      observer.observe(element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  protected text(ms: number): string {
    return (this.formatDuration() ?? defaultDuration)(ms);
  }

  protected toggle(id: string, open?: boolean): void {
    this.collapsed.update((set) => {
      const next = new Set(set);
      const isOpen = !next.has(id);
      if (open ?? !isOpen) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected select(id: string): void {
    this.focusedId.set(id);
    const span = this.spans().find((candidate) => candidate.id === id);
    if (span) this.onSelect.emit(span);
  }

  /** A press on the twisty opens or closes; anywhere else on the row selects. */
  protected onClick(event: MouseEvent, id: string): void {
    if ((event.target as Element).closest('[data-ox-twisty]')) this.toggle(id);
    else this.select(id);
  }

  protected onKey(event: KeyboardEvent, id: string): void {
    if (event.target !== event.currentTarget) return;
    const rows = this.rows();
    const index = rows.findIndex((row) => row.span.id === id);
    const row = rows[index];
    if (!row) return;
    let target: string | null = null;
    switch (event.key) {
      case 'ArrowDown':
        target = rows[index + 1]?.span.id ?? null;
        break;
      case 'ArrowUp':
        target = rows[index - 1]?.span.id ?? null;
        break;
      case 'Home':
        target = rows[0].span.id;
        break;
      case 'End':
        target = rows[rows.length - 1].span.id;
        break;
      case 'ArrowRight':
        if (row.hasChildren && !row.expanded) this.toggle(id, true);
        else if (row.expanded) target = rows[index + 1]?.span.id ?? null;
        break;
      case 'ArrowLeft':
        if (row.expanded) this.toggle(id, false);
        else target = row.parentId;
        break;
      case 'Enter':
      case ' ':
        this.select(id);
        break;
      default:
        return;
    }
    event.preventDefault();
    if (target) this.focusRow(target);
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private focusRow(id: string): void {
    this.focusedId.set(id);
    const element = this.grid()?.nativeElement.querySelector<HTMLElement>(`[data-span-id="${CSS.escape(id)}"]`);
    element?.focus();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[SPAN_WATERFALL_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
