import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, Injector, TemplateRef, ViewEncapsulation, afterNextRender, computed, contentChild, effect, inject, input, model, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { type TextSegment, highlightSegments, matchesQuery } from 'optimus-ext/log-viewer';
import { map } from 'rxjs';
import {
  type AnsiSpan,
  CONSOLE_STEP_ICONS,
  type ConsoleLine,
  type ConsoleStep,
  type ConsoleStepStatus,
  type ParsedConsoleLine,
  formatConsoleTime,
  formatStepDuration,
  opensByItself,
  parseAnsi,
  stripAnsi,
} from './log-console-model';
import { LogConsoleStyle } from './log-console-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface LogConsolePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  search?: Record<string, unknown>;
  matches?: Record<string, unknown>;
  autoScroll?: Record<string, unknown>;
  screen?: Record<string, unknown>;
  step?: Record<string, unknown>;
  head?: Record<string, unknown>;
  chevron?: Record<string, unknown>;
  statusIcon?: Record<string, unknown>;
  name?: Record<string, unknown>;
  status?: Record<string, unknown>;
  badge?: Record<string, unknown>;
  duration?: Record<string, unknown>;
  lines?: Record<string, unknown>;
  line?: Record<string, unknown>;
  number?: Record<string, unknown>;
  time?: Record<string, unknown>;
  text?: Record<string, unknown>;
  span?: Record<string, unknown>;
  mark?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: the search box's `placeholder`, `matches`
 * (`{count}` lines), `autoScrollOn` and `autoScrollOff`, `noOutput` (a step without lines), `empty`
 * (no steps) and the five status names. What is spoken is under `translation.aria`: `label` (the
 * console) and `search` (the box).
 */
export const LOG_CONSOLE_TRANSLATION_KEYS = {
  placeholder: 'oxLogConsolePlaceholder',
  matches: 'oxLogConsoleMatches',
  autoScrollOn: 'oxLogConsoleAutoScrollOn',
  autoScrollOff: 'oxLogConsoleAutoScrollOff',
  noOutput: 'oxLogConsoleNoOutput',
  empty: 'oxLogConsoleEmpty',
  pending: 'oxLogConsolePending',
  running: 'oxLogConsoleRunning',
  success: 'oxLogConsoleSuccess',
  failed: 'oxLogConsoleFailed',
  skipped: 'oxLogConsoleSkipped',
  label: 'oxLogConsoleLabel',
  search: 'oxLogConsoleSearch',
} as const;

type TextKey = keyof typeof LOG_CONSOLE_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'search'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  placeholder: 'Search the output',
  matches: '{count} matching lines',
  autoScrollOn: 'Auto-scroll on',
  autoScrollOff: 'Auto-scroll off',
  noOutput: 'No output yet.',
  empty: 'No steps yet.',
  pending: 'Pending',
  running: 'Running',
  success: 'Succeeded',
  failed: 'Failed',
  skipped: 'Skipped',
  label: 'Console output',
  search: 'Search the output',
};

/** A step with its words resolved, for a template that draws its header. */
export interface ConsoleStepView {
  readonly step: ConsoleStep;
  /** The status in words. */
  readonly status: string;
  /** The status' icon classes. */
  readonly icon: string;
  /** Lines that match the search. */
  readonly matches: number;
  /** "3 m 07 s", `null` before the step starts. */
  readonly duration: string | null;
  readonly open: boolean;
}
export interface ConsoleStepContext {
  readonly $implicit: ConsoleStepView;
}

/** A line of a step, ready to draw. */
export interface ConsoleLineView {
  readonly step: ConsoleStep;
  /** 1-based, within the step. */
  readonly number: number;
  /** The line parsed: its `spans`, its `plain` text and its formatted `time`. */
  readonly line: ParsedConsoleLine;
}
export interface ConsoleLineContext {
  readonly $implicit: ConsoleLineView;
}

/** Draws what is in a step's header: the status icon, name, status, matches and duration. The `summary`, its chevron and its keys stay. */
@Directive({ selector: 'ng-template[oxLogConsoleHead]' })
export class OxLogConsoleHead {
  readonly template = inject<TemplateRef<ConsoleStepContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogConsoleHead, context: unknown): context is ConsoleStepContext {
    void context;
    return true;
  }
}

/** What stands in place of the steps (a skeleton while loading, an error message). The bar stays and works. */
@Directive({ selector: 'ng-template[oxLogConsoleState]' })
export class OxLogConsoleState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogConsoleState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

/** Draws what is in a line: its number, time and text. The `li` stays. */
@Directive({ selector: 'ng-template[oxLogConsoleLine]' })
export class OxLogConsoleLine {
  readonly template = inject<TemplateRef<ConsoleLineContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxLogConsoleLine, context: unknown): context is ConsoleLineContext {
    void context;
    return true;
  }
}

interface ShownStep {
  readonly step: ConsoleStep;
  readonly lines: readonly ParsedConsoleLine[];
  readonly matches: number;
}

const LOG_CONSOLE_INSTANCE = new InjectionToken<OxLogConsole>('LOG_CONSOLE_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** The class names of a span's colour and weight. */
function tonesOf(span: AnsiSpan): readonly string[] {
  return [
    span.color ? `ox-log-console-ansi-${span.color}` : '',
    span.bold ? 'ox-log-console-ansi-bold' : '',
    span.dim ? 'ox-log-console-ansi-dim' : '',
    span.italic ? 'ox-log-console-ansi-italic' : '',
    span.underline ? 'ox-log-console-ansi-underline' : '',
  ].filter(Boolean);
}

/**
 * A build or release console: steps (name, status with icon and word, duration) that fold open and
 * shut, each with its output: ANSI colours mapped to tones, line numbers and times. Running and
 * failed steps are open; a search opens the steps it matches and marks the lines. With auto-scroll
 * on it keeps to the newest line; scrolling up turns it off, and back to the end turns it on again.
 * Output is whatever you stream in; nothing is run.
 *
 * ```html
 * <ox-log-console [steps]="steps()" [(autoScroll)]="follow" height="20rem" />
 * ```
 */
@Component({
  selector: 'ox-log-console',
  imports: [Bind, NgTemplateOutlet, ButtonModule, IconField, InputIcon, InputText, SpinnerIcon],
  template: `
    <div [class]="cx('bar')" [pBind]="ptm('bar')">
      <p-iconfield [class]="cx('search')" [pt]="part('search')" iconPosition="left">
        <p-inputicon class="pi pi-search" />
        <input pInputText type="search" [attr.placeholder]="texts().placeholder" [attr.aria-label]="texts().search" [value]="search()" (input)="typed($any($event.target).value)" />
      </p-iconfield>
      @if (search()) {
        <span [class]="cx('matches')" [pBind]="ptm('matches')" role="status">{{ matchText(totalMatches()) }}</span>
      }
      <p-button
        type="button"
        size="small"
        severity="secondary"
        [class]="cx('autoScroll')"
        [pt]="part('autoScroll')"
        [text]="true"
        [icon]="autoScroll() ? 'pi pi-lock' : 'pi pi-lock-open'"
        [label]="autoScroll() ? texts().autoScrollOn : texts().autoScrollOff"
        (onClick)="autoScroll.set(!autoScroll())"
      />
    </div>

    @if (ownState(); as state) {
      <div [class]="cx('screen')" [pBind]="ptm('screen')" [style.height]="height()">
        <ng-container [ngTemplateOutlet]="state" />
      </div>
    } @else {
    <section #screen [class]="cx('screen')" [pBind]="ptm('screen')" tabindex="0" [style.height]="height()" [attr.aria-label]="ariaLabel() ?? texts().label" (scroll)="onScroll()">
      @for (shown of shown(); track shown.step.id) {
        @let view = viewOf(shown);
        <details [class]="cx('step', { status: shown.step.status })" [pBind]="ptm('step')" [open]="view.open" (toggle)="onToggle(shown, $event)">
          <summary [class]="cx('head')" [pBind]="ptm('head')">
            <i [class]="cx('chevron') + ' pi pi-chevron-right'" [pBind]="ptm('chevron')" aria-hidden="true"></i>
            @if (ownHead(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
            } @else {
              @if (view.icon === spinner) {
                <svg data-p-icon="spinner" [class]="cx('statusIcon') + ' pi-spin'" [pBind]="ptm('statusIcon')" style="width: 1em; height: 1em" aria-hidden="true"></svg>
              } @else {
                <i [class]="cx('statusIcon') + ' ' + view.icon" [pBind]="ptm('statusIcon')" aria-hidden="true"></i>
              }
              <span [class]="cx('name')" [pBind]="ptm('name')">{{ shown.step.name }}</span>
              <span [class]="cx('status')" [pBind]="ptm('status')">{{ view.status }}</span>
              @if (shown.matches > 0) {
                <span [class]="cx('badge')" [pBind]="ptm('badge')">{{ matchText(shown.matches) }}</span>
              }
              @if (view.duration) {
                <span [class]="cx('duration')" [pBind]="ptm('duration')">{{ view.duration }}</span>
              }
            }
          </summary>
          @if (shown.lines.length === 0) {
            <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().noOutput }}</p>
          } @else {
            <ol [class]="cx('lines')" [pBind]="ptm('lines')">
              @for (line of shown.lines; track $index) {
                <li [class]="cx('line')" [pBind]="ptm('line')">
                  @if (ownLine(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: { step: shown.step, number: $index + 1, line } }" />
                  } @else {
                    <span [class]="cx('number')" [pBind]="ptm('number')" aria-hidden="true">{{ $index + 1 }}</span>
                    @if (line.time) {
                      <span [class]="cx('time')" [pBind]="ptm('time')">{{ line.time }}</span>
                    }
                    <span [class]="cx('text')" [pBind]="ptm('text')">
                      @for (span of line.spans; track $index) {
                        <span [class]="tonesOf(span)" [pBind]="ptm('span')">
                          @for (part of segments(span.text); track $index) {
                            @if (part.match) {
                              <mark [class]="cx('mark')" [pBind]="ptm('mark')">{{ part.text }}</mark>
                            } @else {
                              <span>{{ part.text }}</span>
                            }
                          }
                        </span>
                      }
                    </span>
                  }
                </li>
              }
            </ol>
          }
        </details>
      } @empty {
        <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().empty }}</p>
      }
    </section>
    }
  `,
  providers: [LogConsoleStyle, { provide: LOG_CONSOLE_INSTANCE, useExisting: OxLogConsole }, { provide: PARENT_INSTANCE, useExisting: OxLogConsole }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxLogConsole extends BaseComponent<LogConsolePassThrough> {
  componentName = 'OxLogConsole';
  $pcOxLogConsole: OxLogConsole | undefined = inject(LOG_CONSOLE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(LogConsoleStyle);

  /** The steps in order, each with its status and output. */
  readonly steps = input<readonly ConsoleStep[]>([]);
  /** Keeps to the newest line; scrolling up turns it off, reaching the end turns it on. Two-way. */
  readonly autoScroll = model(true);
  /** The text to search for in the output; steps with matches open. Two-way. */
  readonly search = model('');
  /** Height of the console (a CSS length). */
  readonly height = input('24rem');
  /** How a line's time reads; by default `HH:mm:ss` in `locale` and `timeZone`. */
  readonly formatTime = input<((iso: string) => string) | null>(null);
  /** The locale of the default time format. */
  readonly locale = input('en-GB');
  /** The time zone of the default time format; the browser's when `null`. */
  readonly timeZone = input<string | null>(null);
  /** How a step's duration reads; by default `3 m 07 s`. */
  readonly formatDuration = input<(ms: number) => string>(formatStepDuration);
  /** Drawn as an SVG: a turning glyph of the icon font wobbles, its middle is not that of its box. */
  protected readonly spinner = CONSOLE_STEP_ICONS.running;
  /** Icon classes per status, over the default ones. */
  readonly icons = input<Readonly<Partial<Record<ConsoleStepStatus, string>>>>({});
  /** The accessible name of the console (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** `oxLogConsoleHead` and `oxLogConsoleLine` as inputs, for a wrapper that passes its own content on. */
  readonly headTemplate = input<TemplateRef<ConsoleStepContext> | null>(null);
  /** The template for a line, as an input; the same as projecting `oxLogConsoleLine`. */
  readonly lineTemplate = input<TemplateRef<ConsoleLineContext> | null>(null);

  /** What replaces the steps, for a wrapper; the same as projecting `oxLogConsoleState`. The bar stays. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);
  /** Milliseconds a typed search waits before it applies; `0` applies at once. */
  readonly searchDebounce = input(250);
  private readonly stateSlot = contentChild(OxLogConsoleState);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly head = contentChild(OxLogConsoleHead);
  private readonly lineSlot = contentChild(OxLogConsoleLine);
  protected readonly ownHead = computed(() => this.headTemplate() ?? this.head()?.template ?? null);
  protected readonly ownLine = computed(() => this.lineTemplate() ?? this.lineSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly scope = inject(Injector);
  private readonly screen = viewChild<ElementRef<HTMLElement>>('screen');
  private readonly cache = new WeakMap<ConsoleLine, ParsedConsoleLine>();
  /** Steps opened or closed by hand (wins over the automatic state). */
  private readonly toggled = signal<ReadonlyMap<string, boolean>>(new Map());

  protected readonly shown = computed<readonly ShownStep[]>(() => {
    const query = this.search();
    return this.steps().map((step) => {
      const lines = step.lines.map((line) => this.parse(line));
      return { step, lines, matches: query ? lines.filter((line) => matchesQuery(line.plain, query)).length : 0 };
    });
  });
  protected readonly totalMatches = computed(() => this.shown().reduce((sum, step) => sum + step.matches, 0));

  constructor() {
    super();
    effect(() => {
      this.shown();
      if (this.autoScroll()) afterNextRender(() => this.scrollToEnd(), { injector: this.scope });
    });
  }

  /** The box was typed in: applies after `searchDebounce`. */
  protected typed(value: string): void {
    clearTimeout(this.timer);
    const wait = this.searchDebounce();
    if (wait <= 0) this.search.set(value);
    else this.timer = setTimeout(() => this.search.set(value), wait);
  }

  protected viewOf(shown: ShownStep): ConsoleStepView {
    const status = shown.step.status;
    return {
      step: shown.step,
      status: this.texts()[status],
      icon: this.icons()[status] ?? CONSOLE_STEP_ICONS[status],
      matches: shown.matches,
      duration: shown.step.durationMs === null ? null : this.formatDuration()(shown.step.durationMs),
      open: this.isOpen(shown),
    };
  }

  protected isOpen(shown: ShownStep): boolean {
    return this.toggled().get(shown.step.id) ?? opensByItself(shown.step.status, shown.matches);
  }

  protected onToggle(shown: ShownStep, event: Event): void {
    const open = (event.target as HTMLDetailsElement).open;
    if (open === this.isOpen(shown)) return;
    this.toggled.update((map) => new Map(map).set(shown.step.id, open));
  }

  protected onScroll(): void {
    const screen = this.screen()?.nativeElement;
    if (!screen) return;
    const atEnd = screen.scrollHeight - screen.scrollTop - screen.clientHeight < 24;
    if (atEnd !== this.autoScroll()) this.autoScroll.set(atEnd);
  }

  protected segments(text: string): readonly TextSegment[] {
    return highlightSegments(text, this.search());
  }

  protected tonesOf = tonesOf;

  protected matchText(count: number): string {
    return fill(this.texts().matches, { count });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof LogConsolePassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private parse(line: ConsoleLine): ParsedConsoleLine {
    let parsed = this.cache.get(line);
    if (!parsed) {
      const format = this.formatTime();
      parsed = { spans: parseAnsi(line.text), plain: stripAnsi(line.text), time: line.time ? (format ? format(line.time) : formatConsoleTime(line.time, this.locale(), this.timeZone() ?? undefined)) : null };
      this.cache.set(line, parsed);
    }
    return parsed;
  }

  private scrollToEnd(): void {
    const screen = this.screen()?.nativeElement;
    if (screen) screen.scrollTop = screen.scrollHeight;
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[LOG_CONSOLE_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
