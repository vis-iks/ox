import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ArrowDownIcon } from '@openng/optimus-ui/icons/arrowdown';
import { ArrowUpIcon } from '@openng/optimus-ui/icons/arrowup';
import { map } from 'rxjs';
import { VoteStyle } from './vote-style';

/** A vote: `1` up, `-1` down, `0` none. */
export type VoteValue = -1 | 0 | 1;

/** The vote after pressing `pressed` with `current` standing: pressing your own vote again takes it back. */
export function nextVote(current: VoteValue, pressed: 1 | -1): VoteValue {
  return current === pressed ? 0 : pressed;
}

/** A press: the click and the vote it asks for (`0` when the viewer took theirs back). */
export interface VoteEvent {
  readonly originalEvent: Event;
  readonly vote: VoteValue;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface VotePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  button?: Record<string, unknown>;
  score?: Record<string, unknown>;
}

/**
 * The texts it speaks, as keys of Optimus's `translation.aria` (set them with
 * `Optimus.setTranslation`); `{score}` is the exact score in `locale`.
 */
export const VOTE_TRANSLATION_KEYS = { up: 'oxVoteUp', down: 'oxVoteDown', score: 'oxVoteScore' } as const;

const DEFAULT_TEXTS = { up: 'Upvote', down: 'Downvote', score: 'Score {score}' };

const VOTE_INSTANCE = new InjectionToken<OxVote>('VOTE_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Up and down arrows around a score, as forums draw it. Dumb and optimistic by design: it shows
 * `score` and `vote` as given and emits the next vote (`onVote`); the caller stores it and passes
 * the new score straight back, so the number moves on the click. Each arrow is a toggle
 * (`aria-pressed`); pressing the active one again takes the vote back. The score is compact
 * (`1.2k`) in `locale`, with the exact number in the group's accessible name.
 *
 * ```html
 * <ox-vote [score]="post.score" [vote]="post.vote" (onVote)="save($event.vote)" />
 * ```
 */
@Component({
  selector: 'ox-vote',
  imports: [Bind, ButtonModule, ArrowUpIcon, ArrowDownIcon],
  template: `
    <p-button
      type="button"
      [styleClass]="cx('button', { direction: 'up', active: vote() === 1 })"
      [disabled]="disabled()"
      [ariaLabel]="texts().up"
      [pt]="buttonPt(1)"
      (onClick)="press(1, $event)"
    >
      <svg data-p-icon="arrow-up" aria-hidden="true"></svg>
    </p-button>
    <span [class]="cx('score', { vote: vote() })" [pBind]="ptm('score')" aria-live="polite">{{ compact() }}</span>
    <p-button
      type="button"
      [styleClass]="cx('button', { direction: 'down', active: vote() === -1 })"
      [disabled]="disabled()"
      [ariaLabel]="texts().down"
      [pt]="buttonPt(-1)"
      (onClick)="press(-1, $event)"
    >
      <svg data-p-icon="arrow-down" aria-hidden="true"></svg>
    </p-button>
  `,
  providers: [VoteStyle, { provide: VOTE_INSTANCE, useExisting: OxVote }, { provide: PARENT_INSTANCE, useExisting: OxVote }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'group',
    '[attr.aria-label]': 'groupLabel()',
  },
  hostDirectives: [Bind],
})
export class OxVote extends BaseComponent<VotePassThrough> {
  componentName = 'OxVote';
  $pcOxVote: OxVote | undefined = inject(VOTE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(VoteStyle);

  /** The score with the viewer's vote already in it. */
  readonly score = input(0);
  /** The viewer's vote. */
  readonly vote = input<VoteValue>(0);
  /** `vertical` puts the score between the arrows, one above the other; `horizontal` puts them side by side. */
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  /** Turns both arrows off; no vote is emitted. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** How the score reads (compact and exact); by default `Intl.NumberFormat` in `locale`. */
  readonly formatter = input<((score: number, compact: boolean) => string) | null>(null);
  /** The language of the default formatter (`nl`); the browser's when absent. */
  readonly locale = input<string | undefined>(undefined);
  /** An arrow was pressed: the vote it asks for, `0` when the viewer took theirs back. */
  readonly onVote = output<VoteEvent>();

  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), { initialValue: this.ariaTexts() });
  protected readonly texts = computed(() => this.aria());

  private readonly format = computed(() => {
    const custom = this.formatter();
    if (custom) return custom;
    const locale = this.locale();
    const exact = new Intl.NumberFormat(locale);
    const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
    return (score: number, short: boolean) => (short && Math.abs(score) >= 1000 ? compact : exact).format(score);
  });
  protected readonly compact = computed(() => this.format()(this.score(), true));
  protected readonly groupLabel = computed(() => fill(this.texts().score, { score: this.format()(this.score(), false) }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The `pt` of one arrow's button: yours under `button`, plus its `aria-pressed`. */
  protected buttonPt(direction: 1 | -1): { root: Record<string, unknown> } {
    return { root: { ...this.ptm('button'), 'aria-pressed': this.vote() === direction } };
  }

  protected press(direction: 1 | -1, event: Event): void {
    // Inside a link-covered card the click must not open the post.
    event.preventDefault();
    event.stopPropagation();
    this.onVote.emit({ originalEvent: event, vote: nextVote(this.vote(), direction) });
  }

  /** The texts from Optimus's `translation.aria`, English where a key is missing. */
  private ariaTexts(): typeof DEFAULT_TEXTS {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return {
      up: aria[VOTE_TRANSLATION_KEYS.up] ?? DEFAULT_TEXTS.up,
      down: aria[VOTE_TRANSLATION_KEYS.down] ?? DEFAULT_TEXTS.down,
      score: aria[VOTE_TRANSLATION_KEYS.score] ?? DEFAULT_TEXTS.score,
    };
  }
}
