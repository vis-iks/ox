import { CdkDrag, type CdkDragDrop, CdkDragPlaceholder, CdkDropList, CdkDropListGroup } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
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
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import type { MenuItem } from '@openng/optimus-ui/api';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import {
  type KanbanCard,
  type KanbanColumn,
  type KanbanDirection,
  type KanbanMove,
  type WipState,
  cardsByColumn,
  kanbanInitials,
  keyboardMove,
  moveToColumn,
  wipState,
} from './kanban-model';
import { KanbanStyle } from './kanban-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface KanbanPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  board?: Record<string, unknown>;
  column?: Record<string, unknown>;
  header?: Record<string, unknown>;
  toggle?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  title?: Record<string, unknown>;
  count?: Record<string, unknown>;
  limit?: Record<string, unknown>;
  list?: Record<string, unknown>;
  card?: Record<string, unknown>;
  cardTop?: Record<string, unknown>;
  cardFoot?: Record<string, unknown>;
  key?: Record<string, unknown>;
  cardTitle?: Record<string, unknown>;
  tag?: Record<string, unknown>;
  avatar?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  placeholder?: Record<string, unknown>;
  help?: Record<string, unknown>;
  live?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks, keys of Optimus's `translation`. The ones people only hear are
 * under `translation.aria` (`label`, `collapse`, `expand`, `countLabel`, `help`, `moveMenu`,
 * `moved`, `cannotMove`), the others are top-level. Placeholders: `{column}`, `{count}`, `{limit}`,
 * `{title}`, `{position}`.
 */
export const KANBAN_TRANSLATION_KEYS = {
  label: 'oxKanbanLabel',
  collapse: 'oxKanbanCollapse',
  expand: 'oxKanbanExpand',
  countLabel: 'oxKanbanCountLabel',
  help: 'oxKanbanHelp',
  moveMenu: 'oxKanbanMoveMenu',
  moved: 'oxKanbanMoved',
  cannotMove: 'oxKanbanCannotMove',
  atLimit: 'oxKanbanAtLimit',
  overLimit: 'oxKanbanOverLimit',
  dropHere: 'oxKanbanDropHere',
  moveTo: 'oxKanbanMoveTo',
  moveUp: 'oxKanbanMoveUp',
  moveDown: 'oxKanbanMoveDown',
} as const;

type TextKey = keyof typeof KANBAN_TRANSLATION_KEYS;
const SPOKEN: ReadonlySet<TextKey> = new Set(['label', 'collapse', 'expand', 'countLabel', 'help', 'moveMenu', 'moved', 'cannotMove']);

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  label: 'Board',
  collapse: 'Collapse {column}',
  expand: 'Expand {column}',
  countLabel: '{count} cards, limit {limit}',
  help: 'Arrow keys move between cards. Ctrl+arrow keys move the card; M opens Move to…; Enter selects.',
  moveMenu: 'Move card',
  moved: 'Moved {title} to {column}, position {position} of {count}.',
  cannotMove: 'The card cannot move further that way.',
  atLimit: 'At limit',
  overLimit: 'Over limit',
  dropHere: 'No cards — drop one here',
  moveTo: 'Move to {column}',
  moveUp: 'Move up',
  moveDown: 'Move down',
};

/** What a card slot gets: the card and where it stands. */
export interface KanbanCardView<C extends KanbanCard = KanbanCard> {
  /** The card; `let-card` reads it. */
  readonly $implicit: C;
  readonly card: C;
  readonly column: KanbanColumn;
  /** Its place in the column, from 0. */
  readonly index: number;
  readonly selected: boolean;
}

/** A column with its words resolved, for a slot that draws its header or its empty state. */
export interface KanbanColumnView<C extends KanbanCard = KanbanCard> {
  readonly column: KanbanColumn;
  readonly cards: readonly C[];
  /** The number of cards. */
  readonly count: number;
  /** The work-in-progress limit, `null` for none. */
  readonly limit: number | null;
  readonly wip: WipState;
  /** "At limit" or "Over limit" in words, `null` below the limit or without one. */
  readonly wipText: string | null;
  /** "3 /5", or just the count without a limit. */
  readonly countText: string;
  /** The count and limit for a screen reader: "3 cards, limit 5". */
  readonly countLabel: string;
  readonly collapsed: boolean;
}
export interface KanbanColumnContext<C extends KanbanCard = KanbanCard> {
  readonly $implicit: KanbanColumnView<C>;
  /** The text for an empty column ("No cards — drop one here"); the empty slot only. */
  readonly text: string;
}
export interface KanbanCardContext {
  readonly $implicit: KanbanCard;
  readonly card: KanbanCard;
  readonly column: KanbanColumn;
  readonly index: number;
  readonly selected: boolean;
}

/**
 * Draws what is inside a card, in place of the default key, title, tags and avatar. The card keeps
 * its element, with its role, focus, keys, drag and selection.
 */
@Directive({ selector: 'ng-template[oxKanbanCard]' })
export class OxKanbanCard {
  readonly template = inject<TemplateRef<KanbanCardContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxKanbanCard, context: unknown): context is KanbanCardContext {
    void context;
    return true;
  }
}

/**
 * Draws a column's header content (title, count, limit state), in place of the default. The
 * collapse button stays. Say the limit state in words: colour alone does not reach everyone.
 */
@Directive({ selector: 'ng-template[oxKanbanColumnHeader]' })
export class OxKanbanColumnHeader {
  readonly template = inject<TemplateRef<KanbanColumnContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxKanbanColumnHeader, context: unknown): context is KanbanColumnContext {
    void context;
    return true;
  }
}

/** Draws what an open column with no cards shows, in place of "No cards — drop one here". The column stays a drop target. */
@Directive({ selector: 'ng-template[oxKanbanEmpty]' })
export class OxKanbanEmpty {
  readonly template = inject<TemplateRef<KanbanColumnContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxKanbanEmpty, context: unknown): context is KanbanColumnContext {
    void context;
    return true;
  }
}

const KANBAN_INSTANCE = new InjectionToken<OxKanban>('KANBAN_INSTANCE');

const ARROWS: Readonly<Record<string, KanbanDirection>> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
};

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A board of columns of cards with work-in-progress limits (count, *at limit*, *over limit*),
 * collapsible columns, and drag and drop within and between columns (the CDK). Every drag has a
 * keyboard path: on a focused card Ctrl+Arrow moves it (up and down in the column, left and right
 * to the next column) and `M` opens *Move to…*; the arrows alone move the focus, Enter selects.
 * Moves are announced and emitted, never applied: the parent applies them (`applyKanbanMove`).
 * The card, the column header and the empty column are slots.
 *
 * ```html
 * <ox-kanban [columns]="columns" [cards]="cards()" (onMove)="cards.set(applyKanbanMove(cards(), $event))">
 *   <ng-template oxKanbanCard let-card><strong>{{ card.title }}</strong></ng-template>
 * </ox-kanban>
 * ```
 */
@Component({
  selector: 'ox-kanban',
  imports: [Bind, Button, Menu, Tooltip, NgTemplateOutlet, CdkDrag, CdkDragPlaceholder, CdkDropList, CdkDropListGroup],
  template: `
    <ng-template #defaultCard let-card>
      @if (card.key) {
        <span [class]="cx('cardTop')" [pBind]="ptm('cardTop')">
          <span [class]="cx('key')" [pBind]="ptm('key')">{{ card.key }}</span>
        </span>
      }
      <span [class]="cx('cardTitle')" [pBind]="ptm('cardTitle')">{{ card.title }}</span>
      @if (card.assignee || card.tags?.length) {
        <span [class]="cx('cardFoot')" [pBind]="ptm('cardFoot')">
          @for (tag of card.tags ?? []; track $index) {
            <span [class]="cx('tag')" [pBind]="ptm('tag')">{{ tag }}</span>
          }
          @if (card.assignee; as assignee) {
            <span [class]="cx('avatar')" [pBind]="ptm('avatar')" [attr.title]="assignee" [attr.aria-label]="assignee" role="img">{{ initials(assignee) }}</span>
          }
        </span>
      }
    </ng-template>

    <div [class]="cx('board')" [pBind]="ptm('board')" cdkDropListGroup role="group" [attr.aria-label]="ariaLabel() ?? texts().label">
      @for (col of view(); track col.column.id) {
        <section [class]="cx('column', { collapsed: col.collapsed })" [pBind]="ptm('column')" [attr.aria-label]="col.column.title" [attr.data-column]="col.column.id" [attr.data-wip]="col.wip">
          <header [class]="cx('header')" [pBind]="ptm('header')">
            <span [class]="cx('toggle')" [pBind]="ptm('toggle')">
              <p-button
                type="button"
                size="small"
                severity="secondary"
                [text]="true"
                [rounded]="true"
                [autofocus]="false"
                [buttonProps]="noAutofocus"
                [pTooltip]="fill(col.collapsed ? texts().expand : texts().collapse, { column: col.column.title })"
                tooltipPosition="top"
                [showDelay]="150"
                [icon]="col.collapsed ? 'pi pi-chevron-right' : 'pi pi-chevron-down'"
                [ariaLabel]="fill(col.collapsed ? texts().expand : texts().collapse, { column: col.column.title })"
                (onClick)="toggleColumn(col.column.id)"
              />
            </span>
            @if (ownColumnHeader(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: col, text: '' }" />
            } @else {
              <h3 [class]="cx('heading')" [pBind]="ptm('heading')">
                <span [class]="cx('title')" [pBind]="ptm('title')">{{ col.column.title }}</span>
              </h3>
              <span [class]="cx('count')" [pBind]="ptm('count')" [attr.aria-label]="col.countLabel">{{ col.countText }}</span>
              @if (col.wipText) {
                <span [class]="cx('limit', { over: col.wip === 'over' })" [pBind]="ptm('limit')">
                  <i [class]="col.wip === 'over' ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle'" aria-hidden="true"></i>
                  {{ col.wipText }}
                </span>
              }
            }
          </header>
          <div
            [class]="cx('list')"
            [pBind]="ptm('list')"
            cdkDropList
            [cdkDropListData]="col.column.id"
            [cdkDropListEnterPredicate]="canEnter"
            (cdkDropListDropped)="onDrop($event)"
            role="listbox"
            [attr.aria-label]="col.column.title"
            [attr.aria-describedby]="uid + '-help'"
          >
            @if (!col.collapsed) {
              @for (card of col.cards; track card.id; let i = $index) {
                <div
                  [class]="cx('card')"
                  [pBind]="ptm('card')"
                  cdkDrag
                  [cdkDragData]="card.id"
                  role="option"
                  [attr.data-card-id]="card.id"
                  [attr.aria-selected]="card.id === selectedId()"
                  [tabindex]="tabStop() === card.id ? 0 : -1"
                  (click)="select(card.id)"
                  (keydown)="onCardKey($event, card)"
                  (contextmenu)="$event.preventDefault(); openMoveMenu($event, card)"
                >
                  <ng-container
                    [ngTemplateOutlet]="ownCard() ?? defaultCard"
                    [ngTemplateOutletContext]="{ $implicit: card, card, column: col.column, index: i, selected: card.id === selectedId() }"
                  />
                  <div *cdkDragPlaceholder [class]="cx('placeholder')" [pBind]="ptm('placeholder')"></div>
                </div>
              } @empty {
                @if (ownEmpty(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: col, text: texts().dropHere }" />
                } @else {
                  <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().dropHere }}</p>
                }
              }
            }
          </div>
        </section>
      }
    </div>
    <p [class]="cx('help')" [pBind]="ptm('help')" [id]="uid + '-help'">{{ texts().help }}</p>
    <div [class]="cx('live')" [pBind]="ptm('live')" aria-live="polite" role="status">{{ announcement() }}</div>
    <p-menu #menu [model]="menuItems()" [popup]="true" appendTo="body" [ariaLabel]="texts().moveMenu" />
  `,
  providers: [KanbanStyle, { provide: KANBAN_INSTANCE, useExisting: OxKanban }, { provide: PARENT_INSTANCE, useExisting: OxKanban }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxKanban<C extends KanbanCard = KanbanCard> extends BaseComponent<KanbanPassThrough> {
  componentName = 'OxKanban';
  $pcOxKanban: OxKanban | undefined = inject(KANBAN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(KanbanStyle);

  /** The columns in order, each with an `id` and a `title` (already translated) and an optional `wipLimit`. */
  readonly columns = input<readonly KanbanColumn[]>([]);
  /** Every card, in board order: a card belongs to the column its `columnId` names. */
  readonly cards = input<readonly C[]>([]);
  /** The `id` of the selected card; the parent sets it from `onSelect` (or leaves it `null`). */
  readonly selectedId = input<string | null>(null);
  /** The `id`s of the collapsed columns; two-way. */
  readonly collapsed = model<readonly string[]>([]);
  /** Refuse drops that would take a column over its limit; otherwise the column is only shown as over. */
  readonly enforceWip = input(false, { transform: booleanAttribute });
  /** The accessible name of the board (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A card moved, by drag or by key. The parent applies it (`applyKanbanMove`). */
  readonly onMove = output<KanbanMove>();
  /** A card was clicked or picked with Enter or Space; carries its `id`. */
  readonly onSelect = output<string>();

  /** `oxKanbanCard` as an input, for a wrapper that passes its own content on. */
  readonly cardTemplate = input<TemplateRef<KanbanCardContext> | null>(null);
  /** `oxKanbanColumnHeader` as an input, for a wrapper that passes its own content on. */
  readonly columnHeaderTemplate = input<TemplateRef<KanbanColumnContext> | null>(null);
  /** `oxKanbanEmpty` as an input, for a wrapper that passes its own content on. */
  readonly emptyTemplate = input<TemplateRef<KanbanColumnContext> | null>(null);

  private readonly cardSlot = contentChild(OxKanbanCard);
  private readonly headerSlot = contentChild(OxKanbanColumnHeader);
  private readonly emptySlot = contentChild(OxKanbanEmpty);
  protected readonly ownCard = computed(() => this.cardTemplate() ?? this.cardSlot()?.template ?? null);
  protected readonly ownColumnHeader = computed(() => this.columnHeaderTemplate() ?? this.headerSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);

  private readonly menu = viewChild(Menu);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly uid = `ox-kanban-${nextId++}`;
  protected readonly announcement = signal('');
  protected readonly menuItems = signal<MenuItem[]>([]);
  private readonly focusedId = signal<string | null>(null);
  /** Optimus binds `pAutoFocus` to `autofocus || buttonProps?.autofocus`, and writes `autofocus` when that is undefined. */
  protected readonly noAutofocus = { autofocus: false };
  protected readonly fill = fill;
  protected readonly initials = kanbanInitials;

  /** The columns with their cards, limit state and words, as the board draws them. */
  protected readonly view = computed<readonly KanbanColumnView<C>[]>(() => {
    const texts = this.texts();
    const byColumn = cardsByColumn(this.columns(), this.cards());
    const collapsed = new Set(this.collapsed());
    return this.columns().map((column) => {
      const cards = byColumn.get(column.id) ?? [];
      const limit = column.wipLimit ?? null;
      const wip = wipState(cards.length, limit);
      return {
        column,
        cards,
        count: cards.length,
        limit,
        wip,
        wipText: wip === 'over' ? texts.overLimit : wip === 'at' ? texts.atLimit : null,
        countText: limit ? `${cards.length} /${limit}` : String(cards.length),
        countLabel: fill(texts.countLabel, { count: cards.length, limit: limit ?? '—' }),
        collapsed: collapsed.has(column.id),
      };
    });
  });

  /** The one card in the tab order: the one last focused, else the selected one, else the first. */
  protected readonly tabStop = computed(() => {
    const visible = this.view()
      .filter((c) => !c.collapsed)
      .flatMap((c) => c.cards.map((card) => card.id));
    const focused = this.focusedId();
    if (focused && visible.includes(focused)) return focused;
    const selected = this.selectedId();
    if (selected && visible.includes(selected)) return selected;
    return visible[0] ?? null;
  });

  /** Drop predicate: with `enforceWip`, a full column takes no new card. */
  protected readonly canEnter = (drag: CdkDrag<string>, drop: CdkDropList<string>): boolean => {
    if (!this.enforceWip()) return true;
    const column = this.view().find((c) => c.column.id === drop.data);
    if (!column || column.cards.some((card) => card.id === drag.data)) return true;
    return wipState(column.cards.length + 1, column.limit) !== 'over';
  };

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected toggleColumn(id: string): void {
    this.collapsed.update((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  protected onDrop(event: CdkDragDrop<string, string, string>): void {
    const fromColumn = event.previousContainer.data;
    const toColumn = event.container.data;
    if (fromColumn === toColumn && event.previousIndex === event.currentIndex) return;
    const target = this.view().find((c) => c.column.id === toColumn);
    // A collapsed column shows no cards: what lands on it goes to its end.
    const toIndex = target?.collapsed ? target.cards.length : event.currentIndex;
    this.emitMove({ cardId: event.item.data, fromColumn, toColumn, fromIndex: event.previousIndex, toIndex }, false);
  }

  protected onCardKey(event: KeyboardEvent, card: C): void {
    if (event.target !== event.currentTarget) return;
    const ctrl = event.ctrlKey || event.metaKey;
    const direction = ARROWS[event.key];
    if (direction && ctrl && !event.altKey) {
      event.preventDefault();
      const move = keyboardMove(this.columns(), this.cards(), card.id, direction);
      if (move) this.emitMove(move, true);
      else this.say(this.texts().cannotMove);
      return;
    }
    if (direction && !ctrl && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      this.moveFocus(card, direction);
      return;
    }
    if ((event.key === 'm' || event.key === 'M') && !ctrl && !event.altKey) {
      event.preventDefault();
      this.openMoveMenu(event, card);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(card.id);
    }
  }

  protected select(id: string): void {
    this.focusedId.set(id);
    this.onSelect.emit(id);
  }

  protected openMoveMenu(event: Event, card: C): void {
    const texts = this.texts();
    const columnCards = this.view().find((c) => c.column.id === card.columnId)?.cards ?? [];
    const index = columnCards.findIndex((c) => c.id === card.id);
    const items: MenuItem[] = this.columns()
      .filter((column) => column.id !== card.columnId)
      .map((column) => ({
        label: fill(texts.moveTo, { column: column.title }),
        icon: 'pi pi-arrow-right',
        command: () => {
          const move = moveToColumn(this.columns(), this.cards(), card.id, column.id);
          if (move) this.emitMove(move, true);
        },
      }));
    items.push(
      { separator: true },
      { label: texts.moveUp, icon: 'pi pi-arrow-up', disabled: index <= 0, command: () => this.keyMove(card.id, 'up') },
      { label: texts.moveDown, icon: 'pi pi-arrow-down', disabled: index >= columnCards.length - 1, command: () => this.keyMove(card.id, 'down') },
    );
    this.menuItems.set(items);
    this.menu()?.toggle(event);
  }

  private keyMove(cardId: string, direction: KanbanDirection): void {
    const move = keyboardMove(this.columns(), this.cards(), cardId, direction);
    if (move) this.emitMove(move, true);
  }

  private emitMove(move: KanbanMove, refocus: boolean): void {
    this.onMove.emit(move);
    const card = this.cards().find((c) => c.id === move.cardId);
    const column = this.columns().find((c) => c.id === move.toColumn);
    const count = (this.view().find((c) => c.column.id === move.toColumn)?.cards.length ?? 0) + (move.fromColumn === move.toColumn ? 0 : 1);
    this.say(fill(this.texts().moved, { title: card?.title ?? move.cardId, column: column?.title ?? move.toColumn, position: move.toIndex + 1, count }));
    if (!refocus) return;
    this.focusedId.set(move.cardId);
    afterNextRender(() => this.focusCard(move.cardId), { injector: this.injector });
  }

  private moveFocus(card: C, direction: KanbanDirection): void {
    const columns = this.view().filter((c) => !c.collapsed);
    const ci = columns.findIndex((c) => c.column.id === card.columnId);
    if (ci < 0) return;
    const index = columns[ci].cards.findIndex((c) => c.id === card.id);
    let target: C | undefined;
    if (direction === 'up') target = columns[ci].cards[index - 1];
    else if (direction === 'down') target = columns[ci].cards[index + 1];
    else {
      const step = direction === 'left' ? -1 : 1;
      for (let i = ci + step; i >= 0 && i < columns.length && !target; i += step) {
        const cards = columns[i].cards;
        target = cards[Math.min(index, cards.length - 1)];
      }
    }
    if (target) {
      this.focusedId.set(target.id);
      this.focusCard(target.id);
    }
  }

  private focusCard(id: string): void {
    this.host.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(id)}"]`)?.focus();
  }

  private say(text: string): void {
    this.announcement.set('');
    setTimeout(() => this.announcement.set(text), 50);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.has(key) ? aria : translation)[KANBAN_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
