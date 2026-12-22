import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { MenuItem } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { type MinimapItem, OxPanZoom, PanZoomController, type Point, boundsOf, visibleWorld } from 'optimus-ext/pan-zoom';
import { map } from 'rxjs';
import {
  type ConnectRefusal,
  type EditorNode,
  NODE_HEIGHT,
  NODE_WIDTH,
  type NodeGraphModel,
  type NodeKind,
  type NodeSize,
  addNode,
  connect,
  connectRefusal,
  edgePath,
  freeSpot,
  iconClasses,
  inPort,
  moveNode,
  outPort,
  removeEdge,
  removeNode,
  validate,
} from './node-editor-model';
import { NodeEditorStyle } from './node-editor-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface NodeEditorPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  state?: Record<string, unknown>;
  toolbar?: Record<string, unknown>;
  title?: Record<string, unknown>;
  separator?: Record<string, unknown>;
  paletteItem?: Record<string, unknown>;
  canvas?: Record<string, unknown>;
  edges?: Record<string, unknown>;
  edge?: Record<string, unknown>;
  nodes?: Record<string, unknown>;
  node?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  label?: Record<string, unknown>;
  kind?: Record<string, unknown>;
  warn?: Record<string, unknown>;
  port?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  issues?: Record<string, unknown>;
  issue?: Record<string, unknown>;
  live?: Record<string, unknown>;
}

/**
 * The texts it shows, top-level keys of Optimus's `translation` (`{name}`, `{kind}`, `{from}`, `{to}`
 * and `{path}` are replaced): the toolbar's words, the hint on the palette buttons, the line over an
 * empty canvas, the problems list, the reasons a connection is refused and what is said after an
 * edit. The spoken ones are under `translation.aria`.
 */
export const NODE_EDITOR_TRANSLATION_KEYS = {
  add: 'oxNodeEditorAdd',
  addHint: 'oxNodeEditorAddHint',
  connect: 'oxNodeEditorConnect',
  connectHint: 'oxNodeEditorConnectHint',
  disconnect: 'oxNodeEditorDisconnect',
  deleteKey: 'oxNodeEditorDeleteKey',
  noTargets: 'oxNodeEditorNoTargets',
  edgeLabel: 'oxNodeEditorEdgeLabel',
  empty: 'oxNodeEditorEmpty',
  issueCycle: 'oxNodeEditorIssueCycle',
  issueUnconnected: 'oxNodeEditorIssueUnconnected',
  issueNone: 'oxNodeEditorIssueNone',
  refusalSelf: 'oxNodeEditorRefusalSelf',
  refusalDuplicate: 'oxNodeEditorRefusalDuplicate',
  refusalNoOutput: 'oxNodeEditorRefusalNoOutput',
  refusalNoInput: 'oxNodeEditorRefusalNoInput',
  refusalMissing: 'oxNodeEditorRefusalMissing',
  saidAdded: 'oxNodeEditorSaidAdded',
  saidRemoved: 'oxNodeEditorSaidRemoved',
  saidConnected: 'oxNodeEditorSaidConnected',
  saidDisconnected: 'oxNodeEditorSaidDisconnected',
  label: 'oxNodeEditorLabel',
  toolbar: 'oxNodeEditorToolbar',
  delete: 'oxNodeEditorDelete',
  hasIssue: 'oxNodeEditorHasIssue',
  keys: 'oxNodeEditorKeys',
  issuesLabel: 'oxNodeEditorIssuesLabel',
} as const;

type TextKey = keyof typeof NODE_EDITOR_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  add: 'Add',
  addHint: 'Add a {kind} node in the middle of the view',
  connect: 'Connect to…',
  connectHint: "Connect {name}'s output to another node (or press C on the node)",
  disconnect: 'Disconnect…',
  deleteKey: 'Delete key',
  noTargets: 'No other nodes to connect to',
  edgeLabel: '{from} → {to}',
  empty: 'No nodes yet: add one from the buttons above.',
  issueCycle: 'Cycle: {path}',
  issueUnconnected: 'Not connected: {name}',
  issueNone: 'No problems found.',
  refusalSelf: 'A node cannot connect to itself.',
  refusalDuplicate: 'These nodes are already connected.',
  refusalNoOutput: 'This node has no output.',
  refusalNoInput: 'That node takes no input.',
  refusalMissing: 'That node no longer exists.',
  saidAdded: 'Added {name}.',
  saidRemoved: 'Removed {name}.',
  saidConnected: 'Connected {from} to {to}.',
  saidDisconnected: 'Disconnected {from} from {to}.',
  label: 'Nodes',
  toolbar: 'Node editor actions',
  delete: 'Delete {name}',
  hasIssue: 'has a problem',
  keys: 'Arrow keys move, C connects, Delete removes',
  issuesLabel: 'Problems in the graph',
};

/** What is spoken only: the rest is shown. */
const SPOKEN: readonly TextKey[] = ['label', 'toolbar', 'delete', 'hasIssue', 'keys', 'issuesLabel'];

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** Arrow keys move a node this far; with Shift, five times as far. */
const KEY_STEP = 8;
/** Movement under this many screen pixels is a click, not a drag. */
const DRAG_THRESHOLD = 4;

/** A node with its kind and state resolved, for a template that draws it. */
export interface EditorNodeView {
  readonly node: EditorNode;
  /** The kind's name, or the kind's key when the palette has no such kind. */
  readonly kindLabel: string;
  /** The icon's classes (`pi pi-bolt`). */
  readonly icon: string;
  /** Has an input port. */
  readonly input: boolean;
  /** Has an output port. */
  readonly output: boolean;
  /** Part of a cycle, or not connected to anything. */
  readonly flagged: boolean;
  readonly selected: boolean;
}
/** What the node's template gets. */
export interface EditorNodeContext {
  readonly $implicit: EditorNodeView;
}

/**
 * Draws what is inside a node, in place of the icon, the name, the kind and the warning mark. The
 * node keeps its box, its ports, its role, its focus and its keys; its size is `nodeSize`.
 */
@Directive({ selector: 'ng-template[oxNodeEditorNode]' })
export class OxNodeEditorNode {
  readonly template = inject<TemplateRef<EditorNodeContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNodeEditorNode, context: unknown): context is EditorNodeContext {
    void context;
    return true;
  }
}

/** A kind of the palette with its icon resolved. */
export interface PaletteItemView {
  readonly kind: NodeKind;
  /** The icon's classes (`pi pi-bolt`). */
  readonly icon: string;
  /** What pressing it says, already translated: "Add a Trigger node in the middle of the view". */
  readonly hint: string;
}
/** What the palette item's template gets. */
export interface PaletteItemContext {
  readonly $implicit: PaletteItemView;
}

/** Draws what is inside a palette button, in place of the outlined Optimus button: the button keeps its name, its tooltip and the add. */
@Directive({ selector: 'ng-template[oxNodeEditorPaletteItem]' })
export class OxNodeEditorPaletteItem {
  readonly template = inject<TemplateRef<PaletteItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNodeEditorPaletteItem, context: unknown): context is PaletteItemContext {
    void context;
    return true;
  }
}

/** What the overview template gets: the state to drive the view with and one rectangle per node. */
export interface EditorOverviewContext {
  readonly $implicit: PanZoomController;
  /** One rectangle per node in the canvas's coordinates. */
  readonly items: readonly MinimapItem[];
}

/**
 * Draws an overview above the zoom buttons: `<ox-pan-zoom-minimap [panZoom]="pz" [items]="items" />`
 * (`optimus-ext/pan-zoom-minimap`). Without it there is none.
 */
@Directive({ selector: 'ng-template[oxNodeEditorOverview]' })
export class OxNodeEditorOverview {
  readonly template = inject<TemplateRef<EditorOverviewContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNodeEditorOverview, context: unknown): context is EditorOverviewContext {
    void context;
    return true;
  }
}

/** Draws the canvas and the problems list, in place of them: a loading line, an error. The palette stays. */
@Directive({ selector: 'ng-template[oxNodeEditorState]' })
export class OxNodeEditorState {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxNodeEditorState, context: unknown): context is unknown {
    void context;
    return true;
  }
}

const NODE_EDITOR_INSTANCE = new InjectionToken<OxNodeEditor>('NODE_EDITOR_INSTANCE');

/**
 * A visual node editor: add nodes from a palette, drag them, drag from a node's output port onto
 * another node to connect, select, delete; the graph is checked as you go (a cycle, an unconnected
 * node). Controlled: it shows `model` and emits every edit as a new `onModelChange`, which the
 * host keeps (or undoes). Pan and zoom come from `ox-pan-zoom`.
 *
 * Keyboard alternatives for every drag: Tab to a node; arrow keys move it (Shift for larger
 * steps); `C` or *Connect to…* opens a menu of valid targets; *Disconnect…* removes a link; Delete
 * removes the node; Enter selects, Escape clears. `+` `-` `0` `F` zoom, 100 % and fit.
 *
 * ```html
 * <ox-node-editor [model]="model()" [kinds]="kinds" [selectedId]="selected()" (onModelChange)="model.set($event)" (onSelect)="selected.set($event)">
 *   <ng-template oxNodeEditorNode let-view><b>{{ view.node.label }}</b></ng-template>
 * </ox-node-editor>
 * ```
 */
@Component({
  selector: 'ox-node-editor',
  imports: [Bind, ButtonModule, Menu, Tooltip, NgTemplateOutlet, OxPanZoom],
  template: `
    <div [class]="cx('toolbar')" [pBind]="ptm('toolbar')" role="toolbar" [attr.aria-label]="texts().toolbar">
      <span [class]="cx('title')" [pBind]="ptm('title')">{{ texts().add }}</span>
      @for (item of palette(); track item.kind.kind) {
        @if (ownPaletteItem(); as own) {
          <button type="button" [class]="cx('paletteItem')" [pBind]="ptm('paletteItem')" [pTooltip]="item.hint" (click)="add(item.kind)">
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item }" />
          </button>
        } @else {
          <p-button type="button" [icon]="item.icon" [label]="item.kind.label" severity="secondary" [outlined]="true" size="small" [pTooltip]="item.hint" (onClick)="add(item.kind)" />
        }
      }
      @if (selected(); as node) {
        <span [class]="cx('separator')" [pBind]="ptm('separator')" aria-hidden="true"></span>
        <p-button
          type="button"
          icon="pi pi-link"
          [label]="texts().connect"
          severity="secondary"
          [outlined]="true"
          size="small"
          [pTooltip]="fill(texts().connectHint, { name: node.label })"
          (onClick)="openConnect($event)"
        />
        <p-menu #connectMenu [model]="connectItems()" [popup]="true" appendTo="body" [ariaLabel]="texts().connect" />
        @if (disconnectItems().length > 0) {
          <p-button type="button" icon="pi pi-times" [label]="texts().disconnect" severity="secondary" [outlined]="true" size="small" (onClick)="disconnectMenu.toggle($event)" />
          <p-menu #disconnectMenu [model]="disconnectItems()" [popup]="true" appendTo="body" [ariaLabel]="texts().disconnect" />
        }
        <p-button
          type="button"
          icon="pi pi-trash"
          severity="danger"
          [text]="true"
          [rounded]="true"
          size="small"
          [ariaLabel]="fill(texts().delete, { name: node.label })"
          [pTooltip]="fill(texts().delete, { name: node.label }) + ' — ' + texts().deleteKey"
          (onClick)="remove(node.id)"
        />
      }
    </div>
    @if (ownState(); as state) {
      <ng-container [ngTemplateOutlet]="state" />
    } @else {
      <ng-template #overview let-pz>
        @if (ownOverview(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: pz, items: minimapItems() }" />
        }
      </ng-template>
      <!-- custom-visual: a free-form node canvas — positioned nodes, ports and connecting curves, dragged and zoomed; no Optimus control draws one -->
      <ox-pan-zoom
        [class]="cx('canvas', { connecting: !!pending() })"
        [pt]="{ root: ptm('canvas') }"
        [panZoom]="panZoom"
        [readableZoom]="0"
        [panIgnore]="'.ox-node-editor-node'"
        [overviewTemplate]="ownOverview() ? overview : null"
        (onSurfaceClick)="onBackgroundClick()"
        (pointermove)="onPointerMove($event)"
        (pointerup)="onPointerUp($event)"
        (pointercancel)="onPointerUp($event)"
      >
        <svg [class]="cx('edges')" [pBind]="ptm('edges')" [attr.width]="world().width" [attr.height]="world().height" aria-hidden="true">
          @for (edge of drawnEdges(); track edge.id) {
            <path [class]="cx('edge', { flagged: edge.flagged })" [pBind]="ptm('edge')" [attr.d]="edge.d" />
          }
          @if (pendingPath(); as d) {
            <path [class]="cx('edge', { pending: true })" [pBind]="ptm('edge')" [attr.d]="d" />
          }
        </svg>
        <div [class]="cx('nodes')" [pBind]="ptm('nodes')" role="listbox" [attr.aria-label]="ariaLabel() ?? texts().label">
          @for (view of nodeViews(); track view.node.id) {
            @let node = view.node;
            <div
              [class]="cx('node', { selected: view.selected, flagged: view.flagged })"
              [pBind]="ptm('node')"
              role="option"
              tabindex="0"
              [attr.data-node-id]="node.id"
              [style.left.px]="node.x"
              [style.top.px]="node.y"
              [style.width.px]="nodeSize().width"
              [style.height.px]="nodeSize().height"
              [attr.aria-selected]="view.selected"
              [attr.aria-label]="node.label + ', ' + view.kindLabel + (view.flagged ? ', ' + texts().hasIssue : '')"
              [attr.aria-description]="texts().keys"
              (pointerdown)="onNodeDown($event, node)"
              (click)="select(node.id)"
              (keydown)="onNodeKey($event, node)"
            >
              @if (view.input) {
                <span [class]="cx('port', { side: 'in' })" [pBind]="ptm('port')" aria-hidden="true"></span>
              }
              @if (ownNode(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
              } @else {
                <i [class]="cx('icon') + ' ' + view.icon" [pBind]="ptm('icon')" aria-hidden="true"></i>
                <span [class]="cx('text')" [pBind]="ptm('text')">
                  <span [class]="cx('label')" [pBind]="ptm('label')">{{ node.label }}</span>
                  <span [class]="cx('kind')" [pBind]="ptm('kind')">{{ view.kindLabel }}</span>
                </span>
                @if (view.flagged) {
                  <i [class]="cx('warn') + ' pi pi-exclamation-triangle'" [pBind]="ptm('warn')" aria-hidden="true"></i>
                }
              }
              @if (view.output) {
                <span [class]="cx('port', { side: 'out' })" [pBind]="ptm('port')" aria-hidden="true" (pointerdown)="onPortDown($event, node)"></span>
              }
            </div>
          }
        </div>
        @if (graph().nodes.length === 0) {
          <p oxPanZoomFixed [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyMessage() ?? texts().empty }}</p>
        }
      </ox-pan-zoom>
      <ul [class]="cx('issues')" [pBind]="ptm('issues')" [attr.aria-label]="texts().issuesLabel">
        @for (issue of issueTexts(); track $index) {
          <li [class]="cx('issue', { ok: false })" [pBind]="ptm('issue')"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ issue }}</li>
        } @empty {
          @if (graph().nodes.length > 0) {
            <li [class]="cx('issue', { ok: true })" [pBind]="ptm('issue')"><i class="pi pi-check-circle" aria-hidden="true"></i>{{ texts().issueNone }}</li>
          }
        }
      </ul>
      <p [class]="cx('live')" [pBind]="ptm('live')" aria-live="polite">{{ announcement() }}</p>
    }
  `,
  providers: [NodeEditorStyle, { provide: NODE_EDITOR_INSTANCE, useExisting: OxNodeEditor }, { provide: PARENT_INSTANCE, useExisting: OxNodeEditor }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxNodeEditor extends BaseComponent<NodeEditorPassThrough> {
  componentName = 'OxNodeEditor';
  $pcOxNodeEditor: OxNodeEditor | undefined = inject(NODE_EDITOR_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(NodeEditorStyle);

  /** The graph to show; every edit comes back through `onModelChange`. */
  readonly model = input<NodeGraphModel>({ nodes: [], edges: [] });
  /** What the palette offers; also says which kinds have input and output ports. */
  readonly kinds = input<readonly NodeKind[]>([]);
  /** The selected node's id; `null` for none. */
  readonly selectedId = input<string | null>(null);
  /** Shown over an empty canvas; a hint to use the palette when `null`. */
  readonly emptyMessage = input<string | null>(null);
  /** The accessible name of the list of nodes (already translated); the one from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** A node's size in world pixels, the same for all; edges leave and arrive in the middle of its sides. */
  readonly nodeSize = input<NodeSize>({ width: NODE_WIDTH, height: NODE_HEIGHT });
  /** `oxNodeEditorNode` as an input, for a wrapper that passes its own content on. */
  readonly nodeTemplate = input<TemplateRef<EditorNodeContext> | null>(null);
  /** `oxNodeEditorPaletteItem` as an input, for a wrapper that passes its own content on. */
  readonly paletteItemTemplate = input<TemplateRef<PaletteItemContext> | null>(null);
  /** `oxNodeEditorOverview` as an input, for a wrapper that passes its own content on. */
  readonly overviewTemplate = input<TemplateRef<EditorOverviewContext> | null>(null);
  /** `oxNodeEditorState` as an input, for a wrapper that passes its own content on. */
  readonly stateTemplate = input<TemplateRef<unknown> | null>(null);

  /** Every edit: add, move (on drop, or per arrow key), connect, disconnect, delete. Set `model` to follow. */
  readonly onModelChange = output<NodeGraphModel>();
  /** The viewer picked a node or cleared the selection (`null`): set `selectedId` to follow. */
  readonly onSelect = output<string | null>();

  private readonly nodeSlot = contentChild(OxNodeEditorNode);
  private readonly paletteSlot = contentChild(OxNodeEditorPaletteItem);
  private readonly overviewSlot = contentChild(OxNodeEditorOverview);
  private readonly stateSlot = contentChild(OxNodeEditorState);
  protected readonly ownNode = computed(() => this.nodeTemplate() ?? this.nodeSlot()?.template ?? null);
  protected readonly ownPaletteItem = computed(() => this.paletteItemTemplate() ?? this.paletteSlot()?.template ?? null);
  protected readonly ownOverview = computed(() => this.overviewTemplate() ?? this.overviewSlot()?.template ?? null);
  protected readonly ownState = computed(() => this.stateTemplate() ?? this.stateSlot()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** An editor shows the whole graph: no readable-zoom floor on the automatic fit. The state to read or drive from your own controls. */
  readonly panZoom = new PanZoomController(undefined, 0);
  private readonly canvas = viewChild(OxPanZoom);
  private readonly connectMenu = viewChild<Menu>('connectMenu');

  /** The model as shown: the input, plus a drag in progress. */
  protected readonly graph = linkedSignal(() => this.model());
  /** A connection being dragged from `from`'s output port to world point `at`. */
  protected readonly pending = signal<{ from: string; at: Point } | null>(null);
  protected readonly announcement = signal('');

  private readonly kindMap = computed(() => new Map(this.kinds().map((kind) => [kind.kind, kind])));
  private readonly issues = computed(() => validate(this.graph()));
  private readonly flagged = computed(() => {
    const ids = new Set<string>();
    for (const issue of this.issues()) {
      if (issue.kind === 'cycle') issue.nodeIds.forEach((id) => ids.add(id));
      else ids.add(issue.nodeId);
    }
    return ids;
  });

  protected readonly palette = computed<readonly PaletteItemView[]>(() =>
    this.kinds().map((kind) => ({ kind, icon: iconClasses(kind.icon), hint: fill(this.texts().addHint, { kind: kind.label }) })),
  );

  protected readonly nodeViews = computed<readonly EditorNodeView[]>(() => {
    const selected = this.selectedId();
    return this.graph().nodes.map((node) => {
      const kind = this.kindMap().get(node.kind);
      return { node, icon: iconClasses(kind?.icon ?? 'pi-circle'), kindLabel: kind?.label ?? node.kind, input: kind?.input ?? true, output: kind?.output ?? true, flagged: this.flagged().has(node.id), selected: node.id === selected };
    });
  });

  protected readonly drawnEdges = computed(() => {
    const byId = new Map(this.graph().nodes.map((node) => [node.id, node]));
    const size = this.nodeSize();
    return this.graph().edges.flatMap((edge) => {
      const from = byId.get(edge.from);
      const to = byId.get(edge.to);
      if (!from || !to) return [];
      const flagged = this.flagged().has(edge.from) && this.flagged().has(edge.to);
      return [{ id: edge.id, d: edgePath(outPort(from, size), inPort(to, size)), flagged }];
    });
  });

  protected readonly pendingPath = computed(() => {
    const pending = this.pending();
    const from = pending && this.graph().nodes.find((node) => node.id === pending.from);
    return pending && from ? edgePath(outPort(from, this.nodeSize()), pending.at) : null;
  });

  private readonly bounds = computed(() => {
    const size = this.nodeSize();
    return boundsOf(this.graph().nodes.map((node) => ({ x: node.x, y: node.y, width: size.width, height: size.height })));
  });

  protected readonly world = computed(() => {
    const b = this.bounds();
    return { width: Math.max(1, b.x + b.width), height: Math.max(1, b.y + b.height) };
  });

  /** One rectangle per node, for an overview. */
  protected readonly minimapItems = computed<readonly MinimapItem[]>(() => {
    const size = this.nodeSize();
    return this.graph().nodes.map((node) => ({ id: node.id, x: node.x, y: node.y, width: size.width, height: size.height }));
  });

  protected readonly selected = computed(() => this.graph().nodes.find((node) => node.id === this.selectedId()) ?? null);
  private readonly labelOf = (id: string): string => this.graph().nodes.find((node) => node.id === id)?.label ?? id;

  protected readonly issueTexts = computed(() => {
    const texts = this.texts();
    return this.issues().map((issue) =>
      issue.kind === 'cycle' ? fill(texts.issueCycle, { path: issue.nodeIds.map(this.labelOf).join(' → ') }) : fill(texts.issueUnconnected, { name: this.labelOf(issue.nodeId) }),
    );
  });

  protected readonly connectItems = computed<MenuItem[]>(() => {
    const selected = this.selected();
    if (!selected) return [];
    const model = this.graph();
    const texts = this.texts();
    const items: MenuItem[] = model.nodes
      .filter((node) => node.id !== selected.id)
      .map((node) => {
        const refusal = connectRefusal(model, this.kinds(), selected.id, node.id);
        return {
          label: node.label,
          icon: iconClasses(this.kindMap().get(node.kind)?.icon ?? 'pi-circle'),
          disabled: refusal !== null,
          title: refusal ? texts[REFUSAL_TEXT[refusal]] : undefined,
          command: () => this.connectTo(selected.id, node.id),
        };
      });
    return items.length > 0 ? items : [{ label: texts.noTargets, disabled: true }];
  });

  protected readonly disconnectItems = computed<MenuItem[]>(() => {
    const selected = this.selected();
    if (!selected) return [];
    const texts = this.texts();
    return this.graph()
      .edges.filter((edge) => edge.from === selected.id || edge.to === selected.id)
      .map((edge) => ({
        label: fill(texts.edgeLabel, { from: this.labelOf(edge.from), to: this.labelOf(edge.to) }),
        icon: 'pi pi-times',
        command: () => this.commit(removeEdge(this.graph(), edge.id), 'saidDisconnected', { from: this.labelOf(edge.from), to: this.labelOf(edge.to) }),
      }));
  });

  private drag: { id: string; pointer: number; start: Point; origin: Point; moved: boolean } | null = null;
  private suppressClick = false;
  private seen = false;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    super();
    effect(() => {
      const bounds = this.bounds();
      untracked(() => {
        // The first picture is fitted; after that, edits keep the view where the viewer put it.
        if (this.seen && bounds.width > 0) this.panZoom.touched.set(true);
        if (bounds.width > 0) this.seen = true;
        this.panZoom.setContent(bounds);
      });
    });
  }

  /** Words with `{name}` places filled in, for the template. */
  protected fill(text: string, params: Readonly<Record<string, string | number>>): string {
    return fill(text, params);
  }

  /** Add a node of `kind` in the middle of the view, select it and focus it: the same as the palette button. */
  add(kind: NodeKind): void {
    const visible = visibleWorld(this.panZoom.view(), this.panZoom.size());
    const size = this.nodeSize();
    const centre = this.panZoom.size().width > 0 ? { x: visible.x + visible.width / 2 - size.width / 2, y: visible.y + visible.height / 2 - size.height / 2 } : { x: 0, y: 0 };
    const model = addNode(this.graph(), kind, freeSpot(this.graph(), centre, size));
    const node = model.nodes[model.nodes.length - 1];
    this.commit(model, 'saidAdded', { name: node.label });
    this.onSelect.emit(node.id);
    setTimeout(() => this.focusNode(node.id));
  }

  /** Remove a node and the edges touching it: the same as the Delete key. */
  remove(id: string): void {
    const label = this.labelOf(id);
    this.commit(removeNode(this.graph(), id), 'saidRemoved', { name: label });
    if (this.selectedId() === id) this.onSelect.emit(null);
  }

  protected select(id: string | null): void {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    this.onSelect.emit(id);
  }

  protected openConnect(event: Event): void {
    this.connectMenu()?.toggle(event);
  }

  protected onNodeKey(event: KeyboardEvent, node: EditorNode): void {
    const step = event.shiftKey ? KEY_STEP * 5 : KEY_STEP;
    const moves: Record<string, Point> = { ArrowUp: { x: 0, y: -step }, ArrowDown: { x: 0, y: step }, ArrowLeft: { x: -step, y: 0 }, ArrowRight: { x: step, y: 0 } };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      if (this.selectedId() !== node.id) this.onSelect.emit(node.id);
      this.commit(moveNode(this.graph(), node.id, node.x + move.x, node.y + move.y), null);
      const size = this.nodeSize();
      this.panZoom.reveal({ x: node.x + move.x, y: node.y + move.y, width: size.width, height: size.height });
      return;
    }
    switch (event.key) {
      case 'Delete':
      case 'Backspace':
        event.preventDefault();
        this.remove(node.id);
        return;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.onSelect.emit(node.id);
        return;
      case 'Escape':
        if (this.selectedId()) {
          event.preventDefault();
          this.onSelect.emit(null);
        }
        return;
      case 'c':
      case 'C':
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        if (this.selectedId() !== node.id) this.onSelect.emit(node.id);
        {
          // The menu lists the selected node's targets: let the selection land first. The popup
          // anchors on the event's `currentTarget`, which is gone by then — keep the node.
          const anchor = event.currentTarget;
          setTimeout(() => this.openConnect({ currentTarget: anchor } as unknown as Event));
        }
        return;
      // `+` `-` `0` `F` reach the surface, which zooms.
    }
  }

  protected onNodeDown(event: PointerEvent, node: EditorNode): void {
    if (event.button !== 0 || (event.target as Element).closest('.ox-node-editor-port')) return;
    event.stopPropagation();
    this.drag = { id: node.id, pointer: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x: node.x, y: node.y }, moved: false };
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
  }

  protected onPortDown(event: PointerEvent, node: EditorNode): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.pending.set({ from: node.id, at: this.toWorld(event) });
  }

  protected onBackgroundClick(): void {
    if (this.selectedId()) this.onSelect.emit(null);
  }

  protected onPointerMove(event: PointerEvent): void {
    const drag = this.drag;
    if (drag && drag.pointer === event.pointerId) {
      const k = this.panZoom.view().k;
      const dx = (event.clientX - drag.start.x) / k;
      const dy = (event.clientY - drag.start.y) / k;
      if (!drag.moved && Math.hypot(dx * k, dy * k) < DRAG_THRESHOLD) return;
      drag.moved = true;
      this.graph.set(moveNode(this.graph(), drag.id, drag.origin.x + dx, drag.origin.y + dy));
      return;
    }
    if (this.pending()) this.pending.update((pending) => pending && { ...pending, at: this.toWorld(event) });
  }

  protected onPointerUp(event: PointerEvent): void {
    const drag = this.drag;
    if (drag && drag.pointer === event.pointerId) {
      this.drag = null;
      if (drag.moved) {
        this.suppressClick = true;
        this.commit(this.graph(), null);
      }
      return;
    }
    const pending = this.pending();
    if (pending) {
      this.pending.set(null);
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-node-id]')?.dataset['nodeId'];
      if (target && target !== pending.from) this.connectTo(pending.from, target);
    }
  }

  private connectTo(from: string, to: string): void {
    const refusal: ConnectRefusal | null = connectRefusal(this.graph(), this.kinds(), from, to);
    if (refusal) {
      this.announcement.set(this.texts()[REFUSAL_TEXT[refusal]]);
      return;
    }
    this.commit(connect(this.graph(), this.kinds(), from, to), 'saidConnected', { from: this.labelOf(from), to: this.labelOf(to) });
  }

  private commit(model: NodeGraphModel, said: SaidKey | null, params: Record<string, string> = {}): void {
    this.graph.set(model);
    this.onModelChange.emit(model);
    if (said) this.announcement.set(fill(this.texts()[said], params));
  }

  private toWorld(event: PointerEvent): Point {
    return this.canvas()?.toWorld(event) ?? { x: event.clientX, y: event.clientY };
  }

  private focusNode(id: string): void {
    this.element.querySelector<HTMLElement>(`[data-node-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[NODE_EDITOR_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}

type SaidKey = 'saidAdded' | 'saidRemoved' | 'saidConnected' | 'saidDisconnected';

const REFUSAL_TEXT: Readonly<Record<ConnectRefusal, TextKey>> = {
  self: 'refusalSelf',
  duplicate: 'refusalDuplicate',
  noOutput: 'refusalNoOutput',
  noInput: 'refusalNoInput',
  missing: 'refusalMissing',
};
