import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  Injector,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { map } from 'rxjs';
import { type SheetSnap, TAP_PX, closesSheet, dragHeight, nearestSnap, snapHeight, stepSnap } from './side-sheet-model';
import { SideSheetStyle } from './side-sheet-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface SideSheetPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  grip?: Record<string, unknown>;
  gripBar?: Record<string, unknown>;
  head?: Record<string, unknown>;
  title?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  button?: Record<string, unknown>;
  body?: Record<string, unknown>;
}

/** The spoken texts of `ox-side-sheet`, keys of Optimus's `translation.aria`. */
export const SIDE_SHEET_TRANSLATION_KEYS = {
  close: 'oxSideSheetClose',
  fold: 'oxSideSheetFold',
  expand: 'oxSideSheetExpand',
  collapse: 'oxSideSheetCollapse',
} as const;
type TextKey = keyof typeof SIDE_SHEET_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = { close: 'Close', fold: 'Fold the panel', expand: 'Open the panel further', collapse: 'Fold the panel' };

/** What a head template draws from. */
export interface SideSheetView {
  /** The title, already translated. */
  readonly title: string;
  readonly phone: boolean;
  readonly folded: boolean;
  readonly side: 'start' | 'end';
}
export interface SideSheetHeadContext {
  readonly $implicit: SideSheetView;
}

/** Draws what is in the head in place of the title (a search box that stays on a folded phone sheet). The title stays the region's name. */
@Directive({ selector: 'ng-template[oxSideSheetHead]' })
export class OxSideSheetHead {
  readonly template = inject<TemplateRef<SideSheetHeadContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxSideSheetHead, context: unknown): context is SideSheetHeadContext {
    void context;
    return true;
  }
}

const SIDE_SHEET_INSTANCE = new InjectionToken<OxSideSheet>('SIDE_SHEET_INSTANCE');

/**
 * A panel beside what it belongs to (a map, a list): full height on a desktop, with « to fold it
 * away; on a phone (`phone`) a bottom sheet over the frame that snaps to its title, half or nearly
 * all of the frame, by dragging or tapping its handle or with the arrow keys. `side="end"` is the
 * panel on the right (the details of what is picked). Content is projected; the sheet owns the title,
 * Close (`closable`, Escape inside it too) and the handle. Its title takes the focus when asked (`focusTitle()`).
 *
 * ```html
 * <ox-side-sheet title="Places" [phone]="phone()" [(folded)]="folded" closable (onClose)="back()">…</ox-side-sheet>
 * ```
 */
@Component({
  selector: 'ox-side-sheet',
  imports: [Bind, ButtonModule, NgTemplateOutlet],
  template: `
    @let t = texts();
    @if (phone()) {
      <button
        type="button"
        [class]="cx('grip')"
        [pBind]="ptm('grip')"
        [attr.aria-label]="folded() ? t.expand : t.collapse"
        [attr.aria-expanded]="!folded()"
        (pointerdown)="dragStart($event)"
        (pointermove)="dragMove($event)"
        (pointerup)="dragEnd($event)"
        (pointercancel)="dragEnd($event)"
        (keydown.arrowUp)="$event.preventDefault(); step(1)"
        (keydown.arrowDown)="$event.preventDefault(); step(-1)"
      >
        <span [class]="cx('gripBar')" [pBind]="ptm('gripBar')" aria-hidden="true"></span>
      </button>
    }
    <header [class]="cx('head', { own: !!ownHead() })" [pBind]="ptm('head')">
      @if (ownHead(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" />
      } @else {
        <h2 [class]="cx('title')" [pBind]="ptm('title')" tabindex="-1">{{ title() }}</h2>
      }
      <span [class]="cx('actions')" [pBind]="ptm('actions')">
        @if (closable()) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [styleClass]="cx('button')" [ariaLabel]="t.close" [attr.title]="t.close" (onClick)="onClose.emit()" />
        }
        @if (foldable() && !phone() && side() === 'start') {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-angle-double-left" [styleClass]="cx('button')" [ariaLabel]="t.fold" [attr.title]="t.fold" (onClick)="folded.set(true)" />
        }
      </span>
    </header>
    <div #body [class]="cx('body')" [pBind]="ptm('body')" (scroll)="keepScroll(body.scrollTop)" [attr.inert]="phone() && folded() ? '' : null">
      <ng-content />
    </div>
  `,
  providers: [SideSheetStyle, { provide: SIDE_SHEET_INSTANCE, useExisting: OxSideSheet }, { provide: PARENT_INSTANCE, useExisting: OxSideSheet }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    '[attr.data-ox-side-sheet]': 'side()',
    role: 'region',
    '[attr.aria-label]': 'title()',
    '[attr.tabindex]': 'ownHead() ? -1 : null',
    '[style.height]': "phone() ? height() + 'px' : null",
    '(keydown)': 'onKey($event)',
  },
  hostDirectives: [Bind],
})
export class OxSideSheet extends BaseComponent<SideSheetPassThrough> {
  componentName = 'OxSideSheet';
  $pcOxSideSheet: OxSideSheet | undefined = inject(SIDE_SHEET_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SideSheetStyle);

  /** The title, already translated: the heading and the region's name. */
  readonly title = input('');
  /** A bottom sheet over its frame instead of a panel beside it. */
  readonly phone = input(false, { transform: booleanAttribute });
  /** Folded: not drawn on a desktop; on a phone only the handle and head show. Two-way. */
  readonly folded = model(false);
  /** How far up an unfolded phone sheet reaches, `half` or `full`; two-way. */
  readonly open = model<Exclude<SheetSnap, 'peek'>>('half');
  /** `start` is a panel on the left; `end` the one on the right (no fold button, a little wider). */
  readonly side = input<'start' | 'end'>('start');
  /** Offers Close (a detail view that goes back), which Escape inside the panel does too; a panel that only folds leaves it out. */
  readonly closable = input(false, { transform: booleanAttribute });
  /** The fold button in the head (`side="start"`, not on a phone); leave it out where something else folds the panel. */
  readonly foldable = input(true, { transform: booleanAttribute });
  /** The height the phone snaps are shares of, px; by default the height of the element it sits in. */
  readonly frameHeight = input(0);
  /** The id of what the panel shows. Something new starts at its top; going back to an earlier one finds it where you left it. */
  readonly showing = input<string | null>(null);
  /** `oxSideSheetHead` as an input, for a wrapper that passes its own content on. */
  readonly headTemplate = input<TemplateRef<SideSheetHeadContext> | null>(null);

  /** Close was pressed, or Escape inside a `closable` panel. */
  readonly onClose = output<void>();
  /** The phone sheet's height in px after each change (0 when it is not a sheet), so what floats above it can sit higher. */
  readonly onHeight = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly head = contentChild(OxSideSheetHead);
  protected readonly ownHead = computed(() => this.headTemplate() ?? this.head()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly view = computed<SideSheetView>(() => ({ title: this.title(), phone: this.phone(), folded: this.folded(), side: this.side() }));
  protected readonly dragging = computed(() => this.dragged() !== null);
  private readonly dragged = signal<number | null>(null);
  private readonly parentHeight = signal(0);
  private readonly frame = computed(() => this.frameHeight() || this.parentHeight() || 640);
  /** Where the sheet rests now. */
  readonly snap = computed<SheetSnap>(() => (this.folded() ? 'peek' : this.open()));
  /** The phone sheet's height, px. */
  protected readonly height = computed(() => this.dragged() ?? snapHeight(this.snap(), this.frame()));
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  /** What the panel showed on the way to now, each with how far it was scrolled. */
  private readonly trail: { readonly showing: string | null; top: number }[] = [];
  private readonly drag = signal<{ readonly id: number; readonly y: number; readonly height: number; readonly moved: boolean } | null>(null);

  constructor() {
    super();
    effect(() => this.onHeight.emit(this.phone() ? this.height() : 0));
    effect((onCleanup) => {
      const parent = this.host.parentElement;
      if (!parent || !this.phone() || typeof ResizeObserver === 'undefined') return;
      const watch = new ResizeObserver(() => this.parentHeight.set(parent.clientHeight));
      watch.observe(parent);
      this.parentHeight.set(parent.clientHeight);
      onCleanup(() => watch.disconnect());
    });
    const injector = inject(Injector);
    effect(() => {
      const showing = this.showing();
      const before = this.trail.findIndex((own) => own.showing === showing);
      if (before >= 0) this.trail.length = before + 1;
      else this.trail.push({ showing, top: 0 });
      if (this.trail.length > 1 || before >= 0) afterNextRender(() => (this.body().nativeElement.scrollTop = this.trail.at(-1)!.top), { injector });
    });
    inject(DestroyRef).onDestroy(() => this.drag.set(null));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Moves the focus to the title (a panel that was just opened), or to the panel itself under a head of your own. */
  focusTitle(): void {
    (this.host.querySelector<HTMLElement>('.ox-side-sheet-title') ?? this.host).focus();
  }

  protected keepScroll(top: number): void {
    this.trail.at(-1)!.top = top;
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.closable() || !closesSheet(event)) return;
    event.preventDefault();
    this.onClose.emit();
  }

  protected dragStart(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag.set({ id: event.pointerId, y: event.clientY, height: this.height(), moved: false });
  }

  protected dragMove(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.id !== event.pointerId) return;
    const up = drag.y - event.clientY;
    const moved = drag.moved || Math.abs(up) >= TAP_PX;
    if (moved !== drag.moved) this.drag.set({ ...drag, moved });
    if (moved) this.dragged.set(dragHeight(drag.height, up, this.frame()));
  }

  protected dragEnd(event: PointerEvent): void {
    const drag = this.drag();
    if (!drag || drag.id !== event.pointerId) return;
    this.drag.set(null);
    const height = this.dragged();
    this.dragged.set(null);
    // A tap steps up one snap, and from the top goes straight back to the title.
    if (!drag.moved || height === null) this.step(this.snap() === 'full' ? -2 : 1);
    else this.settle(nearestSnap(height, this.frame()));
  }

  /** One snap up (`1`) or down (`-1`). */
  step(by: number): void {
    this.settle(stepSnap(this.snap(), by));
  }

  private settle(snap: SheetSnap): void {
    if (snap !== 'peek') this.open.set(snap);
    if ((snap === 'peek') !== this.folded()) this.folded.set(snap === 'peek');
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[SIDE_SHEET_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
