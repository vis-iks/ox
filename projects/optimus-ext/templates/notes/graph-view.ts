import { Component, DestroyRef, ElementRef, computed, effect, inject, input, output, signal, untracked, viewChild } from '@angular/core';
import { OxPanZoom, PanZoomController } from 'optimus-ext/pan-zoom';
import { type Body, type Forces, settle, startBodies, step } from './force';
import { type Dot, type Graph, radiusOf } from './graph-model';

interface Shown { readonly dot: Dot; readonly body: Body; readonly color: string }

/**
 * Draws a graph as dots and lines that find their own place. Drag a dot, press it to open what it stands for, or go
 * through them with the arrow keys and Enter.
 */
@Component({
  selector: 'ox-notes-graph-view',
  imports: [OxPanZoom],
  template: `
    <ox-pan-zoom [panZoom]="view" [minZoom]="0.15" [maxZoom]="4" [readableZoom]="0.3" [controls]="controls()" panIgnore=".dot" (onSurfaceClick)="picked.set(null)">
      <svg #svg width="1" height="1" tabindex="0" role="application" [attr.aria-label]="label()" [attr.aria-activedescendant]="picked() ? idOf(picked()!) : null" aria-roledescription="graph" (keydown)="keys($event)" (blur)="picked.set(null)">
        @let now = frame();
        @let near = lit();
        <g class="lines" [class.dim]="near">
          @for (line of lines(); track line.id) { <line [attr.x1]="line.from.x" [attr.y1]="line.from.y" [attr.x2]="line.to.x" [attr.y2]="line.to.y" [class.lit]="line.from.id === light() || line.to.id === light()" /> }
        </g>
        @for (own of shown(); track own.dot.id) {
          <g class="dot {{ own.dot.kind }}" role="img" [id]="idOf(own.dot.id)" [attr.aria-label]="named(own.dot)" [class.dim]="near && !near.has(own.dot.id)" [class.lit]="own.dot.id === light()" [class.middle]="own.dot.id === middle()" [style.--dot]="own.color || null" [attr.transform]="now >= 0 ? 'translate(' + own.body.x + ' ' + own.body.y + ')' : null" (pointerdown)="grab($event, own.body)" (pointerenter)="over.set(own.dot.id)" (pointerleave)="over.set(null)">
            <circle [attr.r]="own.body.radius" />
            <text [attr.y]="own.body.radius + 11 / scale()" [style.font-size.px]="12 / scale()" [style.opacity]="opacity(own)">{{ own.dot.label }}</text>
          </g>
        }
      </svg>
    </ox-pan-zoom>
  `,
  styles: `
    :host { display: block; height: 100%; min-height: 0; }
    ox-pan-zoom { width: 100%; height: 100%; --p-oxpanzoom-background: transparent; }
    svg { display: block; overflow: visible; outline: 0 none; }
    line { stroke: var(--p-text-muted-color); stroke-opacity: 0.35; stroke-width: 1; vector-effect: non-scaling-stroke; transition: stroke-opacity var(--p-transition-duration); }
    .dim line { stroke-opacity: 0.1; }
    .lines line.lit { stroke: var(--p-primary-color); stroke-opacity: 0.8; }
    .dot { --dot: var(--p-text-muted-color); cursor: pointer; touch-action: none; }
    circle { fill: var(--dot); transition: opacity var(--p-transition-duration); }
    text { fill: var(--p-text-color); text-anchor: middle; dominant-baseline: middle; pointer-events: none; user-select: none; paint-order: stroke; stroke: var(--p-content-background); stroke-width: 0.2em; stroke-linejoin: round; transition: opacity var(--p-transition-duration); }
    .missing circle { fill: var(--p-content-background); stroke: var(--dot); stroke-width: 1.5; stroke-dasharray: 2 2; vector-effect: non-scaling-stroke; }
    .missing text { fill: var(--p-text-muted-color); }
    .tag circle { fill: none; stroke: var(--p-primary-color); stroke-width: 2; vector-effect: non-scaling-stroke; }
    .picture circle { opacity: 0.55; }
    .dim circle { opacity: 0.2; }
    .lit circle, .middle circle { stroke: var(--p-primary-color); stroke-width: 3; vector-effect: non-scaling-stroke; }
    .middle text, .lit text { font-weight: 600; }
    @media (prefers-reduced-motion: reduce) { line, circle, text { transition: none; } }
  `,
})
export class GraphView {
  readonly graph = input.required<Graph>();
  readonly colors = input<ReadonlyMap<string, string>>(new Map());
  readonly forces = input.required<Forces>();
  /** The note in the middle, drawn with a ring. */
  readonly middle = input<string | null>(null);
  readonly names = input(0.5);
  readonly controls = input(true);
  readonly label = input('Graph of the notes. Go through it with the arrow keys and open with Enter.');
  readonly onOpen = output<{ readonly dot: Dot; readonly event: MouseEvent | KeyboardEvent }>();

  readonly view = new PanZoomController();
  protected readonly svg = viewChild.required<ElementRef<SVGSVGElement>>('svg');
  private readonly bodies = signal<readonly Body[]>([]);
  /** Goes up for each picture of the movement. */
  protected readonly frame = signal(0);
  protected readonly over = signal<string | null>(null);
  /** The one that the keyboard is at. */
  protected readonly picked = signal<string | null>(null);
  protected readonly light = computed(() => this.over() ?? this.picked());
  protected readonly scale = computed(() => this.view.view().k);
  private readonly prefix = `ox-notes-dot-${Math.random().toString(36).slice(2, 7)}-`;
  private readonly heat = signal(0);
  private readonly request = signal(0);
  private readonly still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  protected readonly shown = computed<readonly Shown[]>(() => {
    const dots = new Map(this.graph().dots.map((dot) => [dot.id, dot]));
    return this.bodies().flatMap((body) => {
      const dot = dots.get(body.id);
      return dot ? [{ dot, body, color: this.colors().get(dot.id) ?? '' }] : [];
    });
  });
  private readonly pairs = computed(() => {
    const at = new Map(this.bodies().map(({ id }, index) => [id, index]));
    return this.graph().lines.flatMap(({ from, to }) => (at.has(from) && at.has(to) ? [[at.get(from)!, at.get(to)!] as const] : []));
  });
  protected readonly lines = computed(() => {
    // Read here, so the lines are drawn again with each picture.
    this.frame();
    return this.pairs().map(([from, to]) => ({ id: `${this.bodies()[from].id} ${this.bodies()[to].id}`, from: this.bodies()[from], to: this.bodies()[to] }));
  });
  /** The one with the light on it and all it is tied to. */
  protected readonly lit = computed(() => {
    const id = this.light();
    if (!id) return null;
    return new Set([id, ...this.graph().lines.flatMap(({ from, to }) => (from === id ? [to] : to === id ? [from] : []))]);
  });

  constructor() {
    effect(() => {
      const { dots } = this.graph();
      untracked(() => {
        const before = new Map(this.bodies().map((body) => [body.id, body]));
        const first = !before.size;
        this.bodies.set(startBodies(dots.map((dot) => ({ id: dot.id, radius: radiusOf(dot) })), before));
        if (first || this.still) {
          settle(this.bodies(), this.pairs(), this.forces());
          this.view.setContent(this.bounds());
          this.frame.update((at) => at + 1);
        } else this.warm(0.5);
      });
    });
    let started = false;
    effect(() => {
      this.forces();
      if (started) untracked(() => this.warm(0.8));
      started = true;
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.request()));
  }

  /** Lets the dots move for a while. */
  private warm(heat: number): void {
    this.heat.set(Math.max(this.heat(), heat));
    if (this.still) {
      settle(this.bodies(), this.pairs(), this.forces(), 120);
      this.heat.set(0);
      return this.frame.update((at) => at + 1);
    }
    if (this.request()) return;
    const next = () => {
      step(this.bodies(), this.pairs(), this.forces(), this.heat());
      this.frame.update((at) => at + 1);
      this.heat.update((own) => own * 0.985);
      const held = this.bodies().some((body) => body.held);
      if (held) this.heat.set(Math.max(this.heat(), 0.25));
      if (!held && !this.view.touched()) this.view.setContent(this.bounds());
      this.request.set(this.heat() > 0.02 ? requestAnimationFrame(next) : 0);
    };
    this.request.set(requestAnimationFrame(next));
  }
  private bounds(): { x: number; y: number; width: number; height: number } {
    const [xs, ys] = [this.bodies().map(({ x }) => x), this.bodies().map(({ y }) => y)];
    if (!xs.length) return { x: -100, y: -100, width: 200, height: 200 };
    const [x, y] = [Math.min(...xs) - 40, Math.min(...ys) - 20];
    return { x, y, width: Math.max(...xs) + 40 - x, height: Math.max(...ys) + 30 - y };
  }

  protected idOf(id: string): string {
    return this.prefix + id.replace(/\W/g, '-');
  }
  protected named({ label, kind, links }: Dot): string {
    return `${label}, ${kind === 'missing' ? 'not there yet, ' : ''}${links} ${links === 1 ? 'link' : 'links'}`;
  }
  /** The names that fit without lying on another one. The notes with the most links go first. */
  private readonly fitting = computed<ReadonlySet<string>>(() => {
    this.frame();
    const scale = this.scale();
    const taken: { left: number; right: number; y: number }[] = [];
    const order = [...this.shown()].sort((a, b) => Number(b.dot.id === this.middle()) - Number(a.dot.id === this.middle()) || b.body.radius - a.body.radius);
    return new Set(
      order.flatMap(({ dot, body }) => {
        const [x, y, half] = [body.x * scale, (body.y + body.radius) * scale + 11, dot.label.length * 3.4 + 4];
        if (taken.some((own) => x - half < own.right && x + half > own.left && Math.abs(y - own.y) < 15)) return [];
        taken.push({ left: x - half, right: x + half, y });
        return [dot.id];
      }),
    );
  });
  /** Names of notes with many links stay the longest while you zoom out. */
  protected opacity({ dot, body }: Shown): number {
    if (this.lit()?.has(dot.id) || dot.id === this.middle()) return 1;
    if (!this.fitting().has(dot.id)) return 0;
    if (this.lit()) return 0.15;
    const shown = this.scale() * (0.55 + body.radius / 12) - (1.05 - this.names());
    return Math.round(Math.min(1, Math.max(0, shown * 5)) * 100) / 100;
  }

  /** A dot goes where the pointer goes, and a press without moving opens it. */
  protected grab(event: PointerEvent, body: Body): void {
    if (event.button > 1) return;
    event.preventDefault();
    const element = event.currentTarget as Element;
    const start = { x: event.clientX, y: event.clientY, bodyX: body.x, bodyY: body.y };
    let moved = false;
    element.setPointerCapture(event.pointerId);
    const move = (now: PointerEvent) => {
      if (!moved && Math.hypot(now.clientX - start.x, now.clientY - start.y) < 4) return;
      moved = true;
      body.held = true;
      this.view.touched.set(true);
      body.x = start.bodyX + (now.clientX - start.x) / this.scale();
      body.y = start.bodyY + (now.clientY - start.y) / this.scale();
      if (this.still) this.frame.update((at) => at + 1);
      else this.warm(0.4);
    };
    const end = (now: PointerEvent) => {
      element.removeEventListener('pointermove', move as EventListener);
      element.removeEventListener('pointerup', end as EventListener);
      element.removeEventListener('pointercancel', end as EventListener);
      body.held = false;
      const dot = this.graph().dots.find(({ id }) => id === body.id);
      if (!moved && dot && now.type === 'pointerup') this.onOpen.emit({ dot, event: now });
    };
    element.addEventListener('pointermove', move as EventListener);
    element.addEventListener('pointerup', end as EventListener);
    element.addEventListener('pointercancel', end as EventListener);
  }

  protected keys(event: KeyboardEvent): void {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const now = this.bodies().find(({ id }) => id === this.picked());
    const dot = this.graph().dots.find(({ id }) => id === this.picked());
    if (event.key === 'Enter' && dot) this.onOpen.emit({ dot, event });
    else if (event.key === 'Escape' && dot) this.picked.set(null);
    else if (way && !event.altKey && !event.ctrlKey && !event.metaKey) {
      const next = now ? this.nearest(now, way) : (this.bodies().find(({ id }) => id === this.middle()) ?? [...this.bodies()].sort((a, b) => b.radius - a.radius)[0]);
      if (next) {
        this.picked.set(next.id);
        this.view.reveal({ x: next.x - 40, y: next.y - 30, width: 80, height: 60 });
      }
    } else return;
    event.preventDefault();
    event.stopPropagation();
  }
  /** The nearest dot in a direction, where straight ahead counts more than to the side. */
  private nearest(from: Body, [x, y]: readonly number[]): Body | undefined {
    const far = (body: Body) => {
      const ahead = (body.x - from.x) * x + (body.y - from.y) * y;
      const aside = Math.abs((body.x - from.x) * y) + Math.abs((body.y - from.y) * x);
      return ahead > 1 ? ahead + aside * 2 : Infinity;
    };
    return [...this.bodies()].filter((body) => far(body) < Infinity).sort((a, b) => far(a) - far(b))[0];
  }
}
