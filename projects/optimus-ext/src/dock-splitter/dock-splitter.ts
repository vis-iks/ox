import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output, signal } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type DockSplitterChange, type DockSplitterState, dragChange, keyChange } from './dock-splitter-model';
import { DockSplitterStyle } from './dock-splitter-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface DockSplitterPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  handle?: Record<string, unknown>;
}

/** What a handle template draws from. */
export interface DockSplitterView {
  readonly axis: 'x' | 'y';
  /** The panel's size, px. */
  readonly size: number;
  /** The panel is folded away. */
  readonly collapsed: boolean;
  /** A drag is going on. */
  readonly dragging: boolean;
}
export interface DockSplitterContext {
  readonly $implicit: DockSplitterView;
}

/** Draws a grip in the middle of the handle (dots, a chevron). The handle keeps its role, keys and name. */
@Directive({ selector: 'ng-template[oxDockHandle]' })
export class OxDockHandle {
  readonly template = inject<TemplateRef<DockSplitterContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxDockHandle, context: unknown): context is DockSplitterContext {
    void context;
    return true;
  }
}

const DOCK_SPLITTER_INSTANCE = new InjectionToken<OxDockSplitter>('DOCK_SPLITTER_INSTANCE');

/**
 * The handle between a dock (or a section of one) and its neighbour: a 1px line with room to grab,
 * `role="separator"`. Drag it, or focus it and use the arrow keys (Shift: bigger steps), Home and
 * End for the minimum and maximum, Enter or a double click to fold a collapsible panel away and
 * back. Dragged well past the minimum (under half of it), a collapsible panel folds; dragged back
 * out it opens again. Sizes are pixels; `grow` says which way of the pointer makes the panel bigger.
 *
 * ```html
 * <ox-dock-splitter axis="x" grow="end" [size]="260" [min]="200" [max]="400" label="Resize the left panel" (onChange)="size.set($event.size)" />
 * ```
 */
@Component({
  selector: 'ox-dock-splitter',
  imports: [Bind, NgTemplateOutlet],
  template: `
    @if (ownHandle(); as own) {
      <span [class]="cx('handle')" [pBind]="ptm('handle')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view() }" /></span>
    }
  `,
  providers: [DockSplitterStyle, { provide: DOCK_SPLITTER_INSTANCE, useExisting: OxDockSplitter }, { provide: PARENT_INSTANCE, useExisting: OxDockSplitter }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': "cx('root')",
    role: 'separator',
    tabindex: '0',
    '[attr.aria-orientation]': "axis() === 'x' ? 'vertical' : 'horizontal'",
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'collapsed() ? 0 : size()',
    '[attr.aria-valuemin]': 'collapsible() ? 0 : min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuetext]': 'valueText()',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'end($event)',
    '(pointercancel)': 'end($event)',
    '(lostpointercapture)': 'end($event)',
    '(keydown)': 'onKey($event)',
    '(dblclick)': 'toggle()',
  },
  hostDirectives: [Bind],
})
export class OxDockSplitter extends BaseComponent<DockSplitterPassThrough> {
  componentName = 'OxDockSplitter';
  $pcOxDockSplitter: OxDockSplitter | undefined = inject(DOCK_SPLITTER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(DockSplitterStyle);

  /** `x` is a vertical line between panels side by side; `y` a horizontal one between panels above each other. */
  readonly axis = input<'x' | 'y'>('x');
  /** The panel's size now, px. */
  readonly size = input(0);
  /** The smallest size a drag or a key reaches, px. */
  readonly min = input(120);
  /** The largest size a drag or a key reaches, px. */
  readonly max = input(600);
  /** The panel is folded away. */
  readonly collapsed = input(false, { transform: booleanAttribute });
  /** The panel can fold: by Enter, a double click, or a drag past half the minimum. */
  readonly collapsible = input(true, { transform: booleanAttribute });
  /** `end`: the panel is before the handle (a left dock, an upper section); `start`: after it. */
  readonly grow = input<'start' | 'end'>('end');
  /** The handle's accessible name, already translated ("Resize the left panel"). */
  readonly label = input('');
  /** The value as words, already translated ("260 pixels"). */
  readonly valueText = input<string | null>(null);
  /** `oxDockHandle` as an input, for a wrapper that passes its own content on. */
  readonly handleTemplate = input<TemplateRef<DockSplitterContext> | null>(null);

  /** The size the panel should have, or that it folds. Fires while a drag goes on. */
  readonly onChange = output<DockSplitterChange>();
  /** A drag ended or a key moved the handle: the moment to store the size. */
  readonly onCommit = output<void>();

  private readonly handle = contentChild(OxDockHandle);
  protected readonly ownHandle = computed(() => this.handleTemplate() ?? this.handle()?.template ?? null);
  protected readonly dragging = signal(false);
  protected readonly view = computed<DockSplitterView>(() => ({ axis: this.axis(), size: this.size(), collapsed: this.collapsed(), dragging: this.dragging() }));
  private readonly origin = signal(0);
  private readonly startSize = signal(0);

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  private readonly state = computed<DockSplitterState>(() => ({ axis: this.axis(), grow: this.grow(), size: this.size(), min: this.min(), max: this.max(), collapsible: this.collapsible() }));

  protected start(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dragging.set(true);
    this.origin.set(this.axis() === 'x' ? event.clientX : event.clientY);
    this.startSize.set(this.collapsed() ? 0 : this.size());
  }

  protected move(event: PointerEvent): void {
    if (!this.dragging()) return;
    const position = this.axis() === 'x' ? event.clientX : event.clientY;
    this.onChange.emit(dragChange(this.state(), this.startSize(), position - this.origin()));
  }

  protected end(event: PointerEvent): void {
    if (!this.dragging()) return;
    this.dragging.set(false);
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId);
    this.onCommit.emit();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      this.toggle();
      return;
    }
    const change = keyChange(this.state(), event.key, event.shiftKey);
    if (!change) return;
    event.preventDefault();
    this.onChange.emit(change);
    this.onCommit.emit();
  }

  /** Folds a collapsible panel, or opens it. */
  toggle(): void {
    if (!this.collapsible()) return;
    this.onChange.emit({ size: this.size(), collapsed: !this.collapsed() });
    this.onCommit.emit();
  }
}
