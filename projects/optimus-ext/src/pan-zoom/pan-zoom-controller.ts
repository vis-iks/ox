import { DestroyRef, type TemplateRef, computed, signal, type WritableSignal, untracked } from '@angular/core';
import {
  type Bounds,
  DEFAULT_ZOOM_LIMITS,
  IDENTITY,
  type Point,
  type Size,
  type Viewport,
  ZOOM_STEP,
  type ZoomLimits,
  centerOn,
  fitBounds,
  panBy,
  panByKey,
  pinchView,
  revealBounds,
  wheelFactor,
  zoomAt,
  zoomCentered,
} from './pan-zoom-model';

/** Movement under this many pixels is a click, not a drag. */
const DRAG_THRESHOLD = 4;

/**
 * The pan and zoom state of one surface and its pointer, wheel, pinch and key handling. `ox-pan-zoom`
 * owns one and wires its events to it; a host that draws its own world (an SVG, a canvas) can create
 * one, give it to the component (`controller`) and read `view()`. Until the viewer moves the view it
 * refits the content on every resize (`touched`).
 */
export class PanZoomController {
  /** Where the world is on the surface. */
  readonly view = signal<Viewport>(IDENTITY);
  /** The surface's size in pixels. */
  readonly size = signal<Size>({ width: 0, height: 0 });
  /** The viewer moved or zoomed; stop refitting on resize. */
  readonly touched = signal(false);
  /** A pan drag is under way (for the grabbing cursor). */
  readonly panning = signal(false);

  /** Extra controls parts add to the toolbar (the minimap's show/hide button): see `addControl`. */
  readonly extraControls = signal<readonly TemplateRef<unknown>[]>([]);

  /** The CSS `transform` that draws the world layer. */
  readonly transform = computed(() => {
    const { x, y, k } = this.view();
    return `translate(${x}px, ${y}px) scale(${k})`;
  });

  readonly limits: WritableSignal<ZoomLimits>;
  readonly readableZoom: WritableSignal<number>;
  private readonly content = signal<Bounds | null>(null);
  private readonly drag = signal<{ id: number; start: Point; origin: Viewport; readonly moved: boolean } | null>(null);
  private readonly fingers = new Map<number, Point>();
  private readonly pinch = signal<{ from: readonly [Point, Point]; origin: Viewport } | null>(null);
  private readonly observer = signal<ResizeObserver | null>(null);

  /**
   * @param limits the zoom range of the buttons, wheel and Fit.
   * @param readableZoom the smallest zoom the automatic fit (first paint, resize) goes to: a big
   *   graph in a small canvas starts readable at its beginning instead of as a speck.
   */
  constructor(
    limits: ZoomLimits = DEFAULT_ZOOM_LIMITS,
    readableZoom = 0.6,
  ) {
    this.limits = signal(limits);
    this.readableZoom = signal(readableZoom);
  }

  /** Put a template into the toolbar, after the zoom buttons; returns what removes it again. */
  addControl(template: TemplateRef<unknown>): () => void {
    this.extraControls.update((list) => [...list, template]);
    return () => this.extraControls.update((list) => list.filter((item) => item !== template));
  }

  /** Track `element`'s size; refits while untouched. Disconnects with `destroyRef`. */
  observe(element: HTMLElement, destroyRef: DestroyRef): void {
    untracked(this.observer)?.disconnect();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      this.size.set({ width, height });
      const content = this.content();
      if (!this.touched() && content) this.view.set(this.autoFit(content));
    });
    this.observer.set(observer);
    observer.observe(element);
    destroyRef.onDestroy(() => this.observer()?.disconnect());
  }

  /** New content (a fresh layout): fit it unless the viewer has moved the view. */
  setContent(bounds: Bounds, refit = false): void {
    this.content.set(bounds);
    if (refit) this.touched.set(false);
    if (!this.touched()) this.view.set(this.autoFit(bounds));
  }

  /** Zoom by `factor` (2 doubles it) keeping the screen point `at` still; the surface's centre by default. */
  zoomBy(factor: number, at?: Point): void {
    const size = this.size();
    this.move(zoomAt(this.view(), factor, at ?? { x: size.width / 2, y: size.height / 2 }, this.limits()));
  }

  /** One step in, about the surface's centre. */
  zoomIn(): void {
    this.move(zoomCentered(this.view(), ZOOM_STEP, this.size(), this.limits()));
  }

  /** One step out, about the surface's centre. */
  zoomOut(): void {
    this.move(zoomCentered(this.view(), 1 / ZOOM_STEP, this.size(), this.limits()));
  }

  /** Fit all content and resume refitting on resize. */
  fit(): void {
    this.touched.set(false);
    const content = this.content();
    if (content) this.view.set(fitBounds(content, this.size(), 24, { min: this.limits().min, max: 1 }));
  }

  /** 100 %, centred on the content. */
  reset(): void {
    const c = this.content();
    const centre = c ? { x: c.x + c.width / 2, y: c.y + c.height / 2 } : { x: 0, y: 0 };
    this.move(centerOn({ x: 0, y: 0, k: 1 }, centre, this.size()));
  }

  /** Put a world point at the surface's centre. */
  centerOn(point: Point): void {
    this.move(centerOn(this.view(), point, this.size()));
  }

  /** Keep a world rectangle (the focused node) on screen. */
  reveal(rect: Bounds): void {
    const next = revealBounds(this.view(), rect, this.size());
    if (next !== this.view()) this.move(next);
  }

  /** Zoom about the pointer: a wheel turn over `surface`. */
  onWheel(event: WheelEvent, surface: HTMLElement): void {
    event.preventDefault();
    const box = surface.getBoundingClientRect();
    this.move(zoomAt(this.view(), wheelFactor(event.deltaY), { x: event.clientX - box.left, y: event.clientY - box.top }, this.limits()));
  }

  /** The screen point of a pointer event, relative to `surface`. */
  pointOf(event: { clientX: number; clientY: number }, surface: HTMLElement): Point {
    const box = surface.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  /** The world point under a pointer event on `surface`. */
  toWorld(event: { clientX: number; clientY: number }, surface: HTMLElement): Point {
    const at = this.pointOf(event, surface);
    const view = this.view();
    return { x: (at.x - view.x) / view.k, y: (at.y - view.y) / view.k };
  }

  /** Start a pan from a press on the surface's background; a second finger turns it into a pinch. */
  onPointerDown(event: PointerEvent, surface?: HTMLElement): void {
    if (event.pointerType === 'touch' || event.pointerType === 'pen') {
      this.fingers.set(event.pointerId, surface ? this.pointOf(event, surface) : { x: event.clientX, y: event.clientY });
      if (this.fingers.size === 2) {
        const [a, b] = [...this.fingers.values()];
        this.pinch.set({ from: [a, b], origin: this.view() });
        this.drag.set(null);
        this.panning.set(false);
        return;
      }
    }
    if (event.button !== 0) return;
    this.drag.set({ id: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: this.view(), moved: false });
  }

  /** Pan (one pointer past the drag threshold) or pinch (two fingers). */
  onPointerMove(event: PointerEvent, surface?: HTMLElement): void {
    if (this.fingers.has(event.pointerId)) {
      this.fingers.set(event.pointerId, surface ? this.pointOf(event, surface) : { x: event.clientX, y: event.clientY });
      const pinch = this.pinch();
      if (pinch && this.fingers.size === 2) {
        const [a, b] = [...this.fingers.values()];
        this.panning.set(true);
        this.move(pinchView(pinch.origin, pinch.from, [a, b], this.limits()));
        return;
      }
    }
    const drag = this.drag();
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.start.x;
    const dy = event.clientY - drag.start.y;
    if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      this.drag.set({ ...drag, moved: true });
      this.panning.set(true);
      (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
    }
    this.move(panBy(drag.origin, dx, dy));
  }

  /** End the gesture; true when it was a drag or a pinch (so the click that follows is not a selection). */
  onPointerUp(event: PointerEvent): boolean {
    const pinched = this.pinch() !== null && this.fingers.has(event.pointerId);
    this.fingers.delete(event.pointerId);
    if (pinched) {
      if (this.fingers.size < 2) this.pinch.set(null);
      this.drag.set(null);
      this.panning.set(false);
      return true;
    }
    const drag = this.drag();
    if (!drag || drag.id !== event.pointerId) return false;
    this.drag.set(null);
    this.panning.set(false);
    return drag.moved;
  }

  /**
   * `+`, `-`, `0` (100 %) and `F` (fit) on the focused surface; with `arrows` also the arrow keys,
   * which pan. True when handled.
   */
  onKey(event: KeyboardEvent, arrows = false): boolean {
    if (event.ctrlKey || event.metaKey || event.altKey) return false;
    if (arrows) {
      const panned = panByKey(this.view(), event.key, event.shiftKey ? 240 : 48);
      if (panned) {
        this.move(panned);
        return true;
      }
    }
    switch (event.key) {
      case '+':
      case '=':
        this.zoomIn();
        return true;
      case '-':
        this.zoomOut();
        return true;
      case '0':
        this.reset();
        return true;
      case 'f':
      case 'F':
        this.fit();
        return true;
      default:
        return false;
    }
  }

  private autoFit(bounds: Bounds): Viewport {
    return fitBounds(bounds, this.size(), 24, { min: Math.max(this.limits().min, this.readableZoom()), max: 1 });
  }

  private move(view: Viewport): void {
    this.touched.set(true);
    this.view.set(view);
  }
}
