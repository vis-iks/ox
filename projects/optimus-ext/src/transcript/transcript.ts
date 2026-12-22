import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, afterRenderEffect, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { TranscriptStyle } from './transcript-style';

/** One timed line of a transcript; `start` and `end` are seconds. */
export interface TranscriptCue {
  readonly start: number;
  /** Where it stops; when left out it lasts until the next cue starts. */
  readonly end?: number;
  readonly text: string;
}

/** A heading in the transcript, from `start` (seconds) until the next chapter. */
export interface TranscriptChapter {
  readonly start: number;
  readonly title: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface TranscriptPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  group?: Record<string, unknown>;
  chapter?: Record<string, unknown>;
  chapterButton?: Record<string, unknown>;
  cue?: Record<string, unknown>;
  time?: Record<string, unknown>;
  text?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows: `label` is a key of Optimus's `translation.aria`, `empty` a
 * top-level key of the translation.
 */
export const TRANSCRIPT_TRANSLATION_KEYS = { label: 'oxTranscriptLabel', empty: 'oxTranscriptEmpty' } as const;

const DEFAULT_TEXTS = {
  label: 'Transcript',
  empty: 'There is no transcript.',
};

const TRANSCRIPT_INSTANCE = new InjectionToken<OxTranscript>('TRANSCRIPT_INSTANCE');

/** `m:ss`, or `h:mm:ss` from an hour on; digits in the `locale`'s numerals. */
export function formatTranscriptTime(seconds: number, locale?: string): string {
  const number = new Intl.NumberFormat(locale, { useGrouping: false });
  const two = new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: 2 });
  const whole = Math.max(0, Math.floor(seconds));
  const h = Math.floor(whole / 3600);
  const m = Math.floor((whole % 3600) / 60);
  const s = two.format(whole % 60);
  return h ? `${number.format(h)}:${two.format(m)}:${s}` : `${number.format(m)}:${s}`;
}

/** The index of the item (a chapter, a cue) that `time` is in, by start; -1 before the first. */
function indexAt(items: readonly { readonly start: number }[], time: number): number {
  let found = -1;
  for (let i = 0; i < items.length; i++) {
    if (items[i].start <= time) found = i;
    else break;
  }
  return found;
}

/** The index of the cue spoken at `time`, or -1 between cues (past one's `end`) or before the first. */
export function transcriptCueAt(cues: readonly TranscriptCue[], time: number): number {
  const index = indexAt(cues, time);
  if (index < 0) return -1;
  const end = cues[index].end;
  return end !== undefined && time >= end ? -1 : index;
}

/**
 * A transcript: timed lines under optional chapter headings, each with its time. The line being
 * spoken at `time` is marked (`aria-current`) and, with `follow`, kept in view; clicking a chapter
 * or a line emits `onSeek` with its start. The host scrolls when its owner gives it a height.
 * Cues are in time order.
 *
 * ```html
 * <ox-transcript [cues]="cues" [chapters]="chapters" [time]="time()" (onSeek)="time.set($event)" />
 * ```
 */
@Component({
  selector: 'ox-transcript',
  imports: [Bind],
  template: `
    @if (cues().length) {
      <div [class]="cx('list')" [pBind]="ptm('list')" role="list" [attr.aria-label]="ariaLabel() ?? texts().label">
        @for (group of groups(); track group.key) {
          <section [class]="cx('group')" [pBind]="ptm('group')" role="listitem">
            @if (group.chapter; as chapter) {
              <h4 [class]="cx('chapter')" [pBind]="ptm('chapter')">
                <button type="button" [class]="cx('chapterButton', { current: group.current })" [pBind]="ptm('chapterButton')" (click)="onSeek.emit(chapter.start)">
                  <span [class]="cx('time')" [pBind]="ptm('time')">{{ format()(chapter.start) }}</span>
                  <span [class]="cx('text')" [pBind]="ptm('text')">{{ chapter.title }}</span>
                </button>
              </h4>
            }
            @for (cue of group.cues; track cue.index) {
              <button
                type="button"
                [class]="cx('cue', { current: cue.index === active() })"
                [pBind]="ptm('cue')"
                [attr.aria-current]="cue.index === active() ? 'true' : null"
                [attr.data-cue]="cue.index"
                (click)="onSeek.emit(cue.start)"
              >
                <span [class]="cx('time')" [pBind]="ptm('time')">{{ format()(cue.start) }}</span>
                <span [class]="cx('text')" [pBind]="ptm('text')">{{ cue.text }}</span>
              </button>
            }
          </section>
        }
      </div>
    } @else {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts().empty }}</p>
    }
  `,
  providers: [TranscriptStyle, { provide: TRANSCRIPT_INSTANCE, useExisting: OxTranscript }, { provide: PARENT_INSTANCE, useExisting: OxTranscript }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxTranscript extends BaseComponent<TranscriptPassThrough> {
  componentName = 'OxTranscript';
  $pcOxTranscript: OxTranscript | undefined = inject(TRANSCRIPT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TranscriptStyle);

  /** The lines, in time order. */
  readonly cues = input<readonly TranscriptCue[]>([]);
  /** Headings the lines are grouped under; lines before the first come first, without one. */
  readonly chapters = input<readonly TranscriptChapter[]>([]);
  /** The current time, in seconds. */
  readonly time = input(0);
  /** Keep the spoken line in view. */
  readonly follow = input(true, { transform: booleanAttribute });
  /** The accessible name of the list; by default the `oxTranscriptLabel` text. */
  readonly ariaLabel = input<string | null>(null);
  /** The text when there are no lines; by default the `oxTranscriptEmpty` text. */
  readonly emptyText = input<string | null>(null);
  /** How a time reads; `m:ss` (`h:mm:ss` from an hour) in the `locale` by default. */
  readonly formatter = input<((seconds: number) => string) | null>(null);
  /** The language of the default formatter's digits; the browser's by default. */
  readonly locale = input<string | undefined>(undefined);
  /** A chapter or a line was clicked: its start, in seconds. */
  readonly onSeek = output<number>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly format = computed(() => this.formatter() ?? ((seconds: number) => formatTranscriptTime(seconds, this.locale())));
  protected readonly active = computed(() => transcriptCueAt(this.cues(), this.time()));
  private readonly chapterIndex = computed(() => indexAt(this.chapters(), this.time()));

  /** The cues under their chapters (cues before the first chapter come first, without a heading). */
  protected readonly groups = computed(() => {
    const chapters = [...this.chapters()].sort((a, b) => a.start - b.start);
    const cues = this.cues().map((cue, index) => ({ ...cue, index }));
    const current = this.chapterIndex();
    const groups: { key: string; chapter: TranscriptChapter | null; current: boolean; cues: typeof cues }[] = [];
    const before = cues.filter((cue) => !chapters.length || cue.start < chapters[0].start);
    if (before.length) groups.push({ key: 'start', chapter: null, current: false, cues: before });
    chapters.forEach((chapter, i) => {
      const end = chapters[i + 1]?.start ?? Number.POSITIVE_INFINITY;
      groups.push({ key: `c${i}`, chapter, current: i === current, cues: cues.filter((cue) => cue.start >= chapter.start && cue.start < end) });
    });
    return groups;
  });

  constructor() {
    super();
    afterRenderEffect(() => {
      const index = this.active();
      if (!this.follow() || index < 0) return;
      const host = this.element.nativeElement;
      const line = host.querySelector<HTMLElement>(`[data-cue="${index}"]`);
      if (!line || host.scrollHeight <= host.clientHeight) return;
      const top = line.getBoundingClientRect().top - host.getBoundingClientRect().top + host.scrollTop;
      if (top < host.scrollTop || top + line.offsetHeight > host.scrollTop + host.clientHeight) {
        const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
        host.scrollTo({ top: Math.max(0, top - host.clientHeight / 3), behavior: reduced ? 'instant' : 'smooth' });
      }
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = translation[TRANSCRIPT_TRANSLATION_KEYS.empty];
    return {
      label: aria[TRANSCRIPT_TRANSLATION_KEYS.label] ?? DEFAULT_TEXTS.label,
      empty: typeof top === 'string' ? top : DEFAULT_TEXTS.empty,
    };
  }
}
