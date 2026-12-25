import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewContainerRef, effect, inject, input, numberAttribute, output, signal, untracked } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { HoverCardStyle } from './hover-card-style';

const HOVER_CARD_INSTANCE = new InjectionToken<OxHoverCard>('HOVER_CARD_INSTANCE');
let nextId = 0;

/**
 * A card that opens over a name, a link or an issue number when the pointer rests on it or the
 * keyboard reaches it, with what someone would otherwise open a page for. The pointer can move into
 * the card, Escape closes it, and it never takes the focus. A finger has no hover: a tap does what
 * the element does. So put nothing in the card that is not also behind the element.
 *
 * ```html
 * <a href="/ada" [oxHoverCard]="card">Ada Vermeer</a>
 * <ng-template #card>Designer, Utrecht</ng-template>
 * ```
 */
@Directive({
  selector: '[oxHoverCard]',
  exportAs: 'oxHoverCard',
  providers: [HoverCardStyle, { provide: HOVER_CARD_INSTANCE, useExisting: OxHoverCard }, { provide: PARENT_INSTANCE, useExisting: OxHoverCard }],
  host: {
    '[class]': "cx('root')",
    '[attr.aria-describedby]': 'shown() ? cardId : null',
    '(pointerenter)': 'enter($event)',
    '(pointerleave)': 'later(false)',
    '(focus)': 'focused()',
    '(blur)': 'later(false)',
    '(click)': 'hide()',
    '(keydown.escape)': 'escape($event)',
  },
})
export class OxHoverCard extends BaseComponent {
  componentName = 'OxHoverCard';
  _componentStyle = inject(HoverCardStyle);

  /** What is in the card; `null` opens nothing, and closes an open card. */
  readonly oxHoverCard = input.required<TemplateRef<unknown> | null>();
  /** How long the pointer rests before the card opens, in milliseconds. */
  readonly oxHoverCardDelay = input(400, { transform: numberAttribute });
  /** How long it stays after the pointer left, so it can cross the gap to the card. */
  readonly oxHoverCardCloseDelay = input(200, { transform: numberAttribute });
  /** The card opened: the moment to load what is in it. */
  readonly onShow = output<void>();
  /** The card closed. */
  readonly onHide = output<void>();

  /** Whether the card is open. */
  readonly shown = signal(false);
  protected readonly cardId = `ox-hover-card-${nextId++}`;

  private readonly overlay = inject(Overlay);
  private readonly container = inject(ViewContainerRef);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly ref = signal<OverlayRef | null>(null);
  private readonly closing = signal(false);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    super();
    effect(() => {
      if (!this.oxHoverCard()) untracked(() => this.hide());
    });
    inject(DestroyRef).onDestroy(() => {
      this.closing.set(true);
      this.hide();
    });
  }

  /** Opens the card now, at its own element or at another one (a link in a text of somebody else). */
  show(at: Element = this.element.nativeElement): void {
    clearTimeout(this.timer());
    const template = this.oxHoverCard();
    if (!template || this.shown()) return;
    const ref = this.create(at);
    this.ref.set(ref);
    ref.attach(new TemplatePortal(template, this.container));
    this.shown.set(true);
    this.onShow.emit();
  }

  /** Closes the card now. */
  hide(): void {
    clearTimeout(this.timer());
    this.ref()?.detach();
  }

  protected enter(event: PointerEvent): void {
    if (event.pointerType !== 'touch') this.later(true);
  }

  protected focused(): void {
    if (this.element.nativeElement.matches(':focus-visible')) this.later(true);
  }

  protected escape(event: Event): void {
    if (!this.shown()) return;
    event.preventDefault();
    event.stopPropagation();
    this.hide();
  }

  protected later(open: boolean): void {
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => (open ? this.show() : this.hide()), open ? this.oxHoverCardDelay() : this.oxHoverCardCloseDelay()));
  }

  private create(at: Element): OverlayRef {
    const place = (originY: 'top' | 'bottom', x: 'start' | 'end') => ({ originX: x, originY, overlayX: x, overlayY: originY === 'top' ? ('bottom' as const) : ('top' as const), offsetY: originY === 'top' ? -6 : 6 });
    const ref = this.overlay.create({
      panelClass: ['ox-hover-card', 'p-component'],
      positionStrategy: this.overlay.position().flexibleConnectedTo(at).withViewportMargin(8).withPush().withPositions([place('bottom', 'start'), place('top', 'start'), place('bottom', 'end'), place('top', 'end')]),
      scrollStrategy: this.overlay.scrollStrategies.close(),
    });
    const card = ref.overlayElement;
    card.id = this.cardId;
    card.addEventListener('pointerenter', () => clearTimeout(this.timer()));
    card.addEventListener('pointerleave', () => this.later(false));
    ref.keydownEvents().subscribe((event) => event.key === 'Escape' && this.escape(event));
    ref.detachments().subscribe(() => {
      if (this.ref() !== ref) return;
      this.ref.set(null);
      ref.dispose();
      this.shown.set(false);
      if (!this.closing()) this.onHide.emit();
    });
    return ref;
  }
}
