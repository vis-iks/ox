import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  InjectionToken,
  ViewEncapsulation,
  booleanAttribute, computed,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { MatchPairsStyle } from './match-pairs-style';

/** A pair: a left item and the right item it belongs with. */
export interface OxMatchPair {
  readonly id: string;
  readonly left: string;
  readonly right: string;
}

/** A right match: the left item `leftId` with the right item of pair `rightId` (often the same id). */
export interface OxMatchPairsMatch {
  readonly leftId: string;
  readonly rightId: string;
  readonly pair: OxMatchPair;
}

/** A wrong pick: what was tried. */
export interface OxMatchPairsMiss {
  readonly leftId: string;
  readonly rightId: string;
}

/** Attributes for each element, through `pt` (`{ item: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface MatchPairsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  board?: Record<string, unknown>;
  column?: Record<string, unknown>;
  item?: Record<string, unknown>;
  key?: Record<string, unknown>;
  text?: Record<string, unknown>;
  matched?: Record<string, unknown>;
  status?: Record<string, unknown>;
}

/**
 * The texts it speaks, all keys of `translation.aria` (set with `Optimus.setTranslation`):
 * `{item}`, `{left}`, `{right}` and `{mistakes}` are filled in.
 */
export const MATCH_PAIRS_TRANSLATION_KEYS = {
  label: 'oxMatchPairsLabel',
  left: 'oxMatchPairsLeft',
  right: 'oxMatchPairsRight',
  matched: 'oxMatchPairsMatched',
  picked: 'oxMatchPairsPicked',
  match: 'oxMatchPairsMatch',
  complete: 'oxMatchPairsComplete',
  miss: 'oxMatchPairsMiss',
} as const;

const DEFAULT_TEXTS = {
  label: 'Match the pairs',
  left: 'Left column',
  right: 'Right column',
  matched: 'matched',
  picked: '{item} picked. Now pick its pair.',
  match: '{left} and {right} match.',
  complete: '{left} and {right} match. Every pair is matched.',
  miss: '{left} and {right} do not match. Wrong tries: {mistakes}',
};

type Texts = typeof DEFAULT_TEXTS;
type Side = 'left' | 'right';
type ItemState = 'idle' | 'selected' | 'success' | 'danger';

/** How long a wrong pick shows `danger` before both items let go, in ms. */
const MISS_MS = 650;

const MATCH_PAIRS_INSTANCE = new InjectionToken<OxMatchPairs>('MATCH_PAIRS_INSTANCE');

const same = (a: string, b: string): boolean => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();
const fill = (text: string, values: Readonly<Record<string, string | number>>): string =>
  text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));

/**
 * Match the pairs: two columns, such as words and their translations, where you pick one item on
 * each side (in either order). A right pick turns both `success` and puts them out of play; a wrong
 * one flashes `danger` and lets go. Arrow keys move within a column (up, down) and across (left,
 * right); with `numbered`, the keys 1 to 9 and 0 pick an item (the left column first). Every pick is
 * announced. Two right items with the same text (ignoring case) are interchangeable. It scores
 * nothing: `onMatch`, `onMiss` and `onComplete` tell the page, which may keep `matches` (what is
 * matched so far) to resume. The right column keeps the order of `pairs`, or `rightOrder`.
 *
 * ```html
 * <ox-match-pairs [pairs]="pairs" [rightOrder]="shuffled" leftLabel="Dutch" rightLabel="English" (onComplete)="done($event)" />
 * ```
 */
@Component({
  selector: 'ox-match-pairs',
  imports: [Bind],
  template: `
    <div [class]="cx('board')" [pBind]="ptm('board')" role="group" [attr.aria-label]="ariaLabel() ?? texts().label">
      @for (column of columns(); track column.side) {
        <ul [class]="cx('column')" [pBind]="ptm('column')" [attr.aria-label]="column.label" [attr.lang]="column.lang">
          @for (item of column.items; track item.id; let i = $index) {
            <li>
              <button
                type="button"
                [class]="cx('item')"
                [pBind]="ptm('item')"
                [class.ox-match-pairs-item-selected]="item.state === 'selected'"
                [class.ox-match-pairs-item-success]="item.state === 'success'"
                [class.ox-match-pairs-item-danger]="item.state === 'danger'"
                [attr.data-side]="column.side"
                [attr.data-row]="i"
                [disabled]="disabled() || item.state === 'success'"
                [attr.aria-pressed]="item.state === 'selected'"
                (click)="pick(column.side, item.id)"
              >
                @if (numbered()) {
                  <span [class]="cx('key')" [pBind]="ptm('key')" aria-hidden="true">{{ item.key }}</span>
                }
                <span [class]="cx('text')" [pBind]="ptm('text')">{{ item.text }}</span>
                @if (item.state === 'success') {
                  <span [class]="cx('matched')" [pBind]="ptm('matched')">{{ texts().matched }}</span>
                }
              </button>
            </li>
          }
        </ul>
      }
    </div>
    <div [class]="cx('status')" [pBind]="ptm('status')" role="status" aria-live="polite">{{ announcement() }}</div>
  `,
  providers: [MatchPairsStyle, { provide: MATCH_PAIRS_INSTANCE, useExisting: OxMatchPairs }, { provide: PARENT_INSTANCE, useExisting: OxMatchPairs }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxMatchPairs extends BaseComponent<MatchPairsPassThrough> {
  componentName = 'OxMatchPairs';
  $pcOxMatchPairs: OxMatchPairs | undefined = inject(MATCH_PAIRS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MatchPairsStyle);

  /** The pairs to match; each has an id, the left text and the right text. */
  readonly pairs = input<readonly OxMatchPair[]>([]);
  /** What is matched so far; set it to resume, it grows with every right pick. */
  readonly matches = model<readonly OxMatchPairsMatch[]>([]);
  /** Wrong tries so far; set it to resume, it grows with every wrong pick. */
  readonly mistakes = model(0);
  /** The right column's order by pair id; without it the order of `pairs`. */
  readonly rightOrder = input<readonly string[] | null>(null);
  /** Stops every pick, as when time has run out. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Show 1 to 9, 0 on the items and pick with those keys. */
  readonly numbered = input(false, { transform: booleanAttribute });
  /** The language of the left column's texts (a `lang` attribute, `nl`), so a screen reader pronounces them. */
  readonly leftLang = input<string | null>(null);
  /** The language of the right column's texts (a `lang` attribute, `en`). */
  readonly rightLang = input<string | null>(null);
  /** The left column's name ("Dutch"); falls back to Optimus's translation, then to English. */
  readonly leftLabel = input<string | null>(null);
  /** The right column's name ("English"); falls back to Optimus's translation, then to English. */
  readonly rightLabel = input<string | null>(null);
  /** The accessible name of the board; falls back to the translation (*Match the pairs*). */
  readonly ariaLabel = input<string | null>(null);

  /** A right pick: the pair and the ids picked. */
  readonly onMatch = output<OxMatchPairsMatch>();
  /** A wrong pick: what was tried. */
  readonly onMiss = output<OxMatchPairsMiss>();
  /** Every pair matched, with the wrong tries on the way. */
  readonly onComplete = output<{ readonly mistakes: number }>();

  private readonly selected = signal<{ readonly side: Side; readonly id: string } | null>(null);
  private readonly wrong = signal<OxMatchPairsMiss | null>(null);
  private timer: ReturnType<typeof setTimeout> | null = null;
  protected readonly announcement = signal('');

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.configTexts())), {
    initialValue: this.configTexts(),
  });
  protected readonly texts = computed(() => this.translated());

  private readonly matchedLeft = computed(() => new Set(this.matches().map((m) => m.leftId)));
  private readonly matchedRight = computed(() => new Set(this.matches().map((m) => m.rightId)));
  /** Every pair matched. */
  readonly complete = computed(() => this.pairs().length > 0 && this.matchedLeft().size === this.pairs().length);

  private readonly rightItems = computed(() => {
    const pairs = this.pairs();
    const order = this.rightOrder();
    if (!order) return pairs;
    const byId = new Map(pairs.map((pair) => [pair.id, pair]));
    return [...order.flatMap((id) => byId.get(id) ?? []), ...pairs.filter((pair) => !order.includes(pair.id))];
  });

  protected readonly columns = computed(() => {
    const matchedLeft = this.matchedLeft();
    const matchedRight = this.matchedRight();
    const selected = this.selected();
    const wrong = this.wrong();
    const count = this.pairs().length;
    const texts = this.texts();
    const stateOf = (side: Side, id: string): ItemState => {
      if ((side === 'left' ? matchedLeft : matchedRight).has(id)) return 'success';
      if (wrong && (side === 'left' ? wrong.leftId : wrong.rightId) === id) return 'danger';
      return selected?.side === side && selected.id === id ? 'selected' : 'idle';
    };
    const key = (n: number): string => String((n + 1) % 10);
    return [
      {
        side: 'left' as const,
        lang: this.leftLang(),
        label: this.leftLabel() ?? texts.left,
        items: this.pairs().map((pair, i) => ({ id: pair.id, text: pair.left, state: stateOf('left', pair.id), key: key(i) })),
      },
      {
        side: 'right' as const,
        lang: this.rightLang(),
        label: this.rightLabel() ?? texts.right,
        items: this.rightItems().map((pair, i) => ({ id: pair.id, text: pair.right, state: stateOf('right', pair.id), key: key(count + i) })),
      },
    ];
  });

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => this.clearTimer());
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected pick(side: Side, id: string): void {
    if (this.disabled()) return;
    if ((side === 'left' ? this.matchedLeft() : this.matchedRight()).has(id)) return;
    this.clearWrong();
    const current = this.selected();
    const texts = this.texts();
    if (!current || current.side === side) {
      this.selected.set(current?.side === side && current.id === id ? null : { side, id });
      this.announcement.set(fill(texts.picked, { item: this.textOf(side, id) }));
      return;
    }
    const leftId = side === 'left' ? id : current.id;
    const rightId = side === 'right' ? id : current.id;
    this.selected.set(null);
    const pair = this.pairs().find((one) => one.id === leftId);
    const words = { left: this.textOf('left', leftId), right: this.textOf('right', rightId) };
    if (pair && this.isRight(leftId, rightId)) {
      const match: OxMatchPairsMatch = { leftId, rightId, pair };
      this.matches.update((list) => [...list, match]);
      this.onMatch.emit(match);
      const complete = this.complete();
      this.announcement.set(fill(complete ? texts.complete : texts.match, words));
      if (complete) this.onComplete.emit({ mistakes: this.mistakes() });
      else this.focusNext(side);
    } else {
      this.mistakes.update((n) => n + 1);
      this.wrong.set({ leftId, rightId });
      this.timer = setTimeout(() => this.clearWrong(), MISS_MS);
      this.onMiss.emit({ leftId, rightId });
      this.announcement.set(fill(texts.miss, { ...words, mistakes: this.mistakes() }));
    }
  }

  /** Whether the right item of pair `rightId` says what pair `leftId` needs. */
  private isRight(leftId: string, rightId: string): boolean {
    const pairs = this.pairs();
    const left = pairs.find((pair) => pair.id === leftId);
    const right = pairs.find((pair) => pair.id === rightId);
    return !!left && !!right && (left.id === right.id || same(left.right, right.right));
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || this.disabled()) return;
    const host = this.el.nativeElement as HTMLElement;
    const item = (event.target as HTMLElement).closest<HTMLElement>('.ox-match-pairs-item');
    if (this.numbered() && /^[0-9]$/.test(event.key)) {
      const n = (Number(event.key) + 9) % 10;
      const count = this.pairs().length;
      const [column, row] = n < count ? ['left', n] : ['right', n - count];
      const button = host.querySelector<HTMLButtonElement>(`.ox-match-pairs-item[data-side="${column}"][data-row="${row}"]`);
      if (button && !button.disabled) {
        event.preventDefault();
        button.focus();
        button.click();
      }
      return;
    }
    if (!item) return;
    const side = item.dataset['side'] as Side;
    const row = Number(item.dataset['row']);
    const moves: Record<string, [Side, number]> = {
      ArrowUp: [side, row - 1],
      ArrowDown: [side, row + 1],
      ArrowLeft: ['left', row],
      ArrowRight: ['right', row],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    const buttons = [...host.querySelectorAll<HTMLButtonElement>(`.ox-match-pairs-item[data-side="${move[0]}"]`)];
    const at = Math.max(0, Math.min(move[1], buttons.length - 1));
    // Skip matched (disabled) items in the direction of travel.
    const step = event.key === 'ArrowUp' ? -1 : 1;
    for (let i = at; i >= 0 && i < buttons.length; i += step) {
      if (!buttons[i].disabled) {
        buttons[i].focus();
        return;
      }
    }
  }

  private textOf(side: Side, id: string): string {
    const pair = this.pairs().find((one) => one.id === id);
    return pair ? (side === 'left' ? pair.left : pair.right) : '';
  }

  /** After a match the focused item is out of play: focus the next open one on that side. */
  private focusNext(side: Side): void {
    const host = this.el.nativeElement as HTMLElement;
    queueMicrotask(() =>
      setTimeout(() => {
        const active = host.ownerDocument.activeElement as HTMLButtonElement | null;
        if (active && host.contains(active) && !active.disabled) return;
        const open =
          host.querySelector<HTMLButtonElement>(`.ox-match-pairs-item[data-side="${side}"]:not(:disabled)`) ??
          host.querySelector<HTMLButtonElement>('.ox-match-pairs-item:not(:disabled)');
        open?.focus();
      }),
    );
  }

  private clearWrong(): void {
    this.clearTimer();
    this.wrong.set(null);
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** The spoken texts from `translation.aria`, English where a key is missing. */
  private configTexts(): Texts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const own = (name: keyof Texts): string => aria[MATCH_PAIRS_TRANSLATION_KEYS[name]] ?? DEFAULT_TEXTS[name];
    return {
      label: own('label'),
      left: own('left'),
      right: own('right'),
      matched: own('matched'),
      picked: own('picked'),
      match: own('match'),
      complete: own('complete'),
      miss: own('miss'),
    };
  }
}
