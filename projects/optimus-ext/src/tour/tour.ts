import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  InjectionToken,
  type TemplateRef,
  ViewContainerRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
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
import { OxKbd } from 'optimus-ext/kbd';
import { map } from 'rxjs';
import { TourStyle } from './tour-style';

/** One stop of a walkthrough: what to point at, and what to say about it. */
export interface OxTourStep {
  /** A CSS selector for the part to highlight; none (or nothing matches) shows the card centred. */
  readonly target?: string;
  readonly title: string;
  readonly text: string;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface TourPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  layer?: Record<string, unknown>;
  catch?: Record<string, unknown>;
  mask?: Record<string, unknown>;
  spot?: Record<string, unknown>;
  card?: Record<string, unknown>;
  count?: Record<string, unknown>;
  title?: Record<string, unknown>;
  text?: Record<string, unknown>;
  hints?: Record<string, unknown>;
  actions?: Record<string, unknown>;
}

/** The event of `onFinish`, `onStepChange` and `onClose`. */
export interface TourEvent {
  /** The step index the event is about. */
  index: number;
}

/**
 * The texts it shows, as top-level keys of Optimus's translation, and the one it speaks, a key of
 * `translation.aria`. `{n}`, `{total}` and `{title}` are filled in.
 */
export const TOUR_TRANSLATION_KEYS = {
  step: 'oxTourStep',
  next: 'oxTourNext',
  back: 'oxTourBack',
  skip: 'oxTourSkip',
  done: 'oxTourDone',
  hintMove: 'oxTourHintMove',
  hintClose: 'oxTourHintClose',
  announcement: 'oxTourAnnouncement',
} as const;

const DEFAULT_TEXTS: Record<keyof typeof TOUR_TRANSLATION_KEYS, string> = {
  step: '{n} of {total}',
  next: 'Next',
  back: 'Back',
  skip: 'Skip',
  done: 'Done',
  hintMove: 'move',
  hintClose: 'close',
  announcement: 'Step {n} of {total}: {title}',
};

interface Box {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

/** Room round the highlighted part, between it and the card, and between the card and the window. */
const PAD = 6;
const GAP = 12;
const MARGIN = 16;
/** The CDK's overlay layer sits under Optimus's dialogs (z-index 1000 against 1100+), so the tour is lifted above them. */
const OVERLAY_Z_INDEX = '1200';

const TOUR_INSTANCE = new InjectionToken<OxTour>('TOUR_INSTANCE');
let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A guided walkthrough: one step at a time it dims the page, cuts out the part it is about and
 * explains it in a card styled like Optimus's popover, beside the part: *Back*, *Next* (*Done* on
 * the last) and *Skip*. The layer goes on `<body>` (CDK overlay) and, by default, blocks the page
 * underneath while it runs. The card follows the part when the window resizes, and sits where there
 * is room (right, left, below, above; centred without a target).
 *
 * Keys: Escape closes, → and Enter go on, ← goes back. The card is a non-modal `dialog` named by
 * its title: focus moves to it on open and returns to the opener on close, and each step is
 * announced through a polite live region.
 *
 * ```html
 * <ox-tour [steps]="steps" [(open)]="touring" (onFinish)="remember()" />
 * ```
 */
@Component({
  selector: 'ox-tour',
  imports: [Bind, ButtonModule, OxKbd],
  template: `
    <ng-template #layer>
      <div [class]="cx('layer')" [pBind]="ptm('layer')">
        @if (blocking() && showCard()) {
          <div [class]="cx('catch')" [pBind]="ptm('catch')"></div>
        }
        @if (spot(); as box) {
          <div
            [class]="cx('spot')"
            [pBind]="ptm('spot')"
            [style.top.px]="box.top"
            [style.left.px]="box.left"
            [style.width.px]="box.width"
            [style.height.px]="box.height"
          ></div>
        } @else {
          <div [class]="cx('mask')" [pBind]="ptm('mask')"></div>
        }
        @if (showCard() && step(); as current) {
          <div
            #card
            [class]="cx('card')"
            [pBind]="ptm('card')"
            role="dialog"
            tabindex="-1"
            [attr.aria-labelledby]="titleId"
            [attr.aria-modal]="blocking() ? 'true' : null"
            [style.top.px]="cardAt().top"
            [style.left.px]="cardAt().left"
            (keydown)="onKey($event)"
          >
            <span [class]="cx('count')" [pBind]="ptm('count')">{{ countText() }}</span>
            <h2 [class]="cx('title')" [pBind]="ptm('title')" [id]="titleId">{{ current.title }}</h2>
            <p [class]="cx('text')" [pBind]="ptm('text')">{{ current.text }}</p>
            @if (keyHints()) {
              <div [class]="cx('hints')" [pBind]="ptm('hints')" aria-hidden="true">
                <span [class]="cx('hint')"><ox-kbd [keys]="['←']" /><ox-kbd [keys]="['→']" />{{ texts().hintMove }}</span>
                <span [class]="cx('hint')"><ox-kbd [keys]="['Esc']" />{{ texts().hintClose }}</span>
              </div>
            }
            <div [class]="cx('actions')" [pBind]="ptm('actions')">
              <p-button type="button" size="small" severity="secondary" [text]="true" [label]="texts().skip" (onClick)="close()" />
              <span [class]="cx('fill')"></span>
              @if (index() > 0) {
                <p-button type="button" size="small" severity="secondary" [outlined]="true" [label]="texts().back" (onClick)="go(-1)" />
              }
              <p-button type="button" size="small" [label]="last() ? texts().done : texts().next" (onClick)="go(1)" />
            </div>
            <span [class]="cx('live')" aria-live="polite">{{ announcement() }}</span>
          </div>
        }
      </div>
    </ng-template>
  `,
  providers: [TourStyle, { provide: TOUR_INSTANCE, useExisting: OxTour }, { provide: PARENT_INSTANCE, useExisting: OxTour }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxTour extends BaseComponent<TourPassThrough> {
  componentName = 'OxTour';
  $pcOxTour: OxTour | undefined = inject(TOUR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TourStyle);

  /** The stops, in order. */
  readonly steps = input<readonly OxTourStep[]>([]);
  /** Draw the card; without it only the part is highlighted (a spotlight), and a click or Escape dismisses it. */
  readonly showCard = input(true, { transform: booleanAttribute });
  /** Block the page under the card while it runs; without it the page stays usable. */
  readonly blocking = input(true, { transform: booleanAttribute });
  /** Show the keys (`←` `→`, `Esc`) in the card. */
  readonly keyHints = input(false, { transform: booleanAttribute });
  /** Whether it runs; opening starts at the first step. */
  readonly open = model(false);
  /** The last step's *Done* (not *Skip* or Escape). */
  readonly onFinish = output<TourEvent>();
  /** Another step was shown, by *Next*, *Back* or the arrow keys. */
  readonly onStepChange = output<TourEvent>();
  /** It closed, however: *Done*, *Skip*, Escape or a click on a spotlight. */
  readonly onClose = output<TourEvent>();

  private readonly overlay = inject(Overlay);
  private readonly container = inject(ViewContainerRef);
  private readonly layer = viewChild.required<TemplateRef<unknown>>('layer');
  private readonly cardRef = viewChild<ElementRef<HTMLElement>>('card');
  private readonly ref = signal<OverlayRef | null>(null);
  private readonly returnFocus = signal<HTMLElement | null>(null);

  protected readonly titleId = `ox-tour-${nextId++}-title`;
  protected readonly index = signal(0);
  protected readonly step = computed(() => this.steps()[this.index()] ?? null);
  protected readonly last = computed(() => this.index() >= this.steps().length - 1);
  /** The highlighted part's box (padded), or `null` for a centred card. */
  protected readonly spot = signal<Box | null>(null);
  protected readonly cardAt = signal<{ top: number; left: number }>({ top: 0, left: 0 });

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), {
    initialValue: this.readTexts(),
  });
  protected readonly texts = computed(() => this.translated());
  protected readonly countText = computed(() => fill(this.texts().step, { n: this.index() + 1, total: this.steps().length }));
  protected readonly announcement = computed(() =>
    fill(this.texts().announcement, { n: this.index() + 1, total: this.steps().length, title: this.step()?.title ?? '' }),
  );

  constructor() {
    super();
    effect(() => {
      const open = this.open();
      untracked(() => (open ? this.attach() : this.detach()));
    });
    effect(() => {
      this.step();
      if (this.open()) untracked(() => this.place(true));
    });
    const resize = (): void => {
      if (this.ref()) this.place(false);
    };
    const dismissSpotlight = (): void => {
      if (this.ref() && !this.showCard()) this.close();
    };
    const key = (event: KeyboardEvent): void => {
      if (this.ref() && event.key === 'Escape' && !event.defaultPrevented) {
        this.close();
        event.preventDefault();
        event.stopPropagation();
      }
    };
    document.addEventListener('pointerdown', dismissSpotlight, true);
    document.addEventListener('keydown', key, true);
    window.addEventListener('resize', resize);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('pointerdown', dismissSpotlight, true);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', resize);
      this.detach();
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Goes `delta` steps on (or back); past the last one it finishes. */
  protected go(delta: number): void {
    const next = this.index() + delta;
    if (next < 0) return;
    if (next >= this.steps().length) {
      this.onFinish.emit({ index: this.index() });
      this.close();
      return;
    }
    this.index.set(next);
    this.onStepChange.emit({ index: next });
  }

  close(): void {
    if (!this.open()) return;
    this.onClose.emit({ index: this.index() });
    this.open.set(false);
  }

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const onButton = target?.tagName === 'BUTTON';
    if (event.key === 'ArrowRight' || (event.key === 'Enter' && !onButton)) this.go(1);
    else if (event.key === 'ArrowLeft') this.go(-1);
    else if (event.key === 'Tab' && this.blocking()) return this.trapTab(event);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  private trapTab(event: KeyboardEvent): void {
    const buttons = [...(this.cardRef()?.nativeElement.querySelectorAll<HTMLElement>('button') ?? [])];
    if (!buttons.length) return;
    const at = buttons.indexOf(document.activeElement as HTMLElement);
    const next = event.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length;
    buttons[next].focus();
    event.preventDefault();
  }

  private attach(): void {
    if (this.ref()) return;
    this.returnFocus.set(this.showCard() ? (document.activeElement as HTMLElement | null) : null);
    this.index.set(0);
    this.justOpened.set(true);
    const ref = this.overlay.create({ positionStrategy: this.overlay.position().global(), width: '100vw', height: '100vh' });
    this.ref.set(ref);
    ref.attach(new TemplatePortal(this.layer(), this.container));
    const host = ref.hostElement;
    if (host.parentElement) host.parentElement.style.zIndex = OVERLAY_Z_INDEX;
    if (!this.showCard() || !this.blocking()) ref.overlayElement.style.pointerEvents = 'none';
    this.place(true);
  }

  private detach(): void {
    const ref = this.ref();
    if (!ref) return;
    ref.dispose();
    this.ref.set(null);
    this.returnFocus()?.focus?.();
    this.returnFocus.set(null);
  }

  /** Highlights the step's part and puts the card where there is room; `reveal` scrolls it in and focuses the card. */
  private place(reveal: boolean): void {
    const selector = this.step()?.target;
    const element = selector ? document.querySelector<HTMLElement>(selector) : null;
    if (element && reveal) element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = element?.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    afterNextRender(
      () => {
        const card = this.cardRef()?.nativeElement;
        const width = card?.offsetWidth ?? 320;
        const height = card?.offsetHeight ?? 180;
        // Focus goes to the card when it opens, and back to it when a step took away the button that had it.
        if (card && (this.justOpened() || (reveal && !card.contains(document.activeElement)))) card.focus();
        if (card) this.justOpened.set(false);
        if (!rect || rect.width === 0) {
          this.spot.set(null);
          this.cardAt.set({ top: (vh - height) / 2, left: (vw - width) / 2 });
          return;
        }
        const box = { top: rect.top - PAD, left: rect.left - PAD, width: rect.width + 2 * PAD, height: rect.height + 2 * PAD };
        this.spot.set(box);
        const clampX = (x: number): number => Math.max(MARGIN, Math.min(x, vw - width - MARGIN));
        const clampY = (y: number): number => Math.max(MARGIN, Math.min(y, vh - height - MARGIN));
        const right = box.left + box.width + GAP;
        const left = box.left - GAP - width;
        const below = box.top + box.height + GAP;
        const above = box.top - GAP - height;
        if (right + width <= vw - MARGIN) this.cardAt.set({ left: right, top: clampY(box.top) });
        else if (left >= MARGIN) this.cardAt.set({ left, top: clampY(box.top) });
        else if (below + height <= vh - MARGIN) this.cardAt.set({ left: clampX(box.left), top: below });
        else if (above >= MARGIN) this.cardAt.set({ left: clampX(box.left), top: above });
        else this.cardAt.set({ left: clampX(box.left + box.width - width - MARGIN), top: clampY(box.top + box.height - height - MARGIN) });
      },
      { injector: this.injector },
    );
  }

  private readonly justOpened = signal(false);

  /** The texts from Optimus's translation (the visible ones at the top, the spoken one in `aria`), English where a key is missing. */
  private readTexts(): Record<keyof typeof TOUR_TRANSLATION_KEYS, string> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, string | undefined>>;
    const text = (name: keyof typeof TOUR_TRANSLATION_KEYS): string => {
      const key = TOUR_TRANSLATION_KEYS[name];
      const found = name === 'announcement' ? aria[key] : (translation[key] as string | undefined);
      return found ?? DEFAULT_TEXTS[name];
    };
    return {
      step: text('step'),
      next: text('next'),
      back: text('back'),
      skip: text('skip'),
      done: text('done'),
      hintMove: text('hintMove'),
      hintClose: text('hintClose'),
      announcement: text('announcement'),
    };
  }
}
