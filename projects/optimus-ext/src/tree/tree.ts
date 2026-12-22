import { CdkDrag, CdkDragHandle, type CdkDragMove, CdkDragPreview, CdkDropList } from '@angular/cdk/drag-drop';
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
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { IconField } from '@openng/optimus-ui/iconfield';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Message } from '@openng/optimus-ui/message';
import { OxContextMenuTrigger, type OxContextMenuTarget } from 'optimus-ext/context-menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { map } from 'rxjs';
import {
  type OxTreeNode,
  type TreeDropPosition,
  type TreeKeyMove,
  type TreeMove,
  type TreeRow,
  expandableIds,
  expandableSiblingIds,
  filterTree,
  findNode,
  planDrop,
  planKeyMove,
  toggleTreeSelection,
  treeRangeSelection,
  typeAheadIndex,
  visibleRows,
} from './tree-model';
import { TreeStyle } from './tree-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface TreePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  filterClear?: Record<string, unknown>;
  note?: Record<string, unknown>;
  list?: Record<string, unknown>;
  row?: Record<string, unknown>;
  handle?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  image?: Record<string, unknown>;
  label?: Record<string, unknown>;
  badge?: Record<string, unknown>;
  count?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  preview?: Record<string, unknown>;
  live?: Record<string, unknown>;
}

/**
 * `multi` toggles a node per click, like checkboxes; `extended` selects like a desktop list or an
 * outliner: a click picks one, Ctrl- or Cmd-click adds or removes one, Shift-click takes a range.
 */
export type TreeSelectionMode = 'none' | 'single' | 'multi' | 'extended';

/**
 * The texts it shows or speaks. `filter`, `empty` and `noMatch` (takes `{query}`) are top-level keys
 * of Optimus's `translation`; the others are under `translation.aria`: `movedTop` takes `{name}`,
 * `{position}` and `{count}`, `movedUnder` also `{parent}`, `cannotMove` `{name}`, `limit` `{max}`.
 */
export const TREE_TRANSLATION_KEYS = {
  filter: 'oxTreeFilter',
  empty: 'oxTreeEmpty',
  noMatch: 'oxTreeNoMatch',
  clearFilter: 'oxTreeClearFilter',
  movedTop: 'oxTreeMovedTop',
  movedUnder: 'oxTreeMovedUnder',
  cannotMove: 'oxTreeCannotMove',
  cancelled: 'oxTreeMoveCancelled',
  limit: 'oxTreeSelectionLimit',
} as const;
type TextKey = keyof typeof TREE_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  filter: 'Filter',
  empty: 'Nothing here yet.',
  noMatch: 'Nothing matches “{query}”.',
  clearFilter: 'Clear filter',
  movedTop: 'Moved “{name}”: {position} of {count} at the top level.',
  movedUnder: 'Moved “{name}”: {position} of {count} in “{parent}”.',
  cannotMove: '“{name}” cannot move there.',
  cancelled: 'Move cancelled.',
  limit: 'At most {max} can be selected.',
};
const SHOWN: readonly TextKey[] = ['filter', 'empty', 'noMatch'];

/** What the node and actions slots get for a row. */
export interface TreeNodeContext<T = unknown> {
  readonly $implicit: OxTreeNode<T>;
  /** Its depth, from 1. */
  readonly level: number;
  readonly expanded: boolean;
  readonly selected: boolean;
}
/** What the toggle slot gets. */
export interface TreeToggleContext<T = unknown> {
  readonly $implicit: OxTreeNode<T>;
  readonly expanded: boolean;
  /** Its children are on their way (`loadingIds`). */
  readonly loading: boolean;
}
/** What the icon slot gets. */
export interface TreeIconContext<T = unknown> {
  readonly $implicit: OxTreeNode<T>;
}

/** Draws a node's label, in place of its plain text. The row keeps the role, the keys, the icon and the count. */
@Directive({ selector: 'ng-template[oxTreeNode]' })
export class OxTreeNodeTemplate<T = unknown> {
  readonly template = inject<TemplateRef<TreeNodeContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxTreeNodeTemplate<T>, context: unknown): context is TreeNodeContext<T> {
    void context;
    return true;
  }
}

/** Buttons at the end of a row (add a child, hide), shown while it is hovered, focused or selected. A click on them does not pick the row. */
@Directive({ selector: 'ng-template[oxTreeActions]' })
export class OxTreeActions<T = unknown> {
  readonly template = inject<TemplateRef<TreeNodeContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxTreeActions<T>, context: unknown): context is TreeNodeContext<T> {
    void context;
    return true;
  }
}

/** Draws the icon of each node that has one, in place of `<i [class]="node.icon">`, for another icon font or an SVG; also beside the pointer during a drag. */
@Directive({ selector: 'ng-template[oxTreeIcon]' })
export class OxTreeIcon<T = unknown> {
  readonly template = inject<TemplateRef<TreeIconContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxTreeIcon<T>, context: unknown): context is TreeIconContext<T> {
    void context;
    return true;
  }
}

/** Draws what opens and closes a node, in place of the chevron and the spinner. The place around it stays what is clicked. */
@Directive({ selector: 'ng-template[oxTreeToggle]' })
export class OxTreeToggle<T = unknown> {
  readonly template = inject<TemplateRef<TreeToggleContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxTreeToggle<T>, context: unknown): context is TreeToggleContext<T> {
    void context;
    return true;
  }
}

/** A node was clicked, or Enter was pressed on it. */
export interface TreeActivateEvent<T = unknown> {
  readonly node: OxTreeNode<T>;
  /** The row's address, `null` when it is no link. */
  readonly href: string | null;
  /** On a link, call `preventDefault()` to follow it yourself (a router); leave a click with a key held to the browser. */
  readonly originalEvent: Event;
}
/** A node was double-clicked, or its context menu is about to open. */
export interface TreeNodeMouseEvent<T = unknown> {
  readonly node: OxTreeNode<T>;
  readonly originalEvent: MouseEvent;
}
/** A move the tree is about to offer, for `canDrop`: the node, its new parent (`null` at the top), its index there. */
export interface TreeMoveCheck<T = unknown> {
  readonly node: OxTreeNode<T>;
  readonly parent: OxTreeNode<T> | null;
  readonly index: number;
}
/** Something dragged in from outside the tree and dropped on a node. */
export interface TreeDataDrop<T = unknown> {
  readonly node: OxTreeNode<T>;
  /** Which of `dropTypes` it carried, and its data. */
  readonly type: string;
  readonly data: string;
}
/** A node was not selected, because `max` already are. */
export interface TreeSelectionLimitEvent<T = unknown> {
  readonly node: OxTreeNode<T>;
  readonly max: number;
}

interface DropTarget {
  readonly rowId: string;
  readonly position: TreeDropPosition;
  /** The level the before/after line is indented to. */
  readonly level: number;
  readonly move: TreeMove;
}

const FILTER_DEBOUNCE_MS = 120;
const TYPE_AHEAD_RESET_MS = 600;
/** Hovering the middle of a closed node this long opens it during a drag. */
const AUTO_EXPAND_MS = 600;
/** How close to a scrolling container's edge a drag scrolls it, and how fast at the very edge. */
const SCROLL_EDGE_PX = 40;
const SCROLL_MAX_STEP_PX = 14;
const KEY_MOVES: Readonly<Record<string, TreeKeyMove>> = { ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'in', ArrowLeft: 'out' };

const TREE_INSTANCE = new InjectionToken<OxTree>('TREE_INSTANCE');

let instances = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** The element that scrolls the list: the list itself, a pane around it, or the page. */
function scrollParent(element: HTMLElement | null): HTMLElement | null {
  for (let cursor = element; cursor; cursor = cursor.parentElement) {
    const overflow = getComputedStyle(cursor).overflowY;
    if ((overflow === 'auto' || overflow === 'scroll') && cursor.scrollHeight > cursor.clientHeight) return cursor;
  }
  return (document.scrollingElement as HTMLElement | null) ?? null;
}

/**
 * A tree after the WAI-ARIA tree pattern: folders, a database schema, nested navigation. Arrow keys
 * move and open or close, Home and End jump, `*` opens all the siblings, typing goes to a label;
 * Enter or a click activates, Space selects. A node with an `href` is a real link. Optional: a
 * filter that keeps the ancestors of every match, children loaded when a node first opens, four ways
 * to select with a limit, a context menu per row, counts and badges, and slots for the parts.
 *
 * `reorderable` turns on arranging: drag a row (by its handle on a touch screen) before, into or
 * after another. A closed node opens after a moment's hover, the list scrolls near its edges, Escape
 * cancels, and a node never goes into its own subtree. Alt+Up and Down move a row among its
 * siblings, Alt+Right puts it under the one before it, Alt+Left moves it out a level, and a live
 * region says where it went. The tree only proposes: it reports `onMove` and you pass new `nodes`.
 *
 * ```html
 * <ox-tree [nodes]="nodes()" ariaLabel="Folders" [(expanded)]="open" [(selected)]="picked"
 *   [reorderable]="true" (onMove)="nodes.set(applyMove(nodes(), $event))" />
 * ```
 */
@Component({
  selector: 'ox-tree',
  imports: [Bind, CdkDrag, CdkDragHandle, CdkDragPreview, CdkDropList, IconField, InputIcon, InputText, Message, NgTemplateOutlet, OxContextMenuTrigger, OxEmptyState, SpinnerIcon],
  template: `
    @if (filterable()) {
      @let label = filterPlaceholder() ?? texts().filter;
      <p-iconfield [class]="cx('filter')" iconPosition="left">
        <p-inputicon styleClass="pi pi-search" />
        <input
          pInputText
          type="search"
          [attr.placeholder]="label"
          [attr.aria-label]="label"
          [value]="filterText()"
          (input)="onFilterInput($event)"
          (keydown.enter)="$event.preventDefault(); applyFilter()"
          (keydown.escape)="clearFilter()"
        />
        @if (filterText()) {
          <button type="button" [class]="cx('filterClear')" [pBind]="ptm('filterClear')" [attr.aria-label]="texts().clearFilter" (click)="clearFilter()">
            <i class="pi pi-times" aria-hidden="true"></i>
          </button>
        }
      </p-iconfield>
    }

    @if (loading()) {
      <ox-empty-state kind="loading" [lines]="6" />
    } @else if (error()) {
      <p-message severity="error" size="small" role="alert">{{ error() }}</p-message>
    } @else if (nodes().length === 0) {
      <p [class]="cx('note')" [pBind]="ptm('note')">{{ emptyText() ?? texts().empty }}</p>
    } @else if (rows().length === 0) {
      <p [class]="cx('note')" [pBind]="ptm('note')" role="status">{{ noMatchText() ?? noMatch() }}</p>
    } @else {
      <div
        #list
        role="tree"
        cdkDropList
        [cdkDropListSortingDisabled]="true"
        [cdkDropListAutoScrollDisabled]="true"
        [cdkDropListDisabled]="!reorderable()"
        [class]="cx('list', { dragging: draggingId() !== null })"
        [pBind]="ptm('list')"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-multiselectable]="selectionMode() === 'multi' || selectionMode() === 'extended' ? true : null"
        (cdkDropListDropped)="onDropped()"
        (dragover)="onDataOver($event)"
        (dragleave)="onDataLeave($event)"
        (drop)="onDataDropped($event)"
      >
        <!-- Every row is an anchor, with an address when the node has one; without it is only the element that holds the role. -->
        @for (row of rows(); track row.node.id; let index = $index) {
          @let node = row.node;
          @let selected = selectedSet().has(node.id);
          @let href = hrefs().get(node.id) ?? null;
          @let movable = canDragRow(row);
          @let target = dropTarget();
          <a
            role="treeitem"
            cdkDrag
            [cdkDragData]="node.id"
            [cdkDragDisabled]="!movable"
            [oxContextMenuTrigger]="menus()?.get(node.id) ?? null"
            [class]="cx('row', { selected, disabled: isOff(node), drop: dataOverId() === node.id ? 'inside' : target?.rowId === node.id ? target!.position : null, refused: refusedId() === node.id })"
            [pBind]="ptm('row')"
            [id]="domId(node.id)"
            [attr.href]="href"
            [attr.aria-level]="row.level"
            [attr.aria-setsize]="row.setSize"
            [attr.aria-posinset]="row.position"
            [attr.aria-expanded]="row.expandable ? row.expanded : null"
            [attr.aria-selected]="selectionMode() === 'none' || node.selectable === false ? null : selected"
            [attr.aria-current]="href !== null && selected ? 'page' : null"
            [attr.aria-disabled]="isOff(node) || null"
            [attr.aria-busy]="loadingSet().has(node.id) || null"
            [attr.aria-keyshortcuts]="reorderable() ? 'Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight' : null"
            [attr.tabindex]="tabStopId() === node.id ? 0 : -1"
            [attr.data-tree-id]="node.id"
            [style.--ox-tree-level]="row.level"
            [style.--ox-tree-drop-level]="target?.rowId === node.id ? target!.level : null"
            (click)="onClick($event, row)"
            (dblclick)="onDoubleClick($event, row)"
            (pointerdown)="onPointerDown($event, row)"
            (keydown)="onKeydown($event, row, index)"
            (focus)="focusId.set(node.id)"
            (cdkDragStarted)="onDragStarted(row)"
            (cdkDragMoved)="onDragMoved($event)"
          >
            @if (coarsePointer && movable) {
              <span cdkDragHandle [class]="cx('handle')" [pBind]="ptm('handle')" aria-hidden="true"><i class="pi pi-bars"></i></span>
            }
            <span [class]="cx('toggle', { open: row.expanded })" [pBind]="ptm('toggle')" data-tree-toggle aria-hidden="true">
              @if (loadingSet().has(node.id) || row.expandable) {
                @if (toggleSlot(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: node, expanded: row.expanded, loading: loadingSet().has(node.id) }" />
                } @else {
                  @if (loadingSet().has(node.id)) {
                    <svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg>
                  } @else {
                    <i class="pi pi-chevron-right"></i>
                  }
                }
              }
            </span>
            @if (node.image) {
              <img [class]="cx('image')" [pBind]="ptm('image')" [src]="node.image" [style.--ox-tree-ring]="node.imageRing ?? null" alt="" />
            } @else if (node.icon) {
              <ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: node }" />
            }
            <span [class]="cx('label')" [pBind]="ptm('label')">
              @if (nodeSlot(); as own) {
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="context(row, selected)" />
              } @else {
                {{ node.label }}
              }
            </span>
            @if (node.badge) {
              <span [class]="cx('badge')" [pBind]="ptm('badge')">{{ node.badge }}</span>
            }
            @if (node.count !== undefined) {
              <span [class]="cx('count')" [pBind]="ptm('count')">{{ node.count }}</span>
            }
            @if (actionsSlot(); as own) {
              <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
              <span [class]="cx('actions')" [pBind]="ptm('actions')" (click)="onActionsClick($event)">
                <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="context(row, selected)" />
              </span>
            }
            <!-- What follows the pointer: a small card below and right of it, so the drop line stays in view. -->
            <span *cdkDragPreview [class]="cx('preview')" [pBind]="ptm('preview')">
              @if (node.icon) {
                <ng-container [ngTemplateOutlet]="icon" [ngTemplateOutletContext]="{ $implicit: node }" />
              }
              {{ node.label }}
            </span>
          </a>
        }
      </div>
    }
    <p [class]="cx('live')" [pBind]="ptm('live')" role="status">{{ announcement() }}</p>

    <ng-template #icon let-node>
      <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true">
        @if (iconSlot(); as own) {
          <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: node }" />
        } @else {
          <i [class]="node.icon"></i>
        }
      </span>
    </ng-template>
  `,
  providers: [TreeStyle, { provide: TREE_INSTANCE, useExisting: OxTree }, { provide: PARENT_INSTANCE, useExisting: OxTree }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(document:keydown.escape)': 'cancelDrag()' },
  hostDirectives: [Bind],
})
export class OxTree<T = unknown> extends BaseComponent<TreePassThrough> {
  componentName = 'OxTree';
  $pcOxTree: OxTree | undefined = inject(TREE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(TreeStyle);

  /** The nodes at the top, each with its `children`. Ids are unique in the whole tree. */
  readonly nodes = input.required<readonly OxTreeNode<T>[]>();
  /** The tree's accessible name (already translated). */
  readonly ariaLabel = input.required<string>();
  /** How a click selects. */
  readonly selectionMode = input<TreeSelectionMode>('single');
  /** The ids of the selected nodes, two-way. */
  readonly selected = model<readonly string[]>([]);
  /** With `multi` or `extended`: how many nodes can be selected at most; `null` for no limit. */
  readonly maxSelection = input<number | null>(null);
  /** The ids of the open nodes, two-way. */
  readonly expanded = model<readonly string[]>([]);
  /** Shows a filter box over the tree. */
  readonly filterable = input(false, { transform: booleanAttribute });
  /** The filter box's placeholder and name (already translated); the translation's when `null`. */
  readonly filterPlaceholder = input<string | null>(null);
  /** The text the nodes are filtered by, two-way. Set it to filter from a search field of your own. */
  readonly filter = model('');
  /** The ids of nodes whose children are being loaded: a spinner takes the chevron's place. */
  readonly loadingIds = input<readonly string[]>([]);
  /** Gives a node its address, in place of its `href` (a router's, made from the node's data). */
  readonly nodeHref = input<((node: OxTreeNode<T>) => string | null) | null>(null);
  /** Turns on dragging and Alt+arrows to arrange the nodes; you save each `onMove`. */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /** Which nodes may be moved; every enabled one by default. */
  readonly canDrag = input<((node: OxTreeNode<T>) => boolean) | null>(null);
  /** Which places a node may go to; anywhere but its own subtree by default. */
  readonly canDrop = input<((check: TreeMoveCheck<T>) => boolean) | null>(null);
  /**
   * The rows' context menu (right click, Shift+F10, the Menu key): a `p-contextmenu`, whose items you
   * set on `onNodeContextMenu`, or a function that gives each node its menu, `null` for none.
   */
  readonly contextMenu = input<OxContextMenuTarget | ((node: OxTreeNode<T>) => OxContextMenuTarget | null) | null>(null);
  /**
   * The drag types (`DataTransfer` types, `application/x.app-items`) the rows take from outside the
   * tree: a page's selected items dragged onto a folder. A row lights up while one is over it.
   */
  readonly dropTypes = input<readonly string[]>([]);
  /** Which nodes take such a drop; every enabled one by default. */
  readonly canDropData = input<((node: OxTreeNode<T>) => boolean) | null>(null);
  /** Shows a skeleton in place of the nodes. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** What went wrong (already translated), shown in place of the nodes. */
  readonly error = input<string | null>(null);
  /** Shown when there are no nodes (already translated); the translation's when `null`. */
  readonly emptyText = input<string | null>(null);
  /** Shown when no node matches the filter (already translated); the translation's when `null`. */
  readonly noMatchText = input<string | null>(null);
  /** `oxTreeNode` as an input, for a wrapper that passes its own content on. */
  readonly nodeTemplate = input<TemplateRef<TreeNodeContext<T>> | null>(null);
  /** `oxTreeActions` as an input. */
  readonly actionsTemplate = input<TemplateRef<TreeNodeContext<T>> | null>(null);
  /** `oxTreeIcon` as an input. */
  readonly iconTemplate = input<TemplateRef<TreeIconContext<T>> | null>(null);
  /** `oxTreeToggle` as an input. */
  readonly toggleTemplate = input<TemplateRef<TreeToggleContext<T>> | null>(null);

  /** A node was clicked or Enter was pressed on it. `selected` has changed by then. */
  readonly onActivate = output<TreeActivateEvent<T>>();
  /** A node was double-clicked; its two clicks were reported (and selected) first. */
  readonly onNodeDoubleClick = output<TreeNodeMouseEvent<T>>();
  /** A row's context menu is about to open: set its items now. */
  readonly onNodeContextMenu = output<TreeNodeMouseEvent<T>>();
  /** A node with `hasChildren` and no `children` was opened: load them into `nodes`. */
  readonly onLoadChildren = output<OxTreeNode<T>>();
  /** A node was dropped, or moved with Alt+arrows: save it and pass the new `nodes` (`applyMove`). */
  readonly onMove = output<TreeMove>();
  /** Something from outside (`dropTypes`) was dropped on a node. */
  readonly onDataDrop = output<TreeDataDrop<T>>();
  /** A node was not selected, because `maxSelection` nodes already are. The tree says so to a screen reader. */
  readonly onSelectionLimit = output<TreeSelectionLimitEvent<T>>();

  private readonly nodeDirective = contentChild<OxTreeNodeTemplate<T>>(OxTreeNodeTemplate);
  private readonly actionsDirective = contentChild<OxTreeActions<T>>(OxTreeActions);
  private readonly iconDirective = contentChild<OxTreeIcon<T>>(OxTreeIcon);
  private readonly toggleDirective = contentChild<OxTreeToggle<T>>(OxTreeToggle);
  protected readonly nodeSlot = computed(() => this.nodeTemplate() ?? this.nodeDirective()?.template ?? null);
  protected readonly actionsSlot = computed(() => this.actionsTemplate() ?? this.actionsDirective()?.template ?? null);
  protected readonly iconSlot = computed(() => this.iconTemplate() ?? this.iconDirective()?.template ?? null);
  protected readonly toggleSlot = computed(() => this.toggleTemplate() ?? this.toggleDirective()?.template ?? null);

  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly uid = `ox-tree-${++instances}-`;
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** What is in the filter box; it reaches `filter` after a short pause. */
  protected readonly filterText = linkedSignal(() => this.filter());
  private filterTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly noMatch = computed(() => fill(this.texts().noMatch, { query: this.filter().trim() }));

  protected readonly focusId = signal<string | null>(null);
  /** The last node picked without Shift: where a Shift range starts (`extended`). */
  private anchorId: string | null = null;
  private typed = '';
  private typedAt = 0;

  private readonly shown = computed(() => filterTree(this.nodes(), this.filter()));
  private readonly openIds = computed(() => {
    const open = new Set(this.expanded());
    if (this.filter().trim()) for (const id of expandableIds(this.shown())) open.add(id);
    return open;
  });
  protected readonly rows = computed(() => visibleRows(this.shown(), this.openIds()));
  protected readonly selectedSet = computed(() => new Set(this.selected()));
  protected readonly loadingSet = computed(() => new Set(this.loadingIds()));
  /** With `multi`, no more can be picked: the rows that are not selected are out of reach. */
  private readonly full = computed(() => {
    const max = this.maxSelection();
    return this.selectionMode() === 'multi' && max !== null && this.selected().length >= max;
  });
  protected readonly hrefs = computed(() => {
    const nodeHref = this.nodeHref();
    return new Map(this.rows().map(({ node }) => [node.id, node.disabled ? null : ((nodeHref ? nodeHref(node) : node.href) ?? null)]));
  });
  /** Each row's menu, made when the rows (or what the function reads) change. */
  protected readonly menus = computed(() => {
    const menu = this.contextMenu();
    if (!menu) return null;
    return new Map(
      this.rows().map(({ node }) => {
        const target = typeof menu === 'function' ? menu(node) : menu;
        const opens: OxContextMenuTarget | null = target && {
          show: (event) => {
            this.onNodeContextMenu.emit({ node, originalEvent: event });
            return target.show(event);
          },
        };
        return [node.id, opens];
      }),
    );
  });
  /** The row that holds the tab stop: the focused one, else the first selected, else the first. */
  protected readonly tabStopId = computed(() => {
    const rows = this.rows();
    const focus = this.focusId();
    if (focus && rows.some((row) => row.node.id === focus)) return focus;
    return rows.find((row) => this.selectedSet().has(row.node.id))?.node.id ?? rows[0]?.node.id ?? null;
  });
  /** Touch screens drag by a handle, so a swipe over a row still scrolls. */
  protected readonly coarsePointer = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // Drag state
  protected readonly draggingId = signal<string | null>(null);
  protected readonly dropTarget = signal<DropTarget | null>(null);
  protected readonly refusedId = signal<string | null>(null);
  protected readonly dataOverId = signal<string | null>(null);
  protected readonly announcement = signal('');
  private pointer: { readonly x: number; readonly y: number } | null = null;
  private cancelled = false;
  private expandTimer: ReturnType<typeof setTimeout> | undefined;
  private expandFor: string | null = null;
  private scroller: HTMLElement | null = null;
  private scrollFrame = 0;

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.filterTimer);
      this.stopDragEffects();
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected domId(id: string): string {
    return this.uid + id.replace(/[^\w-]/g, '_');
  }

  protected context(row: TreeRow<T>, selected: boolean): TreeNodeContext<T> {
    return { $implicit: row.node, level: row.level, expanded: row.expanded, selected };
  }

  /** Cannot be picked now: disabled, or past the selection limit. */
  protected isOff(node: OxTreeNode<T>): boolean {
    return !!node.disabled || (this.full() && node.selectable !== false && !this.selectedSet().has(node.id));
  }

  protected canDragRow(row: TreeRow<T>): boolean {
    if (!this.reorderable() || row.node.disabled) return false;
    return this.canDrag()?.(row.node) ?? true;
  }

  // ── The filter box ──────────────────────────────────────────────────────────────────────────
  protected onFilterInput(event: Event): void {
    this.filterText.set((event.target as HTMLInputElement).value);
    clearTimeout(this.filterTimer);
    this.filterTimer = setTimeout(() => this.applyFilter(), FILTER_DEBOUNCE_MS);
  }

  protected applyFilter(): void {
    clearTimeout(this.filterTimer);
    this.filter.set(this.filterText());
  }

  protected clearFilter(): void {
    this.filterText.set('');
    this.applyFilter();
  }

  // ── Dropping something from outside ─────────────────────────────────────────────────────────
  /** The node under an outside drag, when it carries one of `dropTypes` and the node takes it. */
  private dataTarget(event: DragEvent): { readonly node: OxTreeNode<T>; readonly type: string } | null {
    const types = this.dropTypes();
    if (!types.length || this.draggingId() || !event.dataTransfer) return null;
    const type = types.find((one) => event.dataTransfer!.types.includes(one));
    const id = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tree-id]')?.dataset['treeId'];
    const node = id ? this.rows().find((row) => row.node.id === id)?.node : undefined;
    if (!type || !node || node.disabled || this.canDropData()?.(node) === false) return null;
    return { node, type };
  }

  protected onDataOver(event: DragEvent): void {
    const target = this.dataTarget(event);
    this.dataOverId.set(target?.node.id ?? null);
    if (!target) return;
    event.preventDefault();
    event.dataTransfer!.dropEffect = 'move';
  }

  protected onDataLeave(event: DragEvent): void {
    const into = event.relatedTarget as Node | null;
    if (!into || !(event.currentTarget as HTMLElement).contains(into)) this.dataOverId.set(null);
  }

  protected onDataDropped(event: DragEvent): void {
    const target = this.dataTarget(event);
    this.dataOverId.set(null);
    if (!target) return;
    event.preventDefault();
    this.onDataDrop.emit({ node: target.node, type: target.type, data: event.dataTransfer!.getData(target.type) });
  }

  // ── Clicks and keys ─────────────────────────────────────────────────────────────────────────
  protected onClick(event: MouseEvent, row: TreeRow<T>): void {
    this.focusId.set(row.node.id);
    if (row.node.disabled) {
      event.preventDefault();
      return;
    }
    if ((event.target as HTMLElement).closest('[data-tree-toggle]') && row.expandable) {
      // The chevron only opens and closes, on a link row too.
      event.preventDefault();
      this.toggle(row);
      return;
    }
    this.activate(event, row);
  }

  private activate(event: MouseEvent | KeyboardEvent, row: TreeRow<T>): void {
    const href = this.hrefs().get(row.node.id) ?? null;
    if (row.expandable && href === null && (this.selectionMode() === 'none' || row.node.selectable === false)) this.toggle(row);
    this.select(row, event);
    this.onActivate.emit({ node: row.node, href, originalEvent: event });
  }

  protected onDoubleClick(event: MouseEvent, row: TreeRow<T>): void {
    const target = event.target as HTMLElement;
    if (!row.node.disabled && !target.closest('[data-tree-toggle]')) this.onNodeDoubleClick.emit({ node: row.node, originalEvent: event });
  }

  /**
   * A right press selects the row first, alone, unless it is already part of the selection, so the
   * context menu that follows acts on what the user pointed at.
   */
  protected onPointerDown(event: PointerEvent, row: TreeRow<T>): void {
    if (event.button !== 2 || row.node.disabled || this.selectionMode() === 'none') return;
    this.focusId.set(row.node.id);
    if (row.node.selectable === false || this.selectedSet().has(row.node.id)) return;
    this.selected.set([row.node.id]);
    this.anchorId = row.node.id;
  }

  /** A click on a row's own button does not activate (or follow) the row. */
  protected onActionsClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  protected onKeydown(event: KeyboardEvent, row: TreeRow<T>, index: number): void {
    // Keys typed on something inside a row (a button, a rename field) are its own.
    if (event.target !== event.currentTarget) return;
    if (event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && KEY_MOVES[event.key] && this.reorderable()) {
      event.preventDefault();
      this.keyMove(row, KEY_MOVES[event.key]);
      return;
    }
    const rows = this.rows();
    const move = (to: number): void => {
      event.preventDefault();
      const target = rows[Math.max(0, Math.min(rows.length - 1, to))];
      if (target) this.focus(target.node.id);
    };
    switch (event.key) {
      case 'ArrowDown':
        return move(index + 1);
      case 'ArrowUp':
        return move(index - 1);
      case 'Home':
        return move(0);
      case 'End':
        return move(rows.length - 1);
      case 'ArrowRight':
        event.preventDefault();
        if (row.expandable && !row.expanded) this.toggle(row);
        else if (row.expanded && rows[index + 1]?.parentId === row.node.id) this.focus(rows[index + 1].node.id);
        return;
      case 'ArrowLeft':
        event.preventDefault();
        if (row.expanded) this.toggle(row);
        else if (row.parentId) this.focus(row.parentId);
        return;
      case 'Enter':
        // A link follows itself, and its click selects it.
        if (this.hrefs().get(row.node.id)) return;
        event.preventDefault();
        if (!row.node.disabled) this.activate(event, row);
        return;
      case ' ':
        event.preventDefault();
        if (row.node.disabled) return;
        if (row.node.selectable === false) this.toggle(row);
        else this.select(row, event);
        return;
      case '*':
        event.preventDefault();
        this.expandIds(expandableSiblingIds(rows, row));
        return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && /\S/.test(event.key)) {
      const now = Date.now();
      this.typed = now - this.typedAt > TYPE_AHEAD_RESET_MS ? event.key : this.typed + event.key;
      this.typedAt = now;
      const found = typeAheadIndex(rows, index, this.typed);
      if (found !== -1) move(found);
    }
  }

  // ── Arranging ───────────────────────────────────────────────────────────────────────────────
  private keyMove(row: TreeRow<T>, key: TreeKeyMove): void {
    const move = this.canDragRow(row) ? planKeyMove(this.nodes(), row.node.id, key) : null;
    if (!move || !this.allowed(move)) {
      this.announce('cannotMove', { name: row.node.label });
      return;
    }
    this.commit(move);
  }

  protected onDragStarted(row: TreeRow<T>): void {
    this.cancelled = false;
    this.draggingId.set(row.node.id);
    this.scroller = scrollParent(this.list()?.nativeElement ?? null);
  }

  protected onDragMoved(event: CdkDragMove<string>): void {
    this.pointer = event.pointerPosition;
    this.hitTest();
    if (!this.scrollFrame) this.autoScroll();
  }

  /** The drag is over (dropped, or cancelled with Escape): move the node if the last spot was valid. */
  protected onDropped(): void {
    const target = this.cancelled ? null : this.dropTarget();
    this.stopDragEffects();
    if (target) this.commit(target.move);
  }

  /** Escape during a drag: forget the target and end the drag where it is, without a move. */
  protected cancelDrag(): void {
    if (!this.draggingId()) return;
    this.cancelled = true;
    this.dropTarget.set(null);
    this.announce('cancelled');
    // The drag ends on the pointer's release; release it now.
    document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  }

  /** Which row is under the pointer, which third of it, and whether the drop there is allowed. */
  private hitTest(): void {
    const dragged = this.draggingId();
    const list = this.list()?.nativeElement;
    if (!dragged || !list || !this.pointer || this.cancelled) return;
    const { x, y } = this.pointer;
    const bounds = list.getBoundingClientRect();
    let found: { readonly id: string; readonly fraction: number } | null = null;
    if (x >= bounds.left - SCROLL_EDGE_PX && x <= bounds.right + SCROLL_EDGE_PX && y >= bounds.top && y <= bounds.bottom) {
      for (const element of Array.from(list.querySelectorAll<HTMLElement>('[data-tree-id]'))) {
        const rect = element.getBoundingClientRect();
        if (rect.height > 0 && y >= rect.top && y < rect.bottom) {
          found = { id: element.dataset['treeId'] ?? '', fraction: (y - rect.top) / rect.height };
          break;
        }
      }
    }
    const row = found ? this.rows().find((item) => item.node.id === found.id) : undefined;
    if (!found || !row || row.node.id === dragged) {
      this.setTarget(null, null);
      return;
    }
    const tries: readonly TreeDropPosition[] = found.fraction < 0.25 ? ['before'] : found.fraction > 0.75 ? ['after'] : ['inside', found.fraction < 0.5 ? 'before' : 'after'];
    for (const position of tries) {
      const move = planDrop(this.nodes(), dragged, row.node.id, position, this.openIds());
      if (move && this.allowed(move)) {
        const nested = position === 'after' && move.parentId === row.node.id;
        this.setTarget({ rowId: row.node.id, position, level: nested ? row.level + 1 : row.level, move }, row);
        return;
      }
    }
    this.setTarget(null, null);
    this.refusedId.set(row.node.id);
  }

  private setTarget(target: DropTarget | null, row: TreeRow<T> | null): void {
    this.refusedId.set(null);
    const current = this.dropTarget();
    if (current?.rowId !== target?.rowId || current?.position !== target?.position || current?.move.index !== target?.move.index) this.dropTarget.set(target);
    // A closed node opens after a moment's hover over its middle.
    const opens = target?.position === 'inside' && row?.expandable && !row.expanded ? row.node.id : null;
    if (opens === this.expandFor) return;
    clearTimeout(this.expandTimer);
    this.expandFor = opens;
    if (opens)
      this.expandTimer = setTimeout(() => {
        this.expandFor = null;
        this.expandIds([opens]);
        afterNextRender(() => this.hitTest(), { injector: this.injector });
      }, AUTO_EXPAND_MS);
  }

  /** Near the top or bottom of the scrolling container the list scrolls, faster closer to the edge. */
  private autoScroll(): void {
    this.scrollFrame = 0;
    const scroller = this.scroller;
    if (!scroller || !this.pointer || !this.draggingId()) return;
    const rect = scroller === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : scroller.getBoundingClientRect();
    const { y } = this.pointer;
    const depth = y < rect.top + SCROLL_EDGE_PX ? y - rect.top - SCROLL_EDGE_PX : y > rect.bottom - SCROLL_EDGE_PX ? y - rect.bottom + SCROLL_EDGE_PX : 0;
    if (depth === 0) return;
    const step = Math.sign(depth) * Math.ceil((Math.min(Math.abs(depth), SCROLL_EDGE_PX) / SCROLL_EDGE_PX) * SCROLL_MAX_STEP_PX);
    const before = scroller.scrollTop;
    scroller.scrollTop += step;
    if (scroller.scrollTop === before) return;
    this.hitTest();
    this.scrollFrame = requestAnimationFrame(() => this.autoScroll());
  }

  private stopDragEffects(): void {
    clearTimeout(this.expandTimer);
    cancelAnimationFrame(this.scrollFrame);
    this.scrollFrame = 0;
    this.expandFor = null;
    this.pointer = null;
    this.scroller = null;
    this.draggingId.set(null);
    this.dropTarget.set(null);
    this.refusedId.set(null);
  }

  private allowed(move: TreeMove): boolean {
    const check = this.canDrop();
    if (!check) return true;
    const node = findNode(this.nodes(), move.id);
    return !!node && check({ node, parent: move.parentId ? (findNode(this.nodes(), move.parentId) ?? null) : null, index: move.index });
  }

  private commit(move: TreeMove): void {
    const nodes = this.nodes();
    const name = findNode(nodes, move.id)?.label ?? move.id;
    const parent = move.parentId ? findNode(nodes, move.parentId) : null;
    const count = (parent ? (parent.children ?? []) : nodes).filter((node) => node.id !== move.id).length + 1;
    this.announce(parent ? 'movedUnder' : 'movedTop', { name, position: move.index + 1, count, parent: parent?.label ?? '' });
    // The node stays in view in its new place.
    if (move.parentId) this.expandIds([move.parentId]);
    this.onMove.emit(move);
    this.focus(move.id);
  }

  private announce(key: TextKey, params: Readonly<Record<string, string | number>> = {}): void {
    this.announcement.set(fill(this.texts()[key], params));
  }

  // ── Opening and selecting ───────────────────────────────────────────────────────────────────
  private toggle(row: TreeRow<T>): void {
    if (!row.expandable) return;
    if (row.expanded) this.expanded.update((ids) => ids.filter((id) => id !== row.node.id));
    else this.expandIds([row.node.id]);
  }

  private expandIds(ids: readonly string[]): void {
    const open = new Set(this.expanded());
    const added = ids.filter((id) => !open.has(id));
    if (added.length === 0) return;
    this.expanded.set([...this.expanded(), ...added]);
    for (const row of this.rows()) {
      if (added.includes(row.node.id) && row.node.hasChildren && row.node.children === undefined) this.onLoadChildren.emit(row.node);
    }
  }

  /**
   * Single: this node only. Multi: in or out, like a checkbox. Extended: this node only, Ctrl or Cmd
   * puts it in or out, Shift takes the visible rows from the last pick to it.
   */
  private select(row: TreeRow<T>, event: MouseEvent | KeyboardEvent): void {
    const { node } = row;
    const mode = this.selectionMode();
    const max = this.maxSelection();
    if (mode === 'none' || node.selectable === false) return;
    if (mode === 'single') {
      if (this.selected().length !== 1 || this.selected()[0] !== node.id) this.selected.set([node.id]);
      return;
    }
    const key = event instanceof KeyboardEvent && event.key === 'Enter';
    if (mode === 'extended' && !key && event.shiftKey && this.anchorId) {
      const range = treeRangeSelection(this.rows(), this.anchorId, node.id, max);
      if (range) {
        this.selected.set(range);
        if (!range.includes(node.id)) this.refuse(node);
        return;
      }
    }
    if (mode === 'multi' || (!key && (event.ctrlKey || event.metaKey))) {
      const next = toggleTreeSelection(this.selected(), node.id, max);
      if (next === this.selected()) this.refuse(node);
      else this.selected.set(next);
    } else {
      this.selected.set([node.id]);
    }
    this.anchorId = node.id;
  }

  private refuse(node: OxTreeNode<T>): void {
    const max = this.maxSelection();
    if (max === null) return;
    this.announce('limit', { max });
    this.onSelectionLimit.emit({ node, max });
  }

  /** Moves the focus to a node, once it is drawn. */
  focus(id: string): void {
    this.focusId.set(id);
    afterNextRender(() => this.host.querySelector<HTMLElement>(`#${CSS.escape(this.domId(id))}`)?.focus(), { injector: this.injector });
  }

  private readTexts(): Readonly<Record<TextKey, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as TextKey[]).map((name) => {
        const value = (SHOWN.includes(name) ? top : aria)[TREE_TRANSLATION_KEYS[name]];
        return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
      }),
    ) as Record<TextKey, string>;
  }
}

/** Everything of `ox-tree`, for a standalone component's `imports`. */
export const OX_TREE_IMPORTS = [OxTree, OxTreeNodeTemplate, OxTreeActions, OxTreeIcon, OxTreeToggle] as const;
