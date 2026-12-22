import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { type MinimapItem, OxPanZoom, PanZoomController } from 'optimus-ext/pan-zoom';
import { map } from 'rxjs';
import { type ForcePoint, type GraphLayoutKind, layoutCircular, layoutForces, layoutLayers } from './force-graph-layout';
import {
  type ArrowKey,
  FORCE_GRAPH_COLORS,
  type ForceGraphHighlight,
  type ForceGraphLink,
  type ForceGraphNode,
  type ForceGroup,
  NODE_DRAG_THRESHOLD,
  NODE_RADIUS,
  contentBounds,
  groupsOf,
  linkShapes,
  nearestNode,
  nodeRadius,
  shortCaption,
} from './force-graph-model';
import { ForceGraphStyle } from './force-graph-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ForceGraphPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  state?: Record<string, unknown>;
  legend?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  group?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
  count?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
  canvas?: Record<string, unknown>;
  svg?: Record<string, unknown>;
  arrow?: Record<string, unknown>;
  link?: Record<string, unknown>;
  linkHit?: Record<string, unknown>;
  linkLine?: Record<string, unknown>;
  linkLabel?: Record<string, unknown>;
  node?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  pin?: Record<string, unknown>;
  caption?: Record<string, unknown>;
}

/**
 * The texts it shows, top-level keys of Optimus's `translation`: `empty` (no nodes), `summary`
 * (`{nodes}`, `{links}`) and `hidden` (`{count}`). The spoken ones are under `translation.aria`:
 * `label` of the drawing, `legend` of the group buttons and `toggleGroup` (`{group}`, `{count}`).
 */
export const FORCE_GRAPH_TRANSLATION_KEYS = {
  empty: 'oxForceGraphEmpty',
  summary: 'oxForceGraphSummary',
  hidden: 'oxForceGraphHidden',
  label: 'oxForceGraphLabel',
  legend: 'oxForceGraphLegend',
  toggleGroup: 'oxForceGraphToggleGroup',
} as const;

type TextKey = keyof typeof FORCE_GRAPH_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  empty: 'Nothing to draw.',
  summary: '{nodes} nodes · {links} relationships',
  hidden: '{count} hidden',
  label: 'Graph',
  legend: 'Groups in the drawing; press one to show or hide its nodes',
  toggleGroup: '{group}, {count} nodes: show or hide',
};

/** What is spoken only: the rest is shown. */
const SPOKEN: readonly TextKey[] = ['label', 'legend', 'toggleGroup'];

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** A node with everything a design needs to draw it. */
export interface ForceNodeView {
  readonly node: ForceGraphNode;
  /** Where its centre is, in the drawing's coordinates (the slot is drawn already moved there). */
  readonly x: number;
  readonly y: number;
  /** A CSS colour: its group's. */
  readonly tone: string;
  /** The radius, from the node's `size`. */
  readonly radius: number;
  /** The caption, cut to fit. */
  readonly caption: string;
  readonly selected: boolean;
  /** On the highlighted path. */
  readonly active: boolean;
  /** Off the highlighted path, so drawn faint. */
  readonly dimmed: boolean;
  /** The viewer pinned it in place. */
  readonly pinned: boolean;
}
/** What the node's template gets. */
export interface ForceNodeContext {
  readonly $implicit: ForceNodeView;
}

/**
 * Draws a node, in place of the circle, its icon, the pin mark and the caption. Its content is SVG
 * around the node's centre (0, 0), so write the elements with the `svg:` prefix
 * (`<svg:circle r="12" />`). The node keeps its element, role, focus, keys and drag.
 */
@Directive({ selector: 'ng-template[oxForceGraphNode]' })
export class OxForceGraphNode {
  readonly template = inject<TemplateRef<ForceNodeContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxForceGraphNode, context: unknown): context is ForceNodeContext {
    void context;
    return true;
  }
}

/** What the group template gets: the group of the legend. */
export interface ForceGroupContext {
  readonly $implicit: ForceGroup;
}

/** Draws what is inside a legend button, in place of the swatch, the name and the count. The button keeps its name and its state. */
@Directive({ selector: 'ng-template[oxForceGraphGroup]' })
export class OxForceGraphGroup {
  readonly template = inject<TemplateRef<ForceGroupContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxForceGraphGroup, context: unknown): context is ForceGroupContext {
    void context;
    return true;
  }
}

/** What the overview template gets: the state to drive the view with and one rectangle per node. */
export interface ForceOverviewContext {
  readonly $implicit: PanZoomController;
  /** One rectangle per node in the drawing's coordinates, in its group's colour. */
  readonly items: readonly MinimapItem[];
}

/**
 * Draws an overview above the zoom buttons: `<ox-pan-zoom-minimap [panZoom]="pz" [items]="items" />`
 * (`optimus-ext/pan-zoom-minimap`). Without it there is none.
 */
@Directive({ selector: 'ng-template[oxForceGraphOverview]' })
export class OxForceGraphOverview {
  readonly template = inject<TemplateRef<ForceOverviewContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxForceGraphOverview, context: unknown): context is ForceOverviewContext {
    void context;
    return true;
  }
}

/**
 * Draws the whole body, in place of the legend and the drawing: a loading line, an error, a hint
 * when there is nothing to show. Shown when it is given, whatever the nodes are; without it an
 * empty graph says so in a line of text.
 */
@Directive({ selector: 'ng-template[oxForceGraphState]' })
export class OxForceGraphState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxForceGraphState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

interface DrawnLink {
  readonly link: ForceGraphLink;
  readonly d: string;
  readonly at: ForcePoint;
  readonly state: 'on' | 'dim' | null;
}

const FORCE_GRAPH_INSTANCE = new InjectionToken<OxForceGraph>('FORCE_GRAPH_INSTANCE');

/**
 * A force-directed property graph: nodes laid out by forces (settled at once, nothing keeps
 * moving), coloured by group with a legend that shows or hides each group, captions under the
 * nodes, typed and directed links (parallel ones curve apart), pan, zoom and fit from
 * `ox-pan-zoom`. Drag a node to move and pin it; double-click (or `E`) asks to expand it; a
 * highlight (a path) dims the rest. The host owns the data, the selection, the pins and which
 * groups are hidden; this draws them and reports what the viewer asked for.
 *
 * Keyboard: Tab into the drawing, arrow keys move to the nearest node that way, Enter selects, `E`
 * expands, `P` pins or unpins, `H` hides, Escape clears; `+` `-` `0` `F` zoom.
 *
 * ```html
 * <ox-force-graph [nodes]="nodes" [links]="links" [selectedId]="selected()" (onSelect)="selected.set($event)">
 *   <ng-template oxForceGraphNode let-node><svg:circle [attr.r]="node.radius" /></ng-template>
 * </ox-force-graph>
 * ```
 */
@Component({
  selector: 'ox-force-graph',
  imports: [Bind, NgTemplateOutlet, OxPanZoom],
  template: `
    @if (ownState(); as state) {
      <ng-container [ngTemplateOutlet]="state" />
    } @else if (nodes().length === 0) {
      <p [class]="cx('state')" [pBind]="ptm('state')">{{ texts().empty }}</p>
    } @else {
      @if (legend()) {
        <div [class]="cx('legend')" [pBind]="ptm('legend')" role="group" [attr.aria-label]="texts().legend">
          <span [class]="cx('summary')" [pBind]="ptm('summary')">{{ summaryText() }}</span>
          @for (entry of groups(); track entry.group) {
            <button
              type="button"
              [class]="cx('group', { off: entry.hidden })"
              [pBind]="ptm('group')"
              [style.--ox-force-graph-tone]="entry.tone"
              [attr.aria-pressed]="!entry.hidden"
              [attr.aria-label]="groupLabel(entry)"
              (click)="toggleGroup(entry.group)"
            >
              @if (ownGroup(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: entry }" />
              } @else {
                <span [class]="cx('swatch')" [pBind]="ptm('swatch')" aria-hidden="true"></span>{{ entry.group }} <span [class]="cx('count')" [pBind]="ptm('count')">{{ entry.count }}</span>
              }
            </button>
          }
          @if (hiddenCount() > 0) {
            <span [class]="cx('hidden')" [pBind]="ptm('hidden')">{{ hiddenText() }}</span>
          }
        </div>
      }
      <ng-template #overview let-pz>
        @if (ownOverview(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: pz, items: minimapItems() }" />
        }
      </ng-template>
      <!-- custom-visual: a force-directed property graph on a pannable, zoomable canvas; no Optimus control draws one -->
      <ox-pan-zoom
        [class]="cx('canvas')"
        [pt]="{ root: ptm('canvas') }"
        [panZoom]="panZoom"
        [minZoom]="minZoom()"
        [maxZoom]="maxZoom()"
        [readableZoom]="0.5"
        [panIgnore]="'.ox-force-graph-node, .ox-force-graph-link'"
        [overviewTemplate]="ownOverview() ? overview : null"
        (onSurfaceClick)="onBackgroundClick()"
        (pointermove)="onCanvasMove($event)"
        (pointerup)="onCanvasUp($event)"
        (pointercancel)="onCanvasUp($event)"
      >
        <svg [class]="cx('svg')" [pBind]="ptm('svg')" [attr.aria-label]="label()" role="group">
          <defs>
            <marker [attr.id]="uid + '-arrow'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path [class]="cx('arrow')" [pBind]="ptm('arrow')" d="M0,0 L10,5 L0,10 z" />
            </marker>
            <marker [attr.id]="uid + '-arrow-on'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path [class]="cx('arrow', { active: true })" [pBind]="ptm('arrow')" d="M0,0 L10,5 L0,10 z" />
            </marker>
          </defs>
          @for (drawn of drawnLinks(); track drawn.link.id) {
            <g
              [class]="cx('link', { active: drawn.state === 'on' || drawn.link.id === selectedId(), dim: drawn.state === 'dim' })"
              [pBind]="ptm('link')"
              (click)="onLinkClick($event, drawn.link.id)"
            >
              <path [class]="cx('linkHit')" [pBind]="ptm('linkHit')" [attr.d]="drawn.d" />
              <path
                [class]="cx('linkLine')"
                [pBind]="ptm('linkLine')"
                [attr.d]="drawn.d"
                [attr.marker-end]="'url(#' + uid + (drawn.state === 'on' || drawn.link.id === selectedId() ? '-arrow-on' : '-arrow') + ')'"
              />
              @if (showLinkLabels()) {
                <text [class]="cx('linkLabel')" [pBind]="ptm('linkLabel')" [attr.x]="drawn.at.x" [attr.y]="drawn.at.y">{{ drawn.link.label }}</text>
              }
            </g>
          }
          <g role="listbox" [attr.aria-label]="label()">
            @for (view of nodeViews(); track view.node.id) {
              <g
                [class]="cx('node', { selected: view.selected, active: view.active, dim: view.dimmed })"
                [pBind]="ptm('node')"
                role="option"
                [attr.data-node-id]="view.node.id"
                [attr.transform]="'translate(' + view.x + ' ' + view.y + ')'"
                [style.--ox-force-graph-tone]="view.tone"
                [attr.aria-selected]="view.selected"
                [attr.aria-label]="view.node.group + ': ' + view.node.caption + (view.node.detail ? ', ' + view.node.detail : '')"
                [attr.tabindex]="tabStop() === view.node.id ? 0 : -1"
                (pointerdown)="onNodeDown($event, view.node.id)"
                (dblclick)="onExpand.emit(view.node.id)"
                (keydown)="onNodeKey($event, view.node.id)"
              >
                @if (ownNode(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                } @else {
                  <circle [class]="cx('dot')" [pBind]="ptm('dot')" [attr.r]="view.radius" />
                  @if (view.node.iconPath) {
                    <path [class]="cx('icon')" [pBind]="ptm('icon')" [attr.d]="view.node.iconPath" [attr.transform]="'scale(' + view.radius / baseRadius + ') translate(-9 -9) scale(0.75)'" aria-hidden="true" />
                  }
                  @if (view.pinned) {
                    <circle [class]="cx('pin')" [pBind]="ptm('pin')" [attr.cx]="view.radius * 0.72" [attr.cy]="-view.radius * 0.72" r="4" />
                  }
                  <text [class]="cx('caption')" [pBind]="ptm('caption')" [attr.y]="view.radius + 13">{{ view.caption }}</text>
                }
              </g>
            }
          </g>
        </svg>
      </ox-pan-zoom>
    }
  `,
  providers: [ForceGraphStyle, { provide: FORCE_GRAPH_INSTANCE, useExisting: OxForceGraph }, { provide: PARENT_INSTANCE, useExisting: OxForceGraph }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxForceGraph extends BaseComponent<ForceGraphPassThrough> {
  componentName = 'OxForceGraph';
  $pcOxForceGraph: OxForceGraph | undefined = inject(FORCE_GRAPH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ForceGraphStyle);

  /** The nodes. Empty shows the state (a line of text, or `oxForceGraphState`). */
  readonly nodes = input<readonly ForceGraphNode[]>([]);
  /** The links between them, by node id. */
  readonly links = input<readonly ForceGraphLink[]>([]);
  /** The accessible name of the drawing (already translated); the one from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** A node's or a link's id. */
  readonly selectedId = input<string | null>(null);
  /** A path to emphasise; the rest is dimmed while it is set. */
  readonly highlight = input<ForceGraphHighlight | null>(null);
  /** The nodes the viewer pinned: they keep their place when the layout settles again. */
  readonly pinned = input<readonly string[]>([]);
  /** The groups whose nodes are not drawn. */
  readonly hiddenGroups = input<readonly string[]>([]);
  /** Groups in colour order (stable colours across results); the others follow in order of appearance. */
  readonly groupOrder = input<readonly string[]>([]);
  /** CSS colours for the groups, in order; they encode data (a node's group), so keep them apart. */
  readonly groupColors = input<readonly string[]>(FORCE_GRAPH_COLORS);
  /** How nodes are arranged: forces (the default), a circle, or layers from the most connected node. */
  readonly layout = input<GraphLayoutKind>('force');
  /** The node a `hierarchical` layout starts from (the most connected one when omitted). */
  readonly rootNode = input<string | null>(null);
  /** Where pinned nodes sit, restored when the host brings a saved view back. */
  readonly pinnedPositions = input<Readonly<Record<string, ForcePoint>>>({});
  /** The legend of groups above the drawing. */
  readonly legend = input(true, { transform: booleanAttribute });
  /** The smallest scale: 0.1 is 10 %. */
  readonly minZoom = input(0.1);
  /** The largest scale: 3 is 300 %. */
  readonly maxZoom = input(3);
  /** `oxForceGraphNode` as an input, for a wrapper that passes its own content on. */
  readonly nodeTemplate = input<TemplateRef<ForceNodeContext> | null>(null);
  /** `oxForceGraphGroup` as an input, for a wrapper that passes its own content on. */
  readonly groupTemplate = input<TemplateRef<ForceGroupContext> | null>(null);
  /** `oxForceGraphOverview` as an input, for a wrapper that passes its own content on. */
  readonly overviewTemplate = input<TemplateRef<ForceOverviewContext> | null>(null);
  /** `oxForceGraphState` as an input, for a wrapper that passes its own content on. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);

  /** The viewer picked a node or a link, or cleared the selection (`null`): set `selectedId` to follow. */
  readonly onSelect = output<string | null>();
  /** The viewer asked to expand a node (double-click, `E`): load its neighbours. */
  readonly onExpand = output<string>();
  /** The viewer asked to hide a node (`H`). */
  readonly onHide = output<string>();
  /** The pinned nodes changed (a drag, `P`): set `pinned` to follow. */
  readonly onPinChange = output<readonly string[]>();
  /** The positions of the pinned nodes after a drag or a pin, for a host that saves them. */
  readonly onPinnedPositionsChange = output<Readonly<Record<string, ForcePoint>>>();
  /** The viewer showed or hid a group in the legend: set `hiddenGroups` to follow. */
  readonly onHiddenGroupsChange = output<readonly string[]>();

  private readonly nodeSlot = contentChild(OxForceGraphNode);
  private readonly groupSlot = contentChild(OxForceGraphGroup);
  private readonly overviewSlot = contentChild(OxForceGraphOverview);
  private readonly stateSlot = contentChild(OxForceGraphState);
  protected readonly ownNode = computed(() => this.nodeTemplate() ?? this.nodeSlot()?.template ?? null);
  protected readonly ownGroup = computed(() => this.groupTemplate() ?? this.groupSlot()?.template ?? null);
  protected readonly ownOverview = computed(() => this.overviewTemplate() ?? this.overviewSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** The pan and zoom state: read `view()` or call `fit()` from your own controls. */
  readonly panZoom = new PanZoomController({ min: 0.1, max: 3 }, 0.5);
  protected readonly baseRadius = NODE_RADIUS;
  protected readonly uid = `ox-fg-${Math.round(Math.random() * 1e9).toString(36)}`;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly canvas = viewChild(OxPanZoom);

  protected readonly positions = signal<ReadonlyMap<string, ForcePoint>>(new Map());
  private readonly focusedId = signal<string | null>(null);
  private lastLayout: GraphLayoutKind = 'force';
  private drag: { id: string; pointer: number; start: ForcePoint; origin: ForcePoint; moved: boolean } | null = null;

  protected readonly groups = computed(() => groupsOf(this.nodes(), this.groupOrder(), this.hiddenGroups(), this.groupColors()));
  private readonly toneOf = computed(() => new Map(this.groups().map((entry) => [entry.group, entry.tone])));

  private readonly visibleNodes = computed(() => {
    const hidden = new Set(this.hiddenGroups());
    return this.nodes().filter((node) => !hidden.has(node.group));
  });

  private readonly visibleLinks = computed(() => {
    const ids = new Set(this.visibleNodes().map((node) => node.id));
    return this.links().filter((link) => ids.has(link.source) && ids.has(link.target));
  });

  /** The visible nodes that have a position, with their words and state resolved: what a node template gets. */
  protected readonly nodeViews = computed<readonly ForceNodeView[]>(() => {
    const at = this.positions();
    const tones = this.toneOf();
    const highlight = this.highlight();
    const on = highlight ? new Set(highlight.nodes) : null;
    const selected = this.selectedId();
    const pinned = new Set(this.pinned());
    const out: ForceNodeView[] = [];
    for (const node of this.visibleNodes()) {
      const point = at.get(node.id);
      if (!point) continue;
      out.push({
        node,
        x: point.x,
        y: point.y,
        tone: tones.get(node.group) ?? 'var(--p-text-muted-color)',
        radius: nodeRadius(node),
        caption: shortCaption(node.caption),
        selected: node.id === selected,
        active: !!on && on.has(node.id),
        dimmed: !!on && !on.has(node.id),
        pinned: pinned.has(node.id),
      });
    }
    return out;
  });

  protected readonly drawnLinks = computed<readonly DrawnLink[]>(() => {
    const highlight = this.highlight();
    const on = highlight ? new Set(highlight.links) : null;
    const links = this.visibleLinks();
    const shapes = linkShapes(links, this.positions());
    const out: DrawnLink[] = [];
    for (const link of links) {
      const shape = shapes.get(link.id);
      if (shape) out.push({ link, ...shape, state: on ? (on.has(link.id) ? 'on' : 'dim') : null });
    }
    return out;
  });

  protected readonly showLinkLabels = computed(() => this.panZoom.view().k >= 0.55 && this.drawnLinks().length <= 400);
  private readonly pinnedSet = computed(() => new Set(this.pinned()));
  protected readonly hiddenCount = computed(() => this.nodes().length - this.visibleNodes().length);
  protected readonly label = computed(() => this.ariaLabel() ?? this.texts().label);
  protected readonly summaryText = computed(() => fill(this.texts().summary, { nodes: this.nodeViews().length, links: this.drawnLinks().length }));
  protected readonly hiddenText = computed(() => fill(this.texts().hidden, { count: this.hiddenCount() }));

  /** One rectangle per drawn node, for an overview. */
  protected readonly minimapItems = computed<readonly MinimapItem[]>(() =>
    this.nodeViews().map(({ node, x, y, tone }) => ({ id: node.id, x: x - NODE_RADIUS, y: y - NODE_RADIUS, width: NODE_RADIUS * 2, height: NODE_RADIUS * 2, tone })),
  );

  protected readonly tabStop = computed(() => {
    const ids = this.nodeViews().map((view) => view.node.id);
    const focused = this.focusedId();
    if (focused && ids.includes(focused)) return focused;
    const selected = this.selectedId();
    if (selected && ids.includes(selected)) return selected;
    return ids[0] ?? null;
  });

  constructor() {
    super();
    effect(() => {
      const nodes = this.nodes();
      const links = this.links();
      const layout = this.layout();
      this.rootNode();
      untracked(() => this.relayout(nodes, links, layout));
    });
  }

  private relayout(nodes: readonly ForceGraphNode[], links: readonly ForceGraphLink[], layout: GraphLayoutKind): void {
    const previous = new Map(this.positions());
    for (const [id, point] of Object.entries(this.pinnedPositions())) if (!previous.has(id)) previous.set(id, point);
    const ids = nodes.map((node) => node.id);
    const kept = ids.filter((id) => previous.has(id)).length;
    const fresh = kept === 0 || layout !== this.lastLayout;
    this.lastLayout = layout;
    if (layout !== 'force') {
      const groupOf = (id: string): string => nodes.find((node) => node.id === id)?.group ?? '';
      const placed = layout === 'circular' ? layoutCircular([...ids].sort((a, b) => groupOf(a).localeCompare(groupOf(b)))) : layoutLayers(ids, links, this.rootNode() ?? undefined);
      this.positions.set(placed);
      this.updateContent(true);
      return;
    }
    const positions = layoutForces({
      ids,
      links,
      previous,
      pinned: new Set(this.pinned()),
      energy: fresh ? 1 : kept === ids.length ? 0 : 0.45,
    });
    this.positions.set(positions);
    this.updateContent(fresh);
  }

  private updateContent(refit: boolean): void {
    const bounds = contentBounds(this.positions().values());
    if (bounds) this.panZoom.setContent(bounds, refit);
  }

  // ── Legend ───────────────────────────────────────────────────────────────────────────────────

  protected groupLabel(entry: ForceGroup): string {
    return fill(this.texts().toggleGroup, { group: entry.group, count: entry.count });
  }

  protected toggleGroup(group: string): void {
    const hidden = new Set(this.hiddenGroups());
    if (hidden.has(group)) hidden.delete(group);
    else hidden.add(group);
    this.onHiddenGroupsChange.emit([...hidden]);
  }

  // ── Pointer ──────────────────────────────────────────────────────────────────────────────────

  protected onCanvasMove(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    const k = this.panZoom.view().k;
    const dx = (event.clientX - drag.start.x) / k;
    const dy = (event.clientY - drag.start.y) / k;
    if (!drag.moved && Math.hypot(dx * k, dy * k) < NODE_DRAG_THRESHOLD) return;
    if (!drag.moved) (event.currentTarget as Element | null)?.setPointerCapture?.(event.pointerId);
    drag.moved = true;
    this.positions.update((at) => new Map(at).set(drag.id, { x: drag.origin.x + dx, y: drag.origin.y + dy }));
  }

  protected onCanvasUp(event: PointerEvent): void {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    this.drag = null;
    if (drag.moved) {
      if (!this.pinnedSet().has(drag.id)) this.onPinChange.emit([...this.pinned(), drag.id]);
      this.emitPinnedPositions([...new Set([...this.pinned(), drag.id])]);
      this.updateContent(false);
    } else if (event.type === 'pointerup') {
      this.select(drag.id);
    }
  }

  protected onBackgroundClick(): void {
    if (this.selectedId()) this.select(null);
  }

  protected onNodeDown(event: PointerEvent, id: string): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    const origin = this.positions().get(id);
    if (!origin) return;
    this.drag = { id, pointer: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin, moved: false };
  }

  protected onLinkClick(event: MouseEvent, id: string): void {
    event.stopPropagation();
    this.select(id);
  }

  protected select(id: string | null): void {
    if (id) this.focusedId.set(id);
    this.onSelect.emit(id);
  }

  /** Pin a node where it is, or let it go: the same as the viewer's `P`. */
  togglePin(id: string): void {
    const next = this.pinnedSet().has(id) ? this.pinned().filter((item) => item !== id) : [...this.pinned(), id];
    this.onPinChange.emit(next);
    this.emitPinnedPositions(next);
  }

  private emitPinnedPositions(ids: readonly string[]): void {
    const at = this.positions();
    const out: Record<string, ForcePoint> = {};
    for (const id of ids) {
      const point = at.get(id);
      if (point) out[id] = { x: point.x, y: point.y };
    }
    this.onPinnedPositionsChange.emit(out);
  }

  // ── Keyboard ─────────────────────────────────────────────────────────────────────────────────

  protected onNodeKey(event: KeyboardEvent, id: string): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown':
      case 'ArrowLeft':
      case 'ArrowRight': {
        event.preventDefault();
        const from = this.positions().get(id);
        const next = from && nearestNode(from, event.key as ArrowKey, this.nodeViews().map((view) => view.node.id), this.positions(), id);
        if (next) this.focusNode(next);
        return;
      }
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.select(id);
        return;
      case 'e':
      case 'E':
        event.preventDefault();
        this.onExpand.emit(id);
        return;
      case 'p':
      case 'P':
        event.preventDefault();
        this.togglePin(id);
        return;
      case 'h':
      case 'H':
        event.preventDefault();
        this.onHide.emit(id);
        return;
      case 'Escape':
        if (this.selectedId()) {
          event.preventDefault();
          this.select(null);
        }
        return;
      // `+` `-` `0` `F` reach the surface, which zooms.
    }
  }

  private focusNode(id: string): void {
    this.focusedId.set(id);
    const point = this.positions().get(id);
    if (point) this.panZoom.reveal({ x: point.x - NODE_RADIUS, y: point.y - NODE_RADIUS, width: NODE_RADIUS * 2, height: NODE_RADIUS * 2 + 16 });
    this.element.querySelector<SVGElement>(`[data-node-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[FORCE_GRAPH_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
