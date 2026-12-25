import { ChangeDetectionStrategy, Component, DestroyRef, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, linkedSignal, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type DockSplitterChange, type DockSplitterContext, OxDockHandle, OxDockSplitter } from 'optimus-ext/dock-splitter';
import { map } from 'rxjs';
import {
  DOCK_NONE_COLLAPSED,
  DOCK_PRESET_MS,
  type DockBounds,
  type DockCollapsed,
  type DockPreset,
  type DockSide,
  type DockSize,
  type DockSizes,
  applySplit,
  dockSizes,
  glideEnd,
  glideStart,
  presetTarget,
  shownDocks,
} from './dock-layout-model';
import { DockLayoutStyle } from './dock-layout-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DockLayoutPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  row?: Record<string, unknown>;
  stage?: Record<string, unknown>;
  left?: Record<string, unknown>;
  right?: Record<string, unknown>;
  bottom?: Record<string, unknown>;
  splitter?: Record<string, unknown>;
}

/** The spoken texts of `ox-dock-layout`, keys of Optimus's `translation.aria`; `pixels` has `{size}`. */
export const DOCK_LAYOUT_TRANSLATION_KEYS = {
  left: 'oxDockLayoutLeft',
  right: 'oxDockLayoutRight',
  bottom: 'oxDockLayoutBottom',
  resizeLeft: 'oxDockLayoutResizeLeft',
  resizeRight: 'oxDockLayoutResizeRight',
  resizeBottom: 'oxDockLayoutResizeBottom',
  pixels: 'oxDockLayoutPixels',
} as const;
type TextKey = keyof typeof DOCK_LAYOUT_TRANSLATION_KEYS;
const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  left: 'Left panel',
  right: 'Right panel',
  bottom: 'Bottom panel',
  resizeLeft: 'Resize the left panel',
  resizeRight: 'Resize the right panel',
  resizeBottom: 'Resize the bottom panel',
  pixels: '{size} pixels',
};

/** Marks the left dock's content: `<div oxDockLeft>…</div>`. */
@Directive({ selector: '[oxDockLeft]' })
export class OxDockLeft {}

/** Marks the right dock's content: `<div oxDockRight>…</div>`. */
@Directive({ selector: '[oxDockRight]' })
export class OxDockRight {}

/** Marks the bottom dock's content (a timeline): `<div oxDockBottom>…</div>`. It spans the whole width. */
@Directive({ selector: '[oxDockBottom]' })
export class OxDockBottom {}

const DOCK_LAYOUT_INSTANCE = new InjectionToken<OxDockLayout>('DOCK_LAYOUT_INSTANCE');

/**
 * A tool's frame (Figma, Keynote, After Effects): a stage in the middle, the projected content and
 * usually a map or canvas filling it edge to edge, with docks around it: `[oxDockLeft]`,
 * `[oxDockRight]` and `[oxDockBottom]` (the bottom one spans the whole width, like a timeline). Each
 * dock has a splitter you drag or move with the arrow keys within its `min` and `max`, and folds away
 * (Enter or a double click on the splitter, `[(collapsed)]` from the page). `hideAll` takes every
 * dock and splitter away and leaves the stage alone (Figma's `Ctrl+\`), without forgetting sizes.
 * Under `narrowBelow` px of its own width the stage shows alone (a phone).
 *
 * The layout stores nothing and binds no keys: `onCommit` says when to keep the arrangement, and the
 * page binds `\` for `hideAll` and `⇧T` for the bottom dock. Docks keep their content mounted while
 * folded, so scroll positions and state survive.
 *
 * ```html
 * <ox-dock-layout [leftWidth]="{ size: 260, min: 200, max: 400 }" [(collapsed)]="docks" [hideAll]="bare()">
 *   <div oxDockLeft>…scenes, layers…</div>
 *   <canvas></canvas>
 *   <div oxDockRight>…properties…</div>
 * </ox-dock-layout>
 * ```
 */
@Component({
  selector: 'ox-dock-layout',
  imports: [Bind, OxDockSplitter],
  template: `
    @let t = texts();
    @let size = current();
    <div [class]="cx('row')" [pBind]="ptm('row')">
      <aside [class]="cx('dock', { side: 'left', off: !shown().left })" [pBind]="ptm('left')" [style.width.px]="size.left" [attr.aria-label]="t.left">
        <ng-content select="[oxDockLeft]" />
      </aside>
      @if (present().left && !bare()) {
        <ox-dock-splitter
          axis="x"
          grow="end"
          [pt]="splitterPt()"
          [size]="size.left"
          [min]="leftWidth().min"
          [max]="leftWidth().max"
          [collapsed]="collapsed().left"
          [label]="t.resizeLeft"
          [valueText]="pixels(size.left)"
          [handleTemplate]="handle()"
          (onChange)="split('left', $event)"
          (onCommit)="commit()"
        />
      }
      <div [class]="cx('stage')" [pBind]="ptm('stage')"><ng-content /></div>
      @if (present().right && !bare()) {
        <ox-dock-splitter
          axis="x"
          grow="start"
          [pt]="splitterPt()"
          [size]="size.right"
          [min]="rightWidth().min"
          [max]="rightWidth().max"
          [collapsed]="collapsed().right"
          [label]="t.resizeRight"
          [valueText]="pixels(size.right)"
          [handleTemplate]="handle()"
          (onChange)="split('right', $event)"
          (onCommit)="commit()"
        />
      }
      <aside [class]="cx('dock', { side: 'right', off: !shown().right })" [pBind]="ptm('right')" [style.width.px]="size.right" [attr.aria-label]="t.right">
        <ng-content select="[oxDockRight]" />
      </aside>
    </div>
    @if (present().bottom && !bare()) {
      <ox-dock-splitter
        axis="y"
        grow="start"
        [pt]="splitterPt()"
        [size]="size.bottom"
        [min]="bottomHeight().min"
        [max]="bottomHeight().max"
        [collapsed]="collapsed().bottom"
        [label]="t.resizeBottom"
        [valueText]="pixels(size.bottom)"
        [handleTemplate]="handle()"
        (onChange)="split('bottom', $event)"
        (onCommit)="commit()"
      />
    }
    <section [class]="cx('dock', { side: 'bottom', off: !shown().bottom })" [pBind]="ptm('bottom')" [style.height.px]="size.bottom" [attr.aria-label]="t.bottom">
      <ng-content select="[oxDockBottom]" />
    </section>
  `,
  providers: [DockLayoutStyle, { provide: DOCK_LAYOUT_INSTANCE, useExisting: OxDockLayout }, { provide: PARENT_INSTANCE, useExisting: OxDockLayout }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxDockLayout extends BaseComponent<DockLayoutPassThrough> {
  componentName = 'OxDockLayout';
  $pcOxDockLayout: OxDockLayout | undefined = inject(DOCK_LAYOUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DockLayoutStyle);

  /** The left dock's width and the bounds its splitter keeps it in, px. */
  readonly leftWidth = input<DockSize>({ size: 260, min: 200, max: 400 });
  /** The right dock's width and bounds, px. */
  readonly rightWidth = input<DockSize>({ size: 300, min: 260, max: 420 });
  /** The bottom dock's height and bounds, px. */
  readonly bottomHeight = input<DockSize>({ size: 220, min: 140, max: 480 });
  /** Which docks are folded away; two-way, so the page can fold one (a shortcut) and keep the state. */
  readonly collapsed = model<DockCollapsed>(DOCK_NONE_COLLAPSED);
  /** The sizes the docks were given by the user or the app (a stored arrangement), each kept in its bounds; what is left out takes the bounds' own `size`. Two-way: it follows a finished drag. */
  readonly sizes = model<Partial<DockSizes>>({});
  /** Every dock away, the stage alone; sizes and folded state are kept for when it comes back. */
  readonly hideAll = input(false, { transform: booleanAttribute });
  /** Below this width of its own (px) the layout shows the stage alone, as with `hideAll`; 0: never. */
  readonly narrowBelow = input(0);
  /** `oxDockHandle` as an input, for a wrapper that passes its own content on. */
  readonly handleTemplate = input<TemplateRef<DockSplitterContext> | null>(null);

  /** The sizes after a splitter moved; fires while a drag goes on. */
  readonly onResize = output<DockSizes>();
  /** A drag ended or a key moved a splitter: the moment to keep the arrangement. */
  readonly onCommit = output<{ readonly sizes: DockSizes; readonly collapsed: DockCollapsed }>();

  private readonly left = contentChild(OxDockLeft);
  private readonly right = contentChild(OxDockRight);
  private readonly bottom = contentChild(OxDockBottom);
  private readonly handleSlot = contentChild(OxDockHandle);
  protected readonly handle = computed(() => this.handleTemplate() ?? this.handleSlot()?.template ?? null);
  /** The `splitter` section of `pt`, handed to each splitter (its sections: `host`, `root`, `handle`). */
  protected readonly splitterPt = computed(() => (this.pt() as DockLayoutPassThrough | undefined)?.splitter);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly bounds = computed<DockBounds>(() => ({ left: this.leftWidth(), right: this.rightWidth(), bottom: this.bottomHeight() }));
  /** The sizes now, px, each in its bounds. */
  protected readonly live = linkedSignal<DockSizes>(() => dockSizes(this.bounds(), this.sizes()));
  /** The sizes now, px, each in its bounds. */
  readonly current = this.live.asReadonly();
  /** The docks that have content. */
  protected readonly present = computed(() => ({ left: !!this.left(), right: !!this.right(), bottom: !!this.bottom() }));
  private readonly width = signal(Infinity);
  /** No docks: `hideAll`, or too narrow for them. */
  readonly bare = computed(() => this.hideAll() || this.width() < this.narrowBelow());
  protected readonly shown = computed(() => shownDocks(this.present(), this.collapsed(), this.bare()));
  /** A preset is being applied: the docks glide. */
  readonly gliding = signal(false);
  private readonly glide = signal(0);

  constructor() {
    super();
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(([entry]) => this.width.set(entry.contentRect.width));
      observer.observe(host);
      inject(DestroyRef).onDestroy(() => observer.disconnect());
    }
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /**
   * Arranges the docks as a preset asks (a workspace: Layout, Animate, …): sizes are clamped into the
   * docks' bounds, folded docks glide shut and the others glide open to their size. Resolves when
   * the arrangement is final. Sizes the preset leaves out stay as they are; `onResize` and `onCommit`
   * do not fire (the page keeps its presets). `animate: false` places the docks at once (a page that
   * opens in a workspace); so does a user who asks for less motion.
   */
  applyPreset(preset: DockPreset, animate = true): Promise<void> {
    const token = this.next();
    const from = this.live();
    const was = this.collapsed();
    const { sizes: target, collapsed: next } = presetTarget(preset, from, was, this.bounds());
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const settle = (): void => {
      this.live.set(target);
      this.sizes.set(target);
      this.collapsed.set(next);
      this.gliding.set(false);
    };
    if (!animate || reduced || this.bare()) {
      settle();
      return Promise.resolve();
    }
    // Docks that open start flat and are shown; the rest keep their size until the next frame.
    this.gliding.set(true);
    const start = glideStart(from, was, next);
    this.live.set(start.sizes);
    this.collapsed.set(start.collapsed);
    return new Promise((resolve) => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (token !== this.glide()) return resolve();
          this.live.set(glideEnd(target, next));
          setTimeout(() => {
            if (token === this.glide()) settle();
            resolve();
          }, DOCK_PRESET_MS + 30);
        }),
      );
    });
  }

  /** Folds or opens one dock (a page's toggle button or shortcut). */
  toggle(side: DockSide): void {
    this.collapsed.update((collapsed) => ({ ...collapsed, [side]: !collapsed[side] }));
  }

  protected pixels(size: number): string {
    return this.texts().pixels.replace('{size}', String(size));
  }

  protected split(side: DockSide, change: DockSplitterChange): void {
    const before = this.live();
    const next = applySplit({ sizes: before, collapsed: this.collapsed() }, side, change);
    if (next.collapsed !== this.collapsed()) this.collapsed.set(next.collapsed);
    if (next.sizes !== before) {
      this.live.set(next.sizes);
      this.onResize.emit(next.sizes);
    }
  }

  protected commit(): void {
    this.sizes.set(this.live());
    this.onCommit.emit({ sizes: this.live(), collapsed: this.collapsed() });
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => {
        const value = aria[DOCK_LAYOUT_TRANSLATION_KEYS[key]];
        return [key, typeof value === 'string' ? value : DEFAULT_TEXTS[key]];
      }),
    ) as Record<TextKey, string>;
  }

  private next(): number {
    this.glide.update((own) => own + 1);
    return this.glide();
  }
}
