import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { moveTile, placeTile, removeTile } from './word-bank-moves';
import { WordBankStyle } from './word-bank-style';

/** One tile: `id` is what the answer holds, `text` what shows and is read out. Two tiles may share a text. */
export interface WordBankTile {
  readonly id: string;
  readonly text: string;
}

/** How the answer line is marked: `success` or `danger` (a checked answer); nothing while it is being built. */
export type WordBankStatus = 'success' | 'danger';

/** A change of the answer: the event that made it, the new answer (tile ids, in order) and the tile that moved. */
export interface WordBankChangeEvent {
  readonly originalEvent: Event | undefined;
  readonly value: readonly string[];
  readonly tile: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface WordBankPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  line?: Record<string, unknown>;
  bank?: Record<string, unknown>;
  slot?: Record<string, unknown>;
  tile?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks. The placeholder is visible, so it is a top-level key of Optimus's
 * translation (set with `Optimus.setTranslation`); the rest is spoken only, so those are keys of
 * `translation.aria`. `{word}`, `{answer}` (the tiles' texts, space-separated), `{position}` and
 * `{count}` are filled in.
 */
export const WORD_BANK_TRANSLATION_KEYS = {
  empty: 'oxWordBankEmpty',
  answer: 'oxWordBankAnswer',
  bank: 'oxWordBankBank',
  inAnswer: 'oxWordBankInAnswer',
  used: 'oxWordBankUsed',
  added: 'oxWordBankAdded',
  removed: 'oxWordBankRemoved',
  moved: 'oxWordBankMoved',
} as const;

export type WordBankTexts = { [K in keyof typeof WORD_BANK_TRANSLATION_KEYS]: string };

const DEFAULT_TEXTS: WordBankTexts = {
  empty: 'Tap the tiles in order',
  answer: 'Answer',
  bank: 'Tiles to choose from',
  inAnswer: '{word}, tile {position} of {count} in the answer. Press to take it out; Alt and the arrow keys move it.',
  used: '{word}, in the answer',
  added: '{word} added: {answer}',
  removed: '{word} taken out: {answer}',
  moved: '{word} moved to place {position} of {count}',
};

const WORD_BANK_INSTANCE = new InjectionToken<OxWordBank>('WORD_BANK_INSTANCE');

export const WORD_BANK_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxWordBank),
  multi: true,
};

const NO_TILES: readonly string[] = [];

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Tiles under an answer line, the way language apps build a sentence. Tap a tile (or press Enter
 * or Space on it) to put it at the end of the answer; tap it in the answer to send it back. Drag
 * tiles into the line at any place, along it to reorder, or back down to the bank. A tile in the
 * answer leaves an empty slot in the bank, so the others never move. With focus on a tile in the
 * answer, Alt+Left and Alt+Right move it and Backspace or Delete takes it out; every change is
 * announced. The value is the tile ids in order (`ngModel`, `formControl`); checking it is the
 * app's, `status` only marks the line.
 *
 * ```html
 * <ox-word-bank [tiles]="tiles" [(ngModel)]="answer" [status]="checked ? 'success' : undefined" />
 * ```
 */
@Component({
  selector: 'ox-word-bank',
  imports: [CdkDrag, CdkDropList, Bind],
  template: `
    <div
      [class]="cx('line', { status: status() })"
      [pBind]="ptm('line')"
      cdkDropList
      #line="cdkDropList"
      cdkDropListOrientation="mixed"
      [cdkDropListData]="'answer'"
      [cdkDropListConnectedTo]="[bank]"
      [cdkDropListDisabled]="$disabled()"
      (cdkDropListDropped)="dropped($event)"
      role="list"
      [attr.aria-label]="resolved().answer"
      [attr.lang]="lang()"
    >
      @for (tile of placed(); track tile.id; let i = $index) {
        <div [class]="cx('slot')" [pBind]="ptm('slot')" role="listitem" cdkDrag [cdkDragData]="tile.id" [cdkDragDisabled]="$disabled()">
          <button
            type="button"
            [class]="cx('tile')"
            [pBind]="ptm('tile')"
            [attr.data-tile]="tile.id"
            [disabled]="$disabled()"
            [attr.aria-label]="say(resolved().inAnswer, tile.text, i + 1, placed().length)"
            (click)="remove($event, tile.id)"
            (keydown)="onAnswerKey($event, tile.id, i)"
          >
            {{ tile.text }}
          </button>
        </div>
      }
      @if (!placed().length) {
        <span [class]="cx('empty')" [pBind]="ptm('empty')" aria-hidden="true">{{ resolved().empty }}</span>
      }
    </div>

    <div
      [class]="cx('bank')"
      [pBind]="ptm('bank')"
      cdkDropList
      #bank="cdkDropList"
      cdkDropListOrientation="mixed"
      [cdkDropListSortingDisabled]="true"
      [cdkDropListData]="'bank'"
      [cdkDropListConnectedTo]="[line]"
      [cdkDropListDisabled]="$disabled()"
      (cdkDropListDropped)="dropped($event)"
      role="list"
      [attr.aria-label]="resolved().bank"
      [attr.lang]="lang()"
    >
      @for (tile of tiles(); track tile.id) {
        @if (used().has(tile.id)) {
          <div [class]="cx('slot')" [pBind]="ptm('slot')" role="listitem">
            <span [class]="cx('tileGone')" aria-hidden="true">{{ tile.text }}</span>
            <span class="p-hidden-accessible">{{ say(resolved().used, tile.text) }}</span>
          </div>
        } @else {
          <div [class]="cx('slot')" [pBind]="ptm('slot')" role="listitem" cdkDrag [cdkDragData]="tile.id" [cdkDragDisabled]="$disabled()">
            <button type="button" [class]="cx('tile')" [pBind]="ptm('tile')" [attr.data-tile]="tile.id" [disabled]="$disabled()" (click)="place($event, tile.id)">{{ tile.text }}</button>
          </div>
        }
      }
    </div>
    <div class="p-hidden-accessible" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
  providers: [WORD_BANK_VALUE_ACCESSOR, WordBankStyle, { provide: WORD_BANK_INSTANCE, useExisting: OxWordBank }, { provide: PARENT_INSTANCE, useExisting: OxWordBank }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxWordBank extends BaseEditableHolder<WordBankPassThrough> {
  componentName = 'OxWordBank';
  $pcOxWordBank: OxWordBank | undefined = inject(WORD_BANK_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(WordBankStyle);

  /** The tiles to choose from; they keep their places in the bank. */
  readonly tiles = input<readonly WordBankTile[]>([]);
  /** Marks the answer line: `success` or `danger` once checked. */
  readonly status = input<WordBankStatus | undefined>(undefined);
  /** The language of the tiles (`nl`, `en-GB`), so a screen reader says them right. */
  readonly lang = input<string | null>(null);
  /** Any of the texts, already translated (with the `{word}` style placeholders); each falls back to Optimus's translation, then to English. */
  readonly texts = input<Partial<WordBankTexts>>({});
  /** The answer changed, by tap, key or drag. */
  readonly onChange = output<WordBankChangeEvent>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly announcement = signal('');

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.configTexts())), {
    initialValue: this.configTexts(),
  });
  protected readonly resolved = computed<WordBankTexts>(() => ({ ...this.translated(), ...this.texts() }));

  /** The answer: the tile ids in order. */
  protected readonly answer = computed(() => (this.modelValue() as readonly string[] | null | undefined) ?? NO_TILES);
  private readonly byId = computed(() => new Map(this.tiles().map((tile) => [tile.id, tile])));
  protected readonly placed = computed(() => this.answer().flatMap((id) => this.byId().get(id) ?? []));
  protected readonly used = computed(() => new Set(this.answer()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(value);
  }

  protected say(template: string, word: string, position?: number, count?: number): string {
    return fill(template, { word, position: position ?? 0, count: count ?? 0 });
  }

  protected place(event: Event | undefined, id: string, index?: number): void {
    if (this.$disabled()) return;
    const next = placeTile(this.answer(), id, index);
    this.commit(event, id, next, this.resolved().added);
    // Keep tapping: focus goes to the next tile left in the bank.
    this.focusAfter(() => this.host.querySelector<HTMLElement>('.ox-word-bank-bank button.ox-word-bank-tile') ?? this.host.querySelector<HTMLElement>('.ox-word-bank-line button.ox-word-bank-tile:last-of-type'));
  }

  protected remove(event: Event | undefined, id: string): void {
    if (this.$disabled()) return;
    const at = this.answer().indexOf(id);
    this.commit(event, id, removeTile(this.answer(), id), this.resolved().removed);
    this.focusAfter(() => {
      const line = this.host.querySelectorAll<HTMLElement>('.ox-word-bank-line button.ox-word-bank-tile');
      return line[Math.min(at, line.length - 1)] ?? this.host.querySelector<HTMLElement>(`.ox-word-bank-bank [data-tile="${CSS.escape(id)}"]`);
    });
  }

  protected onAnswerKey(event: KeyboardEvent, id: string, index: number): void {
    if (this.$disabled() || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      this.remove(event, id);
    } else if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      const next = moveTile(this.answer(), index, index + (event.key === 'ArrowLeft' ? -1 : 1));
      if (next === this.answer()) return;
      this.commit(event, id, next, this.resolved().moved);
      this.focusAfter(() => this.host.querySelector<HTMLElement>(`.ox-word-bank-line [data-tile="${CSS.escape(id)}"]`));
    }
  }

  protected dropped(event: CdkDragDrop<string>): void {
    const id = event.item.data as string;
    const from = event.previousContainer.data;
    const to = event.container.data;
    if (to === 'answer') {
      if (from === 'answer') {
        const next = moveTile(this.answer(), event.previousIndex, event.currentIndex);
        if (next !== this.answer()) this.commit(event.event, id, next, this.resolved().moved);
      } else this.place(event.event, id, event.currentIndex);
    } else if (from === 'answer') this.remove(event.event, id);
  }

  private commit(originalEvent: Event | undefined, id: string, value: readonly string[], announce: string): void {
    this.writeModelValue(value);
    this.onModelChange(value);
    this.onModelTouched();
    const text = (tileId: string) => this.byId().get(tileId)?.text ?? '';
    this.announcement.set(fill(announce, { word: text(id), answer: value.map(text).join(' '), position: value.indexOf(id) + 1, count: value.length }));
    this.onChange.emit({ originalEvent, value, tile: id });
  }

  private focusAfter(target: () => HTMLElement | null | undefined): void {
    if (!this.host.contains(document.activeElement)) return;
    afterNextRender(() => target()?.focus(), { injector: this.injector });
  }

  /** The texts from Optimus's translation (the placeholder top-level, the rest under `aria`), English where a key is missing. */
  private configTexts(): WordBankTexts {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const own = typeof translation[WORD_BANK_TRANSLATION_KEYS.empty] === 'string' ? (translation[WORD_BANK_TRANSLATION_KEYS.empty] as string) : undefined;
    const texts = { ...DEFAULT_TEXTS, empty: own ?? DEFAULT_TEXTS.empty };
    for (const key of Object.keys(WORD_BANK_TRANSLATION_KEYS) as (keyof WordBankTexts)[]) {
      if (key !== 'empty') texts[key] = aria[WORD_BANK_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key];
    }
    return texts;
  }
}
