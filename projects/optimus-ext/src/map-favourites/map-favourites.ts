import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChild,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { FormsModule } from '@angular/forms';
import { MAP_CONTROLLER, type MapController, fillText } from 'optimus-ext/geo';
import { OxReorderList, type ReorderMove } from 'optimus-ext/reorder-list';
import { map as mapTo } from 'rxjs';
import {
  FAVOURITE_COLORS,
  FAVOURITE_ICONS,
  type FavouriteChange,
  type FavouriteItem,
  type FavouriteList,
  type FavouriteView,
  listCounts,
  nextListLook,
  placesInList,
  viewSummary,
} from './map-favourites-model';
import { MapFavouritesStyle } from './map-favourites-style';
import { readFavouriteTexts } from './map-favourites-texts';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface MapFavouritesPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  tabs?: Record<string, unknown>;
  filters?: Record<string, unknown>;
  filter?: Record<string, unknown>;
  body?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  row?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  title?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  tools?: Record<string, unknown>;
  handle?: Record<string, unknown>;
  edit?: Record<string, unknown>;
  looks?: Record<string, unknown>;
  swatch?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  buttons?: Record<string, unknown>;
  add?: Record<string, unknown>;
  undo?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  hidden?: Record<string, unknown>;
}

/** What a list is made or changed into. */
export interface FavouriteListDraft {
  /** The id of the list being changed; `null` for a new list. */
  readonly id: string | null;
  readonly name: string;
  readonly color: string;
  readonly icon: string;
}

/** A view to save: the name given, and the camera of the map it sits in. */
export interface FavouriteViewDraft {
  readonly name: string;
  readonly camera: FavouriteView['camera'];
}

/** Which part is open. */
export type FavouritesTab = 'places' | 'lists' | 'views';

/** What the row template gets: the saved place and the lists it is in. */
export interface FavouriteRowContext<T = unknown> {
  readonly $implicit: FavouriteItem<T>;
  readonly lists: readonly FavouriteList[];
}

/** Draws what is inside a saved place's row, in place of the icon, title and subtitle. The row's button, the remove button and the keys stay. */
@Directive({ selector: 'ng-template[oxMapFavouritesRow]' })
export class OxMapFavouritesRow<T = unknown> {
  readonly template = inject<TemplateRef<FavouriteRowContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(_directive: OxMapFavouritesRow<T>, context: unknown): context is FavouriteRowContext<T> {
    void context;
    return true;
  }
}

const MAP_FAVOURITES_INSTANCE = new InjectionToken<OxMapFavourites>('MAP_FAVOURITES_INSTANCE');
let nextId = 0;

/**
 * What a person keeps from a map: saved places (filtered by list), the lists themselves (a colour,
 * an icon, a name, an order you can change by dragging or with Alt+arrows) and saved views (a camera
 * with a name). It owns nothing: your data goes in, every change comes out (`onListCreate`,
 * `onListChange`, `onListMove`, `onViewSave`, `onRemove`), and a removal is offered back as an undo
 * bar for a few seconds (`onUndo`, with the same `FavouriteChange`). Inside `ox-map`, picking a
 * place or a view moves the map there.
 *
 * ```html
 * <ox-map-favourites [items]="items()" [lists]="lists()" [views]="views()" (onRemove)="remove($event)" (onUndo)="restore($event)" />
 * ```
 */
@Component({
  selector: 'ox-map-favourites',
  imports: [Bind, NgTemplateOutlet, FormsModule, ButtonModule, InputText, SelectButton, CdkDropList, CdkDrag, CdkDragHandle, OxReorderList],
  template: `
    @let texts = texts$();
    <div [class]="cx('tabs')" [pBind]="ptm('tabs')">
      <p-selectbutton
        size="small"
        [options]="tabs()"
        optionLabel="label"
        optionValue="value"
        [allowEmpty]="false"
        [ngModel]="tab()"
        (ngModelChange)="tab.set($event); editing.set(null)"
        [ariaLabel]="ariaLabel() ?? texts.label"
      />
    </div>
    @if (removed(); as change) {
      <div [class]="cx('undo')" [pBind]="ptm('undo')" role="status">
        <span>{{ fill(texts.removed, change.name) }}</span>
        <p-button type="button" size="small" [text]="true" [label]="texts.undo" (onClick)="undo(change)" />
      </div>
    }
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @switch (tab()) {
        @case ('places') {
          @if (lists().length) {
            <div [class]="cx('filters')" [pBind]="ptm('filters')" role="group" [attr.aria-label]="texts.tabLists">
              <button type="button" [class]="cx('filter')" [pBind]="ptm('filter')" [attr.aria-pressed]="activeList() === null" (click)="activeList.set(null)">{{ texts.allPlaces }} {{ items().length }}</button>
              @for (list of lists(); track list.id) {
                <button type="button" [class]="cx('filter')" [pBind]="ptm('filter')" [attr.aria-pressed]="activeList() === list.id" [style.--ox-fav-color]="list.color ?? null" (click)="activeList.set(list.id)">
                  <i [class]="list.icon ?? 'pi pi-star'" aria-hidden="true"></i>{{ list.name }} {{ counts()[list.id] }}
                </button>
              }
            </div>
          }
          @if (shown().length) {
            <ul [class]="cx('list')" [pBind]="ptm('list')">
              @for (item of shown(); track item.id) {
                <li [class]="cx('item')" [pBind]="ptm('item')" [attr.data-place]="item.id">
                  @if (item.href) {
                    <a [class]="cx('row')" [pBind]="ptm('row')" [href]="item.href" (click)="pick($event, item)"><ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="{ $implicit: item, lists: lists() }" /></a>
                  } @else {
                    <button type="button" [class]="cx('row')" [pBind]="ptm('row')" (click)="pick($event, item)"><ng-container [ngTemplateOutlet]="activeRow()" [ngTemplateOutletContext]="{ $implicit: item, lists: lists() }" /></button>
                  }
                  <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="fill(texts.remove, item.title)" (onClick)="remove('place', item.id, item.title)" />
                </li>
              }
            </ul>
          } @else {
            <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts.emptyPlaces }}</p>
          }
        }
        @case ('lists') {
          <ul [class]="cx('list')" [pBind]="ptm('list')" cdkDropList [oxReorderList]="listIds()" (onReorder)="onListMove.emit($event)">
            @for (list of lists(); track list.id) {
              @if (editing() === list.id) {
                <li [class]="cx('item')" [pBind]="ptm('item')" cdkDrag cdkDragDisabled>
                  <ng-container [ngTemplateOutlet]="form" [ngTemplateOutletContext]="{ $implicit: list.id }" />
                </li>
              } @else {
                <li [class]="cx('item')" [pBind]="ptm('item')" cdkDrag [attr.data-list]="list.id" [attr.data-reorder-label]="list.name">
                  <span [class]="cx('handle')" [pBind]="ptm('handle')" cdkDragHandle aria-hidden="true"><i class="pi pi-bars"></i></span>
                  <span [class]="cx('row')" [pBind]="ptm('row')" [style.--ox-fav-color]="list.color ?? null">
                    <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true"><i [class]="list.icon ?? 'pi pi-star'"></i></span>
                    <span [class]="cx('text')" [pBind]="ptm('text')">
                      <span [class]="cx('title')" [pBind]="ptm('title')">{{ list.name }}</span>
                      <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ fill(texts.count, '', counts()[list.id]) }}</span>
                    </span>
                  </span>
                  <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="fill(texts.edit, list.name)" (onClick)="edit(list)" />
                  <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="fill(texts.remove, list.name)" (onClick)="remove('list', list.id, list.name)" />
                </li>
              }
            } @empty {
              <li><p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts.emptyLists }}</p></li>
            }
          </ul>
          @if (editing() === 'new') {
            <ng-container [ngTemplateOutlet]="form" [ngTemplateOutletContext]="{ $implicit: 'new' }" />
          } @else {
            <div [class]="cx('add')" [pBind]="ptm('add')">
              <p-button type="button" size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" [label]="texts.newList" (onClick)="edit(null)" />
            </div>
          }
        }
        @case ('views') {
          @if (views().length) {
            <ul [class]="cx('list')" [pBind]="ptm('list')">
              @for (view of views(); track view.id) {
                <li [class]="cx('item')" [pBind]="ptm('item')" [attr.data-view]="view.id">
                  @if (renamingView() === view.id) {
                    <div [class]="cx('add')" [pBind]="ptm('add')" style="flex: 1 1 auto">
                      <input pInputText [value]="draftName()" [attr.aria-label]="fill(texts.rename, view.name)" (input)="draftName.set($any($event.target).value)" (keydown.enter)="renameView(view)" (keydown.escape)="renamingView.set(null)" />
                      <p-button type="button" size="small" [label]="texts.save" [disabled]="!draftName().trim()" (onClick)="renameView(view)" />
                    </div>
                  } @else {
                    <button type="button" [class]="cx('row')" [pBind]="ptm('row')" (click)="goTo(view)">
                      <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true"><i class="pi pi-compass"></i></span>
                      <span [class]="cx('text')" [pBind]="ptm('text')">
                        <span [class]="cx('title')" [pBind]="ptm('title')">{{ view.name }}</span>
                        <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ summary(view) }}</span>
                      </span>
                    </button>
                    <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="fill(texts.rename, view.name)" (onClick)="renamingView.set(view.id); draftName.set(view.name)" />
                    <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="fill(texts.remove, view.name)" (onClick)="remove('view', view.id, view.name)" />
                  }
                </li>
              }
            </ul>
          } @else {
            <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts.emptyViews }}</p>
          }
          @if (canSaveView()) {
            <div [class]="cx('add')" [pBind]="ptm('add')">
              <input pInputText [value]="viewDraft()" [placeholder]="texts.viewName" [attr.aria-label]="texts.viewName" (input)="viewDraft.set($any($event.target).value)" (keydown.enter)="saveView()" />
              <p-button type="button" size="small" icon="pi pi-bookmark" [label]="texts.saveView" [disabled]="!viewDraft().trim()" (onClick)="saveView()" />
            </div>
          }
        }
      }
    </div>

    <ng-template #form let-id>
      <div [class]="cx('edit')" [pBind]="ptm('edit')" role="group" [attr.aria-label]="texts.newList">
        <input pInputText [value]="draftName()" [placeholder]="texts.listName" [attr.aria-label]="texts.listName" (input)="draftName.set($any($event.target).value)" (keydown.enter)="saveList()" (keydown.escape)="editing.set(null)" />
        <div [class]="cx('looks')" [pBind]="ptm('looks')" role="group" [attr.aria-label]="texts.colour">
          @for (color of colors(); track color) {
            <button type="button" [class]="cx('swatch')" [pBind]="ptm('swatch')" [style.--ox-fav-color]="color" [attr.aria-pressed]="draftColor() === color" [attr.aria-label]="color" (click)="draftColor.set(color)"><span [class]="cx('dot')" [pBind]="ptm('dot')"></span></button>
          }
        </div>
        <div [class]="cx('looks')" [pBind]="ptm('looks')" role="group" [attr.aria-label]="texts.icon">
          @for (icon of icons(); track icon) {
            <button type="button" [class]="cx('swatch')" [pBind]="ptm('swatch')" [attr.aria-pressed]="draftIcon() === icon" [attr.aria-label]="icon" (click)="draftIcon.set(icon)"><i [class]="icon" aria-hidden="true"></i></button>
          }
        </div>
        <div [class]="cx('buttons')" [pBind]="ptm('buttons')">
          <p-button type="button" size="small" [label]="texts.save" [disabled]="!draftName().trim()" (onClick)="saveList()" />
          <p-button type="button" size="small" severity="secondary" [text]="true" [label]="texts.cancel" (onClick)="editing.set(null)" />
        </div>
      </div>
    </ng-template>

    <ng-template #defaultRow let-item>
      <span [class]="cx('icon')" [pBind]="ptm('icon')" [style.--ox-fav-color]="item.color ?? null" aria-hidden="true"><i [class]="item.icon ?? 'pi pi-star'"></i></span>
      <span [class]="cx('text')" [pBind]="ptm('text')">
        <span [class]="cx('title')" [pBind]="ptm('title')">{{ item.title }}</span>
        @if (item.subtitle ?? item.address; as line) {
          <span [class]="cx('meta')" [pBind]="ptm('meta')">{{ line }}</span>
        }
      </span>
    </ng-template>
  `,
  providers: [MapFavouritesStyle, { provide: MAP_FAVOURITES_INSTANCE, useExisting: OxMapFavourites }, { provide: PARENT_INSTANCE, useExisting: OxMapFavourites }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxMapFavourites<T = unknown> extends BaseComponent<MapFavouritesPassThrough> {
  componentName = 'OxMapFavourites';
  $pcOxMapFavourites: OxMapFavourites | undefined = inject(MAP_FAVOURITES_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(MapFavouritesStyle);

  /** The saved places, each with the ids of the lists it is in. */
  readonly items = input<readonly FavouriteItem<T>[]>([]);
  /** The lists, in order. */
  readonly lists = input<readonly FavouriteList[]>([]);
  /** The saved views. */
  readonly views = input<readonly FavouriteView[]>([]);
  /** Which part is open; two-way. */
  readonly tab = model<FavouritesTab>('places');
  /** The list the places are narrowed to; `null` shows all of them; two-way. */
  readonly activeList = model<string | null>(null);
  /** The colours a list can take. */
  readonly colors = input<readonly string[]>(FAVOURITE_COLORS);
  /** The icons a list can take. */
  readonly icons = input<readonly string[]>(FAVOURITE_ICONS);
  /** How long the undo bar waits after a removal, ms. */
  readonly undoMs = input(8000);
  /** Moves the map to a picked place or view, when there is one. */
  readonly flyOnSelect = input(true);
  /** The zoom a picked place flies to. */
  readonly selectZoom = input(16);
  /** The map whose camera "Save this view" takes, when the panel is not inside `ox-map`. */
  readonly map = input<MapController | null>(null);
  /** The panel's accessible name (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** `oxMapFavouritesRow` as an input, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<FavouriteRowContext<T>> | null>(null);

  /** A saved place was picked. A plain click on a link row is this; a modified click opens the page. */
  readonly onSelect = output<FavouriteItem<T>>();
  /** Something was removed from the panel: take it out of your data; the undo bar is on for `undoMs`. */
  readonly onRemove = output<FavouriteChange>();
  /** Undo was pressed: put back what `onRemove` took. */
  readonly onUndo = output<FavouriteChange>();
  /** A new list was made. */
  readonly onListCreate = output<FavouriteListDraft>();
  /** A list was renamed or given another colour or icon. */
  readonly onListChange = output<FavouriteListDraft>();
  /** A list was moved by drag or by key; apply it with `applyReorder`. */
  readonly onListMove = output<ReorderMove>();
  /** "Save this view" was pressed. */
  readonly onViewSave = output<FavouriteViewDraft>();
  /** A saved view was picked. */
  readonly onViewSelect = output<FavouriteView>();
  /** A saved view was renamed. */
  readonly onViewRename = output<{ readonly id: string; readonly name: string }>();

  private readonly rowChild = contentChild(OxMapFavouritesRow);
  private readonly injected = inject(MAP_CONTROLLER, { optional: true });
  private readonly controller = computed(() => this.map() ?? this.injected);
  protected readonly uid = `ox-map-favourites-${nextId++}`;
  protected readonly texts$ = toSignal(this.config.translationObserver.pipe(mapTo(() => readFavouriteTexts(this.config.translation))), { initialValue: readFavouriteTexts(this.config.translation) });
  protected readonly activeRow = computed(() => this.rowTemplate() ?? this.rowChild()?.template ?? this.defaultRowRef());
  private readonly defaultRowRef = viewChild.required<TemplateRef<FavouriteRowContext<T>>>('defaultRow');
  protected readonly tabs = computed(() => [
    { label: this.texts$().tabPlaces, value: 'places' },
    { label: this.texts$().tabLists, value: 'lists' },
    { label: this.texts$().tabViews, value: 'views' },
  ]);
  protected readonly counts = computed(() => listCounts(this.items(), this.lists()));
  protected readonly shown = computed(() => placesInList(this.items(), this.activeList()));
  protected readonly listIds = computed(() => this.lists().map((list) => list.id));
  protected readonly canSaveView = computed(() => this.controller()?.camera() != null);

  protected readonly editing = signal<string | 'new' | null>(null);
  protected readonly draftName = signal('');
  protected readonly draftColor = signal(FAVOURITE_COLORS[0]);
  protected readonly draftIcon = signal(FAVOURITE_ICONS[0]);
  protected readonly renamingView = signal<string | null>(null);
  protected readonly viewDraft = signal('');
  protected readonly removed = signal<FavouriteChange | null>(null);
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  constructor() {
    super();
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer()));
  }

  protected fill(text: string, name: string, n?: number): string {
    return fillText(text, { name, n: n ?? 0 });
  }

  protected summary(view: FavouriteView): string {
    return viewSummary(view);
  }

  protected pick(event: MouseEvent, item: FavouriteItem<T>): void {
    if (item.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)) return;
    event.preventDefault();
    this.onSelect.emit(item);
    if (this.flyOnSelect()) this.controller()?.flyTo(item.position, this.selectZoom());
  }

  protected goTo(view: FavouriteView): void {
    this.onViewSelect.emit(view);
    if (this.flyOnSelect()) this.controller()?.flyTo(view.camera.center, view.camera.zoom);
  }

  protected remove(kind: FavouriteChange['kind'], id: string, name: string): void {
    const change: FavouriteChange = { kind, id, name };
    this.onRemove.emit(change);
    this.removed.set(change);
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.removed.set(null), this.undoMs()));
  }

  protected undo(change: FavouriteChange): void {
    clearTimeout(this.timer());
    this.removed.set(null);
    this.onUndo.emit(change);
  }

  protected edit(list: FavouriteList | null): void {
    const look = nextListLook(this.lists());
    this.editing.set(list?.id ?? 'new');
    this.draftName.set(list?.name ?? '');
    this.draftColor.set(list?.color ?? look.color);
    this.draftIcon.set(list?.icon ?? look.icon);
  }

  protected saveList(): void {
    const name = this.draftName().trim();
    const id = this.editing();
    if (!name || id === null) return;
    const draft: FavouriteListDraft = { id: id === 'new' ? null : id, name, color: this.draftColor(), icon: this.draftIcon() };
    (draft.id === null ? this.onListCreate : this.onListChange).emit(draft);
    this.editing.set(null);
  }

  protected renameView(view: FavouriteView): void {
    const name = this.draftName().trim();
    this.renamingView.set(null);
    if (name && name !== view.name) this.onViewRename.emit({ id: view.id, name });
  }

  protected saveView(): void {
    const name = this.viewDraft().trim();
    const camera = this.controller()?.camera();
    if (!name || !camera) return;
    this.onViewSave.emit({ name, camera: { center: camera.center, zoom: Math.round(camera.zoom * 100) / 100, bearing: camera.bearing, pitch: camera.pitch } });
    this.viewDraft.set('');
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
