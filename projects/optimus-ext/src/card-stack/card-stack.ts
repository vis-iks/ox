import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { CardStackStyle } from './card-stack-style';

export type CardDecision = 'like' | 'nope' | 'super';

export interface CardDecided<T> {
  readonly item: T;
  readonly decision: CardDecision;
}

/** What the card template gets: the item, and whether it is the top card. */
export interface CardStackContext<T> {
  $implicit: T;
  top: boolean;
}

/** Attributes for each element, through `pt` (`{ card: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface CardStackPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  stack?: Record<string, unknown>;
  card?: Record<string, unknown>;
  stamp?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  hint?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks. The stamps are visible, so they are top-level keys of Optimus's
 * translation (set with `Optimus.setTranslation`); the keyboard hint is only spoken, so it is a
 * key of `translation.aria`.
 */
export const CARD_STACK_TRANSLATION_KEYS = {
  like: 'oxCardStackLike',
  nope: 'oxCardStackNope',
  super: 'oxCardStackSuper',
  keys: 'oxCardStackKeys',
} as const;

const DEFAULT_TEXTS = {
  like: 'LIKE',
  nope: 'NOPE',
  super: 'SUPER',
  keys: 'Swipe the top card, or use the arrow keys: right to like, left to pass, up for super.',
};

/** How far (a share of the card's width) a drag must go to decide. */
const DECIDE_AT = 0.28;
/** Or how fast, in px/ms, at release. */
const FLING_SPEED = 0.6;
/** How far up (a share of the height) means "super". */
const SUPER_AT = 0.22;
const FLY_MS = 260;

const CARD_STACK_INSTANCE = new InjectionToken<OxCardStack<unknown>>('CARD_STACK_INSTANCE');

function reducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A stack of cards to decide on one at a time: drag the top card right (like), left (nope) or up
 * (super) and it flies off; a short drag springs back. Stamps say what a release would do as the
 * card tilts. Keys do the same (left, right and up arrow while the stack has focus), so does
 * `decide()` for buttons, and with reduced motion a card fades instead of flying. The card's
 * content is yours (`<ng-template let-item>`); the stack only moves it, and the page removes the
 * item on `decided`. Content marked `empty` shows when no card is left.
 *
 * ```html
 * <ox-card-stack [items]="profiles()" [trackBy]="id" ariaLabel="Profiles" (decided)="remove($event)">
 *   <ng-template let-profile><img [src]="profile.photo" /></ng-template>
 *   <p empty>No more profiles</p>
 * </ox-card-stack>
 * ```
 */
@Component({
  selector: 'ox-card-stack',
  imports: [NgTemplateOutlet, Bind],
  template: `
    <div
      [class]="cx('stack')"
      [pBind]="ptm('stack')"
      tabindex="0"
      role="group"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-describedby]="hintId"
      (keydown)="onKey($event)"
    >
      @for (item of shown(); track trackBy()(item); let i = $index) {
        <div
          [class]="cx('card')"
          [pBind]="ptm('card')"
          [class.ox-card-stack-card-top]="i === 0"
          [class.ox-card-stack-card-flying]="i === 0 && flying()"
          [class.ox-card-stack-card-fading]="i === 0 && fading()"
          [style.z-index]="10 - i"
          [style.transform]="i === 0 ? topTransform() : 'translateY(' + i * 8 + 'px) scale(' + (1 - i * 0.04) + ')'"
          [attr.aria-hidden]="i === 0 ? null : 'true'"
          (pointerdown)="i === 0 && start($event)"
        >
          <ng-container [ngTemplateOutlet]="template()" [ngTemplateOutletContext]="{ $implicit: item, top: i === 0 }" />
          @if (i === 0) {
            <span [class]="cx('stampLike')" [pBind]="ptm('stamp')" aria-hidden="true" [style.opacity]="stamp().like">{{ texts().like }}</span>
            <span [class]="cx('stampNope')" [pBind]="ptm('stamp')" aria-hidden="true" [style.opacity]="stamp().nope">{{ texts().nope }}</span>
            <span [class]="cx('stampSuper')" [pBind]="ptm('stamp')" aria-hidden="true" [style.opacity]="stamp().super">{{ texts().super }}</span>
          }
        </div>
      } @empty {
        <div [class]="cx('empty')" [pBind]="ptm('empty')"><ng-content select="[empty]" /></div>
      }
      <span [id]="hintId" [class]="cx('hint')" [pBind]="ptm('hint')">{{ texts().keys }}</span>
    </div>
  `,
  providers: [CardStackStyle, { provide: CARD_STACK_INSTANCE, useExisting: OxCardStack }, { provide: PARENT_INSTANCE, useExisting: OxCardStack }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxCardStack<T = unknown> extends BaseComponent<CardStackPassThrough> {
  componentName = 'OxCardStack';
  $pcOxCardStack: OxCardStack<unknown> | undefined = inject(CARD_STACK_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CardStackStyle);

  /** The cards still to decide, the first on top; only the top three are drawn. Remove an item when `decided` fires. */
  readonly items = input.required<readonly T[]>();
  /** A stable key per item, so a card keeps its DOM while the ones above it leave. */
  readonly trackBy = input.required<(item: T) => string>();
  /** Names the stack for a screen reader (`Profiles`). */
  readonly ariaLabel = input.required<string>();
  /** The stamp shown while the card is dragged right (`LIKE`); falls back to Optimus's translation, then English. */
  readonly likeLabel = input<string | undefined>(undefined);
  /** The stamp shown while the card is dragged left (`NOPE`); falls back to Optimus's translation, then English. */
  readonly nopeLabel = input<string | undefined>(undefined);
  /** The stamp shown while the card is dragged up (`SUPER`); falls back to Optimus's translation, then English. */
  readonly superLabel = input<string | undefined>(undefined);
  /** The hint read to a screen reader about the arrow keys; falls back to `translation.aria`, then English. */
  readonly keysHint = input<string | undefined>(undefined);
  /** A card was decided, by drag, key or `decide()`, after it has left; the page removes `item` from `items`. */
  readonly decided = output<CardDecided<T>>();

  /** The card's content, drawn once per card: `<ng-template let-item let-top="top">`. */
  protected readonly template = contentChild.required<TemplateRef<CardStackContext<T>>>(TemplateRef);

  protected readonly hintId = `ox-card-stack-hint-${Math.random().toString(36).slice(2, 8)}`;
  protected readonly shown = computed(() => this.items().slice(0, 3));
  protected readonly dx = signal(0);
  protected readonly dy = signal(0);
  protected readonly flying = signal(false);
  protected readonly fading = signal(false);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.configTexts())), {
    initialValue: this.configTexts(),
  });
  protected readonly texts = computed(() => {
    const base = this.translated();
    return {
      like: this.likeLabel() ?? base.like,
      nope: this.nopeLabel() ?? base.nope,
      super: this.superLabel() ?? base.super,
      keys: this.keysHint() ?? base.keys,
    };
  });

  protected readonly topTransform = computed(() => `translate(${this.dx()}px, ${this.dy()}px) rotate(${this.dx() / 18}deg)`);
  protected readonly stamp = computed(() => {
    const width = 320;
    const x = this.dx() / (width * DECIDE_AT);
    const up = -this.dy() / (width * SUPER_AT);
    return {
      like: Math.max(0, Math.min(1, x)),
      nope: Math.max(0, Math.min(1, -x)),
      super: Math.max(0, Math.min(1, up - Math.abs(x))),
    };
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Decide on the top card from a button or a key: it leaves the same way a drag would send it. */
  decide(decision: CardDecision): void {
    const item = this.items()[0];
    if (item === undefined || this.flying() || this.fading()) return;
    if (reducedMotion()) {
      this.fading.set(true);
      setTimeout(() => this.finish(item, decision), FLY_MS / 2);
      return;
    }
    this.flying.set(true);
    const far = 900;
    this.dx.set(decision === 'like' ? far : decision === 'nope' ? -far : 0);
    this.dy.set(decision === 'super' ? -far : 40);
    setTimeout(() => this.finish(item, decision), FLY_MS);
  }

  private finish(item: T, decision: CardDecision): void {
    this.flying.set(false);
    this.fading.set(false);
    this.dx.set(0);
    this.dy.set(0);
    this.decided.emit({ item, decision });
  }

  protected start(event: PointerEvent): void {
    if (event.button !== 0 || this.flying() || this.fading()) return;
    const card = event.currentTarget as HTMLElement;
    const rect = card.getBoundingClientRect();
    const drag = { x: event.clientX, y: event.clientY, width: rect.width, height: rect.height };
    let lastX = event.clientX;
    let lastT = performance.now();
    let speed = 0;
    let captured = false;
    const move = (next: PointerEvent): void => {
      // Captured only once it is a drag: a tap still reaches what is on the card (its pictures).
      if (!captured && Math.hypot(next.clientX - drag.x, next.clientY - drag.y) > 6) {
        card.setPointerCapture(next.pointerId);
        captured = true;
      }
      const now = performance.now();
      speed = (next.clientX - lastX) / Math.max(1, now - lastT);
      lastX = next.clientX;
      lastT = now;
      this.dx.set(next.clientX - drag.x);
      this.dy.set(next.clientY - drag.y);
    };
    const end = (): void => {
      card.removeEventListener('pointermove', move);
      card.removeEventListener('pointerup', end);
      card.removeEventListener('pointercancel', end);
      const dx = this.dx();
      const dy = this.dy();
      if (-dy > drag.height * SUPER_AT && Math.abs(dx) < drag.width * DECIDE_AT) this.decide('super');
      else if (dx > drag.width * DECIDE_AT || speed > FLING_SPEED) this.decide('like');
      else if (-dx > drag.width * DECIDE_AT || speed < -FLING_SPEED) this.decide('nope');
      else {
        // Not far enough: back to the middle.
        this.dx.set(0);
        this.dy.set(0);
      }
    };
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  }

  protected onKey(event: KeyboardEvent): void {
    const decision: CardDecision | null =
      event.key === 'ArrowRight' ? 'like' : event.key === 'ArrowLeft' ? 'nope' : event.key === 'ArrowUp' ? 'super' : null;
    if (!decision) return;
    event.preventDefault();
    event.stopPropagation();
    this.decide(decision);
  }

  /** The texts from Optimus's translation (stamps top-level, the hint under `aria`), English where a key is missing. */
  private configTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    const own = (key: string): string | undefined => (typeof translation[key] === 'string' ? (translation[key] as string) : undefined);
    return {
      like: own(CARD_STACK_TRANSLATION_KEYS.like) ?? DEFAULT_TEXTS.like,
      nope: own(CARD_STACK_TRANSLATION_KEYS.nope) ?? DEFAULT_TEXTS.nope,
      super: own(CARD_STACK_TRANSLATION_KEYS.super) ?? DEFAULT_TEXTS.super,
      keys: aria[CARD_STACK_TRANSLATION_KEYS.keys] ?? DEFAULT_TEXTS.keys,
    };
  }
}
