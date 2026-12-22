import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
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
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { INSPECTOR_DRAG_PX, INSPECTOR_OVERLAYS, type InspectorSize, dragHeight, settleSize, sizeCss, sizeHeight, toggledSize } from './inspector-model';
import { InspectorStyle } from './inspector-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface InspectorPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  header?: Record<string, unknown>;
  grabber?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  title?: Record<string, unknown>;
  subtitle?: Record<string, unknown>;
  status?: Record<string, unknown>;
  nav?: Record<string, unknown>;
  button?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  body?: Record<string, unknown>;
  foot?: Record<string, unknown>;
}

/** The spoken texts of `ox-inspector`, keys of Optimus's `translation.aria`. */
export const INSPECTOR_TRANSLATION_KEYS = {
  close: 'oxInspectorClose',
  previous: 'oxInspectorPrevious',
  next: 'oxInspectorNext',
  expand: 'oxInspectorExpand',
  collapse: 'oxInspectorCollapse',
} as const;
type TextKey = keyof typeof INSPECTOR_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  close: 'Close the details',
  previous: 'Previous item',
  next: 'Next item',
  expand: 'Show more of the details',
  collapse: 'Show less of the details',
};

/** What a slot draws from: the words, resolved, and where the pane is. */
export interface InspectorView {
  /** The title, already translated. */
  readonly title: string;
  /** Its id or kind, `null` when there is none. */
  readonly subtitle: string | null;
  /** On a phone, so a bottom sheet. */
  readonly phone: boolean;
  /** How far up the phone sheet reaches. */
  readonly size: InspectorSize;
}
export interface InspectorContext {
  readonly $implicit: InspectorView;
}

/** Draws the heading (title, subtitle) in place of the default. The pane keeps its name from `title` and `ariaLabel`. */
@Directive({ selector: 'ng-template[oxInspectorHeader]' })
export class OxInspectorHeader {
  readonly template = inject<TemplateRef<InspectorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorHeader, context: unknown): context is InspectorContext {
    void context;
    return true;
  }
}

/** Draws what stands under the title: a status, tags. Nothing is drawn without it. */
@Directive({ selector: 'ng-template[oxInspectorStatus]' })
export class OxInspectorStatus {
  readonly template = inject<TemplateRef<InspectorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorStatus, context: unknown): context is InspectorContext {
    void context;
    return true;
  }
}

/** Draws the record's own icon tools (Follow, Share) in the header, before previous, next and close. */
@Directive({ selector: 'ng-template[oxInspectorTools]' })
export class OxInspectorTools {
  readonly template = inject<TemplateRef<InspectorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorTools, context: unknown): context is InspectorContext {
    void context;
    return true;
  }
}

/** Draws the row of actions under the header. Nothing is drawn without it. */
@Directive({ selector: 'ng-template[oxInspectorActions]' })
export class OxInspectorActions {
  readonly template = inject<TemplateRef<InspectorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorActions, context: unknown): context is InspectorContext {
    void context;
    return true;
  }
}

/** Draws the foot, after the projected content: an activity feed, comments. */
@Directive({ selector: 'ng-template[oxInspectorFoot]' })
export class OxInspectorFoot {
  readonly template = inject<TemplateRef<InspectorContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxInspectorFoot, context: unknown): context is InspectorContext {
    void context;
    return true;
  }
}

const INSPECTOR_INSTANCE = new InjectionToken<OxInspector>('INSPECTOR_INSTANCE');

/**
 * A details pane that sits beside the page and follows the selection (a `Drawer` only overlays): a
 * header with the title, subtitle, status, tools, previous/next and close; a row of actions; the
 * projected content; a foot. Wide, a column beside the content; under `overlayQuery` it overlays
 * the right edge of its (positioned) parent; under `phoneQuery` a bottom sheet that rests at its
 * header, 45 % or 88 % of the window, by dragging the header, pressing the handle or flicking.
 * It is a `complementary` landmark named after its title. Escape closes it (`closeOnEscape`).
 *
 * ```html
 * <ox-inspector title="checkout-api" subtitle="svc-1" (onClose)="select(null)">
 *   <ng-template oxInspectorActions><button pButton label="Edit"></button></ng-template>
 *   <p>Owner: Ines</p>
 * </ox-inspector>
 * ```
 */
@Component({
  selector: 'ox-inspector',
  imports: [Bind, ButtonModule, NgTemplateOutlet, Tooltip],
  template: `
    @let t = texts();
    @let v = view();
    <header
      #header
      [class]="cx('header')"
      [pBind]="ptm('header')"
      (pointerdown)="dragStart($event)"
      (pointermove)="dragMove($event)"
      (pointerup)="dragEnd($event)"
      (pointercancel)="dragEnd($event)"
    >
      @if (phone()) {
        <!-- Drag the header to size the sheet, or press the handle. -->
        <button type="button" [class]="cx('grabber')" [pBind]="ptm('grabber')" [attr.aria-label]="size() === 'peek' ? t.expand : t.collapse" [attr.aria-expanded]="size() !== 'peek'" (click)="toggleSize()"></button>
      }
      <div [class]="cx('heading')" [pBind]="ptm('heading')">
        @if (ownHeader(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" />
        } @else {
          <h2 [class]="cx('title')" [pBind]="ptm('title')">{{ title() }}</h2>
          @if (subtitle()) {
            <span [class]="cx('subtitle')" [pBind]="ptm('subtitle')">{{ subtitle() }}</span>
          }
        }
        @if (ownStatus(); as own) {
          <div [class]="cx('status')" [pBind]="ptm('status')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" /></div>
        }
      </div>
      <div [class]="cx('nav')" [pBind]="ptm('nav')">
        @if (ownTools(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" />
        }
        @if (navigable()) {
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-up" [styleClass]="cx('button')" [ariaLabel]="t.previous" [pTooltip]="t.previous" tooltipPosition="bottom" [showDelay]="150" [disabled]="!hasPrevious()" (onClick)="onPrevious.emit()" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-down" [styleClass]="cx('button')" [ariaLabel]="t.next" [pTooltip]="t.next" tooltipPosition="bottom" [showDelay]="150" [disabled]="!hasNext()" (onClick)="onNext.emit()" />
        }
        <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [styleClass]="cx('button')" [ariaLabel]="t.close" [pTooltip]="closeOnEscape() ? t.close + ' (Esc)' : t.close" tooltipPosition="bottom" [showDelay]="150" (onClick)="onClose.emit()" />
      </div>
    </header>
    @if (ownActions(); as own) {
      <div [class]="cx('actions')" [pBind]="ptm('actions')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" /></div>
    }
    <div [class]="cx('body')" [pBind]="ptm('body')">
      <ng-content />
      @if (ownFoot(); as own) {
        <div [class]="cx('foot')" [pBind]="ptm('foot')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: v }" /></div>
      }
    </div>
  `,
  providers: [InspectorStyle, { provide: INSPECTOR_INSTANCE, useExisting: OxInspector }, { provide: PARENT_INSTANCE, useExisting: OxInspector }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'complementary',
    '[attr.aria-label]': 'ariaLabel() ?? title()',
    '[attr.aria-busy]': 'loading() || null',
    '[style.--ox-inspector-width]': 'width()',
    '[style.--ox-inspector-sheet-height]': 'phone() ? sheetHeight() : null',
    '(keydown.escape)': 'onEscapeInside($event)',
    '(document:keydown.escape)': 'onEscapeElsewhere($event)',
  },
  hostDirectives: [Bind],
})
export class OxInspector extends BaseComponent<InspectorPassThrough> {
  componentName = 'OxInspector';
  $pcOxInspector: OxInspector | undefined = inject(INSPECTOR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(InspectorStyle);

  /** The selected record's name, already translated: the heading and the landmark's name. */
  readonly title = input('');
  /** Its id or kind, muted under the title. */
  readonly subtitle = input<string | null>(null);
  /** The landmark's name when it should differ from the title. */
  readonly ariaLabel = input<string | null>(null);
  /** Shows previous and next (the selection moves through a list). */
  readonly navigable = input(true, { transform: booleanAttribute });
  /** Whether previous can be pressed. */
  readonly hasPrevious = input(false, { transform: booleanAttribute });
  /** Whether next can be pressed. */
  readonly hasNext = input(false, { transform: booleanAttribute });
  /** Marks the pane busy (`aria-busy`) while the record loads. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The column's width beside the content, any CSS length; the token `root.width` by default. */
  readonly width = input<string | null>(null);
  /** Escape closes the pane: when focus is inside it, or elsewhere while no overlay is open. */
  readonly closeOnEscape = input(true, { transform: booleanAttribute });
  /** CSS selector of the overlays that take Escape before the pane does; add the app's own (a command palette) to `INSPECTOR_OVERLAYS`. */
  readonly escapeYieldsTo = input(INSPECTOR_OVERLAYS);
  /** The media query under which the pane overlays the right edge of its parent. */
  readonly overlayQuery = input('(max-width: 1023.98px)');
  /** The media query under which the pane is a bottom sheet. */
  readonly phoneQuery = input('(max-width: 767.98px)');
  /** How far up the phone sheet reaches; two-way. It opens at `half`, so what was picked stays in view. */
  readonly size = model<InspectorSize>('half');

  /** `oxInspectorHeader` as an input, for a wrapper that passes its own content on. */
  readonly headerTemplate = input<TemplateRef<InspectorContext> | null>(null);
  /** `oxInspectorStatus` as an input. */
  readonly statusTemplate = input<TemplateRef<InspectorContext> | null>(null);
  /** `oxInspectorTools` as an input. */
  readonly toolsTemplate = input<TemplateRef<InspectorContext> | null>(null);
  /** `oxInspectorActions` as an input. */
  readonly actionsTemplate = input<TemplateRef<InspectorContext> | null>(null);
  /** `oxInspectorFoot` as an input. */
  readonly footTemplate = input<TemplateRef<InspectorContext> | null>(null);

  /** Close was pressed or Escape closed the pane. */
  readonly onClose = output<void>();
  /** Previous was pressed. */
  readonly onPrevious = output<void>();
  /** Next was pressed. */
  readonly onNext = output<void>();
  /** How much of the window's bottom the phone sheet covers, px (0 when it is a column), after each change, so a map under it can keep what matters above it. */
  readonly onSheetHeight = output<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly header = viewChild<ElementRef<HTMLElement>>('header');
  private readonly headerSlot = contentChild(OxInspectorHeader);
  private readonly statusSlot = contentChild(OxInspectorStatus);
  private readonly toolsSlot = contentChild(OxInspectorTools);
  private readonly actionsSlot = contentChild(OxInspectorActions);
  private readonly footSlot = contentChild(OxInspectorFoot);
  protected readonly ownHeader = computed(() => this.headerTemplate() ?? this.headerSlot()?.template ?? null);
  protected readonly ownStatus = computed(() => this.statusTemplate() ?? this.statusSlot()?.template ?? null);
  protected readonly ownTools = computed(() => this.toolsTemplate() ?? this.toolsSlot()?.template ?? null);
  protected readonly ownActions = computed(() => this.actionsTemplate() ?? this.actionsSlot()?.template ?? null);
  protected readonly ownFoot = computed(() => this.footTemplate() ?? this.footSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** Under `phoneQuery`. */
  readonly phone = signal(false);
  /** Under `overlayQuery`. */
  readonly overlay = signal(false);
  protected readonly dragging = computed(() => this.dragged() !== null);
  protected readonly view = computed<InspectorView>(() => ({ title: this.title(), subtitle: this.subtitle() || null, phone: this.phone(), size: this.size() }));
  /** Set while dragging (px); otherwise the size's height. */
  private readonly dragged = signal<number | null>(null);
  private readonly peek = signal(0);
  private readonly windowHeight = signal(typeof innerHeight === 'number' ? innerHeight : 800);
  protected readonly sheetHeight = computed(() => {
    const dragged = this.dragged();
    return dragged !== null ? `${dragged}px` : sizeCss(this.size(), this.peek());
  });
  private drag: { readonly y: number; readonly height: number; lastY: number; lastAt: number; moved: boolean } | null = null;
  /** px per ms upwards, of the last move. */
  private velocity = 0;

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const header = this.header()?.nativeElement;
      if (!header || typeof ResizeObserver === 'undefined') return;
      const watch = new ResizeObserver(() => this.peek.set(header.offsetHeight));
      watch.observe(header);
      this.peek.set(header.offsetHeight);
      destroyRef.onDestroy(() => watch.disconnect());
    });
    effect((onCleanup) => {
      if (typeof matchMedia !== 'function') return;
      const phone = matchMedia(this.phoneQuery());
      const overlay = matchMedia(this.overlayQuery());
      const update = () => {
        this.phone.set(phone.matches);
        this.overlay.set(overlay.matches);
        this.windowHeight.set(innerHeight);
      };
      untracked(update);
      phone.addEventListener('change', update);
      overlay.addEventListener('change', update);
      addEventListener('resize', update);
      onCleanup(() => {
        phone.removeEventListener('change', update);
        overlay.removeEventListener('change', update);
        removeEventListener('resize', update);
      });
    });
    effect(() => {
      const covered = this.phone() ? sizeHeight(this.size(), this.windowHeight(), this.peek()) : 0;
      untracked(() => this.onSheetHeight.emit(covered));
    });
    destroyRef.onDestroy(() => (this.drag = null));
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Cycles the phone sheet: the header alone opens to half, anything else folds. */
  toggleSize(): void {
    this.size.set(toggledSize(this.size()));
  }

  protected dragStart(event: PointerEvent): void {
    if (!this.phone() || event.button !== 0 || (event.target as Element).closest('a, input, button:not(.ox-inspector-grabber), [role=button]')) return;
    this.drag = { y: event.clientY, height: this.host.getBoundingClientRect().height, lastY: event.clientY, lastAt: event.timeStamp, moved: false };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected dragMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag) return;
    const moved = drag.y - event.clientY;
    if (!drag.moved && Math.abs(moved) < INSPECTOR_DRAG_PX) return;
    drag.moved = true;
    this.velocity = (drag.lastY - event.clientY) / Math.max(1, event.timeStamp - drag.lastAt);
    drag.lastY = event.clientY;
    drag.lastAt = event.timeStamp;
    this.dragged.set(dragHeight(drag.height, moved, this.windowHeight(), this.peek()));
  }

  /** Lets go: to the size nearest where a flick of that speed would carry it. */
  protected dragEnd(event: PointerEvent): void {
    const drag = this.drag;
    this.drag = null;
    if (!drag?.moved) return;
    const height = this.dragged() ?? drag.height;
    this.dragged.set(null);
    // The click that ends a drag on the handle must not toggle it back.
    if ((event.target as Element).closest('.ox-inspector-grabber')) addEventListener('click', (e) => e.stopPropagation(), { capture: true, once: true });
    this.size.set(settleSize(this.size(), drag.height, height, this.velocity, this.windowHeight(), this.peek()));
  }

  /** Focus inside: this runs first (the event bubbles through the host before the document), so a page-level Escape handler sees it handled. An open dropdown or menu inside takes it first. */
  protected onEscapeInside(event: Event): void {
    if (!this.closeOnEscape() || event.defaultPrevented || document.querySelector(this.escapeYieldsTo())) return;
    event.preventDefault();
    this.onClose.emit();
  }

  /** Focus elsewhere: close unless a dialog, menu or popover is open (it takes Escape). */
  protected onEscapeElsewhere(event: Event): void {
    if (!this.closeOnEscape() || event.defaultPrevented || this.host.contains(document.activeElement) || document.querySelector(this.escapeYieldsTo())) return;
    event.preventDefault();
    this.onClose.emit();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[INSPECTOR_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }
}
