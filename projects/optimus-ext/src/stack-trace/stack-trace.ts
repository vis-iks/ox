import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { type StackFrame, frameLocation, groupFrames, parseStackTrace, snippetLines } from './stack-trace-model';
import { StackTraceStyle } from './stack-trace-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface StackTracePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  spacer?: Record<string, unknown>;
  status?: Record<string, unknown>;
  copy?: Record<string, unknown>;
  body?: Record<string, unknown>;
  message?: Record<string, unknown>;
  none?: Record<string, unknown>;
  frames?: Record<string, unknown>;
  group?: Record<string, unknown>;
  fold?: Record<string, unknown>;
  frame?: Record<string, unknown>;
  separator?: Record<string, unknown>;
  kind?: Record<string, unknown>;
  fn?: Record<string, unknown>;
  location?: Record<string, unknown>;
  snippet?: Record<string, unknown>;
  snippetLine?: Record<string, unknown>;
  snippetNumber?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `showLibrary` and `hideLibrary` (`{count}`
 * frames), `libraryFrames` (`{count}`, the fold's name), `app`, `library` and `anonymous` (the word
 * of a frame's kind and a frame without a name), `noFrames`, `copied` and `copyFailed`. What is
 * spoken is under `translation.aria`: `copy` (the button) and `source` (`{file}`, a snippet).
 */
export const STACK_TRACE_TRANSLATION_KEYS = {
  showLibrary: 'oxStackTraceShowLibrary',
  hideLibrary: 'oxStackTraceHideLibrary',
  libraryFrames: 'oxStackTraceLibraryFrames',
  app: 'oxStackTraceApp',
  library: 'oxStackTraceLibrary',
  anonymous: 'oxStackTraceAnonymous',
  noFrames: 'oxStackTraceNoFrames',
  copied: 'oxStackTraceCopied',
  copyFailed: 'oxStackTraceCopyFailed',
  copy: 'oxStackTraceCopy',
  source: 'oxStackTraceSource',
} as const;

type TextKey = keyof typeof STACK_TRACE_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['copy', 'source'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  showLibrary: 'Show library frames ({count})',
  hideLibrary: 'Hide library frames ({count})',
  libraryFrames: '{count} library frames',
  app: 'App',
  library: 'Library',
  anonymous: '(anonymous)',
  noFrames: 'No frames recognised in this trace.',
  copied: 'Copied',
  copyFailed: 'Could not copy',
  copy: 'Copy the stack trace',
  source: 'Source of {file}',
};

/** A frame with its words resolved, for a template that draws it. */
export interface StackFrameView {
  readonly frame: StackFrame;
  /** "App" or "Library" in words. */
  readonly kind: string;
  /** The function, or the word for a frame without one. */
  readonly name: string;
  /** `file:line:column`, empty without a file. */
  readonly location: string;
  /** Your code, as opposed to a library. */
  readonly app: boolean;
}
export interface StackFrameContext {
  readonly $implicit: StackFrameView;
}

/** Draws a frame's kind, function and location. The row, its fold and the source snippet stay. */
@Directive({ selector: 'ng-template[oxStackFrame]' })
export class OxStackFrame {
  readonly template = inject<TemplateRef<StackFrameContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStackFrame, context: unknown): context is StackFrameContext {
    void context;
    return true;
  }
}

const STACK_TRACE_INSTANCE = new InjectionToken<OxStackTrace>('STACK_TRACE_INSTANCE');
const SHOW_MS = 1600;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A stack trace, parsed (JavaScript, Java and Go shapes, see `parseStackTrace`): the message, then
 * the frames with your code standing out and each run of library frames folded into one row that
 * opens on demand. When `sources` has the file of an app frame, the frame opens to its source
 * around the line. Copy puts the original text on the clipboard.
 *
 * ```html
 * <ox-stack-trace [trace]="error.stack" [appPrefixes]="['src/']" [sources]="files" />
 * ```
 */
@Component({
  selector: 'ox-stack-trace',
  imports: [Bind, NgTemplateOutlet, ButtonModule],
  template: `
    <ng-template #line let-view>
      @if (ownFrame(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
      } @else {
        <span [class]="cx('kind')" [pBind]="ptm('kind')">{{ view.kind }}</span>
        <span [class]="cx('fn')" [pBind]="ptm('fn')">{{ view.name }}</span>
        @if (view.location) {
          <span [class]="cx('location')" [pBind]="ptm('location')">{{ view.location }}</span>
        }
      }
    </ng-template>

    @if (showToolbar()) {
      <div [class]="cx('bar')" [pBind]="ptm('bar')">
        @if (libraryCount() > 0) {
          <p-button
            type="button"
            size="small"
            severity="secondary"
            [class]="cx('toggle')"
            [pt]="part('toggle')"
            [text]="true"
            [icon]="showLibrary() ? 'pi pi-eye-slash' : 'pi pi-eye'"
            [label]="countText(showLibrary() ? 'hideLibrary' : 'showLibrary', libraryCount())"
            (onClick)="showLibrary.set(!showLibrary())"
          />
        }
        <span [class]="cx('spacer')" [pBind]="ptm('spacer')"></span>
        <span [class]="cx('status')" [pBind]="ptm('status')" role="status">
          @if (copied(); as state) {
            {{ state === 'failed' ? texts().copyFailed : texts().copied }}
          }
        </span>
        <p-button type="button" severity="secondary" [class]="cx('copy')" [pt]="part('copy')" [text]="true" [rounded]="true" icon="pi pi-copy" [ariaLabel]="texts().copy" (onClick)="copy()" />
      </div>
    }

    <div [class]="cx('body')" [pBind]="ptm('body')">
      @if (parsed().message) {
        <p [class]="cx('message')" [pBind]="ptm('message')">{{ parsed().message }}</p>
      }
      @if (parsed().frames.length === 0) {
        <p [class]="cx('none')" [pBind]="ptm('none')">{{ texts().noFrames }}</p>
      }
      <ol [class]="cx('frames')" [pBind]="ptm('frames')">
        @for (group of groups(); track group.key) {
          @if (group.library) {
            <li [class]="cx('group')" [pBind]="ptm('group')">
              <details [open]="showLibrary()">
                <summary [class]="cx('fold')" [pBind]="ptm('fold')">
                  <i class="pi pi-chevron-right" aria-hidden="true"></i>
                  {{ countText('libraryFrames', group.frames.length) }}
                </summary>
                <ol [class]="cx('frames')" [pBind]="ptm('frames')">
                  @for (frame of group.frames; track frame.index) {
                    <li [class]="cx('frame', { app: false })" [pBind]="ptm('frame')">
                      <ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ $implicit: viewOf(frame) }" />
                    </li>
                  }
                </ol>
              </details>
            </li>
          } @else {
            @for (frame of group.frames; track frame.index) {
              @if (frame.separator) {
                <li [class]="cx('separator')" [pBind]="ptm('separator')">{{ frame.raw }}</li>
              } @else if (snippet(frame); as lines) {
                <li [class]="cx('frame', { app: true })" [pBind]="ptm('frame')">
                  <details>
                    <summary><ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ $implicit: viewOf(frame) }" /></summary>
                    <pre [class]="cx('snippet')" [pBind]="ptm('snippet')" [attr.aria-label]="sourceText(frame.file)">@for (row of lines; track row.number) {<span [class]="cx('snippetLine', { current: row.current })" [pBind]="ptm('snippetLine')"><span [class]="cx('snippetNumber')" [pBind]="ptm('snippetNumber')">{{ row.number }}</span>{{ row.text }}</span>}</pre>
                  </details>
                </li>
              } @else {
                <li [class]="cx('frame', { app: true })" [pBind]="ptm('frame')">
                  <ng-container [ngTemplateOutlet]="line" [ngTemplateOutletContext]="{ $implicit: viewOf(frame) }" />
                </li>
              }
            }
          }
        }
      </ol>
    </div>
  `,
  providers: [StackTraceStyle, { provide: STACK_TRACE_INSTANCE, useExisting: OxStackTrace }, { provide: PARENT_INSTANCE, useExisting: OxStackTrace }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxStackTrace extends BaseComponent<StackTracePassThrough> {
  componentName = 'OxStackTrace';
  $pcOxStackTrace: OxStackTrace | undefined = inject(STACK_TRACE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(StackTraceStyle);

  /** The trace as text, as an error prints it. */
  readonly trace = input('');
  /** Packages or folders of your code (`com.northstar.`, `src/`); otherwise well-known library paths decide. */
  readonly appPrefixes = input<readonly string[]>([]);
  /** Source text by file name, for the snippet under an app frame. */
  readonly sources = input<Readonly<Record<string, string>> | null>(null);
  /** Lines of source shown above and below the frame's line. */
  readonly contextLines = input(3);
  /** Whether the runs of library frames are open. Two-way. */
  readonly showLibrary = model(false);
  /** The bar with the library toggle and the copy button. */
  readonly showToolbar = input(true, { transform: booleanAttribute });

  /** The trace was put on the clipboard (or the browser refused: `copied` is `false`). */
  readonly onCopy = output<{ readonly text: string; readonly copied: boolean }>();

  /** `oxStackFrame` as an input, for a wrapper that passes its own content on. */
  readonly frameTemplate = input<TemplateRef<StackFrameContext> | null>(null);
  private readonly frameSlot = contentChild(OxStackFrame);
  protected readonly ownFrame = computed(() => this.frameTemplate() ?? this.frameSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly parsed = computed(() => parseStackTrace(this.trace(), this.appPrefixes()));
  protected readonly groups = computed(() => groupFrames(this.parsed().frames));
  protected readonly libraryCount = computed(() => this.parsed().frames.filter((frame) => !frame.app && !frame.separator).length);
  protected readonly copied = signal<'copied' | 'failed' | null>(null);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }

  protected viewOf(frame: StackFrame): StackFrameView {
    const texts = this.texts();
    return { frame, kind: frame.app ? texts.app : texts.library, name: frame.fn ?? texts.anonymous, location: frameLocation(frame), app: frame.app };
  }

  protected snippet(frame: StackFrame) {
    return snippetLines(frame, this.sources(), this.contextLines());
  }

  protected countText(key: 'showLibrary' | 'hideLibrary' | 'libraryFrames', count: number): string {
    return fill(this.texts()[key], { count });
  }

  protected sourceText(file: string | null): string {
    return fill(this.texts().source, { file: file ?? '' });
  }

  /** Puts the trace's text on the clipboard and says so for a moment. */
  protected async copy(): Promise<void> {
    const text = this.trace();
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    this.copied.set(ok ? 'copied' : 'failed');
    this.onCopy.emit({ text, copied: ok });
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.copied.set(null), SHOW_MS));
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof StackTracePassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[STACK_TRACE_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
