import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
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
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxReorderList, type ReorderMove } from 'optimus-ext/reorder-list';
import { map } from 'rxjs';
import {
  type ChecklistAdd,
  type ChecklistItem,
  type ChecklistRename,
  type ChecklistReorder,
  type ChecklistToggle,
  type DueState,
  checklistProgress,
  childrenOf,
  dueState,
} from './checklist-model';
import { ChecklistStyle } from './checklist-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ChecklistPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  progress?: Record<string, unknown>;
  progressText?: Record<string, unknown>;
  bar?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  row?: Record<string, unknown>;
  grip?: Record<string, unknown>;
  checkbox?: Record<string, unknown>;
  main?: Record<string, unknown>;
  text?: Record<string, unknown>;
  rename?: Record<string, unknown>;
  meta?: Record<string, unknown>;
  due?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  add?: Record<string, unknown>;
  addIcon?: Record<string, unknown>;
  input?: Record<string, unknown>;
  help?: Record<string, unknown>;
}

/**
 * The texts it shows and speaks, keys of Optimus's `translation`. The spoken ones are under
 * `translation.aria` (`label`, `progressLabel`, `subtasksOf`, `newItem`, `newSubtask`, `rename`,
 * `renameLabel`, `addSubtask`, `remove`, `help`), the others are top-level. Placeholders:
 * `{done}`, `{total}`, `{percent}`, `{text}`, `{date}`.
 */
export const CHECKLIST_TRANSLATION_KEYS = {
  label: 'oxChecklistLabel',
  progressLabel: 'oxChecklistProgressLabel',
  subtasksOf: 'oxChecklistSubtasksOf',
  newItem: 'oxChecklistNewItem',
  newSubtask: 'oxChecklistNewSubtask',
  rename: 'oxChecklistRename',
  renameLabel: 'oxChecklistRenameLabel',
  addSubtask: 'oxChecklistAddSubtask',
  remove: 'oxChecklistRemove',
  help: 'oxChecklistHelp',
  progress: 'oxChecklistProgress',
  placeholder: 'oxChecklistPlaceholder',
  subtaskPlaceholder: 'oxChecklistSubtaskPlaceholder',
  add: 'oxChecklistAdd',
  overdue: 'oxChecklistOverdue',
  dueToday: 'oxChecklistDueToday',
  empty: 'oxChecklistEmpty',
} as const;

type TextKey = keyof typeof CHECKLIST_TRANSLATION_KEYS;
const SPOKEN: ReadonlySet<TextKey> = new Set(['label', 'progressLabel', 'subtasksOf', 'newItem', 'newSubtask', 'rename', 'renameLabel', 'addSubtask', 'remove', 'help']);

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  label: 'Checklist',
  progressLabel: '{percent}% done',
  subtasksOf: 'Subtasks of {text}',
  newItem: 'New item',
  newSubtask: 'New subtask of {text}',
  rename: 'Rename “{text}”',
  renameLabel: 'New text for “{text}”',
  addSubtask: 'Add a subtask to {text}',
  remove: 'Remove {text}',
  help: 'Alt+Up and Alt+Down move an item among its siblings; drag the grip with a pointer.',
  progress: '{done} of {total} done',
  placeholder: 'Add an item…',
  subtaskPlaceholder: 'Add a subtask…',
  add: 'Add',
  overdue: 'Overdue · {date}',
  dueToday: 'Due today',
  empty: 'Nothing on this checklist yet.',
};

/** An item with its words resolved, for a slot that draws its text or its meta line. */
export interface ChecklistItemView<T extends ChecklistItem = ChecklistItem> {
  /** The item; `let-item` reads it. */
  readonly $implicit: T;
  readonly item: T;
  /** True for a subtask. */
  readonly sub: boolean;
  /** The due date, formatted ("Apr 15"), `null` without one. */
  readonly due: string | null;
  /** Where the due date stands against `today`; `null` without a date or when done. */
  readonly dueState: DueState | null;
  /** The due date in words: "Overdue · Apr 3", "Due today", or the date; `null` without a date. */
  readonly dueText: string | null;
  /** The `id` of the item's checkbox: a `<label [for]>` in the slot ticks it. */
  readonly inputId: string;
  /** Opens the rename field for this item (the pencil does the same). */
  readonly rename: () => void;
}
export interface ChecklistItemContext {
  readonly $implicit: ChecklistItem;
  readonly item: ChecklistItem;
  readonly sub: boolean;
  readonly due: string | null;
  readonly dueState: DueState | null;
  readonly dueText: string | null;
  readonly inputId: string;
  readonly rename: () => void;
}

/**
 * Draws an item's text, in place of the default label. The checkbox, the grip and the actions stay;
 * call `rename()` from the slot to open the rename field (the default label does it on double-click).
 */
@Directive({ selector: 'ng-template[oxChecklistItem]' })
export class OxChecklistItem {
  readonly template = inject<TemplateRef<ChecklistItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxChecklistItem, context: unknown): context is ChecklistItemContext {
    void context;
    return true;
  }
}

/**
 * Draws the line under an item's text (a priority, an assignee, a due date), in place of the
 * default due date. Draw your own element, or nothing: the line takes no room when empty.
 */
@Directive({ selector: 'ng-template[oxChecklistMeta]' })
export class OxChecklistMeta {
  readonly template = inject<TemplateRef<ChecklistItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxChecklistMeta, context: unknown): context is ChecklistItemContext {
    void context;
    return true;
  }
}

interface ItemView {
  readonly item: ChecklistItem;
  readonly due: string | null;
  readonly dueState: DueState | null;
  readonly children: readonly ItemView[];
}

const CHECKLIST_INSTANCE = new InjectionToken<OxChecklist>('CHECKLIST_INSTANCE');
let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * A task checklist: items with a checkbox and a due date, one level of subtasks, progress (a bar and
 * "n of m done"), adding items and subtasks, renaming in place, removing, and reordering among
 * siblings by drag (the grip) or Alt+Up / Alt+Down (`oxReorderList`). Dumb: it emits what happened
 * and the parent changes the list. An item's text and the line under it are slots.
 *
 * ```html
 * <ox-checklist [items]="items()" today="2026-04-15" (onToggle)="toggle($event)" (onAdd)="add($event)" />
 * ```
 */
@Component({
  selector: 'ox-checklist',
  imports: [Bind, FormsModule, NgTemplateOutlet, CdkDrag, CdkDragHandle, CdkDropList, OxReorderList, Button, Checkbox, InputText, ProgressBar, Tooltip],
  template: `
    <ng-template #row let-view let-sub="sub">
      <div [class]="cx('row', { done: view.item.done })" [pBind]="ptm('row')">
        @if (editable()) {
          <svg viewBox="0 0 10 16" fill="currentColor" [class]="cx('grip')" [pBind]="ptm('grip')" cdkDragHandle aria-hidden="true">
            <circle cx="2.5" cy="3" r="1.25" /><circle cx="7.5" cy="3" r="1.25" /><circle cx="2.5" cy="8" r="1.25" /><circle cx="7.5" cy="8" r="1.25" /><circle cx="2.5" cy="13" r="1.25" /><circle cx="7.5" cy="13" r="1.25" />
          </svg>
        }
        <span [class]="cx('checkbox')" [pBind]="ptm('checkbox')">
          <p-checkbox
            [binary]="true"
            [inputId]="inputId(view.item.id)"
            [ariaLabel]="view.item.text"
            [ngModel]="view.item.done"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="onToggle.emit({ id: view.item.id, done: $event })"
          />
        </span>
        <span [class]="cx('main')" [pBind]="ptm('main')">
          @if (renaming() === view.item.id) {
            <input
              pInputText
              [class]="cx('rename')"
              [pBind]="ptm('rename')"
              [attr.aria-label]="fill(texts().renameLabel, { text: view.item.text })"
              [ngModel]="renameDraft()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="renameDraft.set($event ?? '')"
              (keydown.enter)="commitRename(view.item)"
              (keydown.escape)="cancelRename($event)"
              (focusout)="commitRename(view.item)"
            />
          } @else if (ownItem(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="contextOf(view, sub)" />
          } @else {
            <label [class]="cx('text')" [pBind]="ptm('text')" [for]="inputId(view.item.id)" (dblclick)="editable() && startRename(view.item, $event)">{{ view.item.text }}</label>
          }
          @if (ownMeta(); as own) {
            <span [class]="cx('meta')" [pBind]="ptm('meta')"><ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="contextOf(view, sub)" /></span>
          } @else if (view.due) {
            <span [class]="cx('meta')" [pBind]="ptm('meta')">
              <span [class]="cx('due')" [pBind]="ptm('due')" [attr.data-due]="view.dueState">
                @if (view.dueState === 'overdue') {
                  <i class="pi pi-exclamation-circle" aria-hidden="true"></i>
                }
                {{ dueText(view) }}
              </span>
            </span>
          }
        </span>
        @if (editable() && renaming() !== view.item.id) {
          <span [class]="cx('actions')" [pBind]="ptm('actions')">
            <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [autofocus]="false" [buttonProps]="noAutofocus" [ariaLabel]="fill(texts().rename, { text: view.item.text })" [pTooltip]="fill(texts().rename, { text: view.item.text })" tooltipPosition="top" [showDelay]="150" (onClick)="startRename(view.item)" />
            @if (!sub && subtasks()) {
              <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [autofocus]="false" [buttonProps]="noAutofocus" [ariaLabel]="fill(texts().addSubtask, { text: view.item.text })" [pTooltip]="fill(texts().addSubtask, { text: view.item.text })" tooltipPosition="top" [showDelay]="150" (onClick)="openSubtask(view.item.id)" />
            }
            <p-button type="button" size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [autofocus]="false" [buttonProps]="noAutofocus" [ariaLabel]="fill(texts().remove, { text: view.item.text })" [pTooltip]="fill(texts().remove, { text: view.item.text })" tooltipPosition="top" [showDelay]="150" (onClick)="onRemove.emit(view.item.id)" />
          </span>
        }
      </div>
    </ng-template>

    <div [class]="cx('progress')" [pBind]="ptm('progress')">
      <span [class]="cx('progressText')" [pBind]="ptm('progressText')">{{ fill(texts().progress, { done: progress().done, total: progress().total }) }}</span>
      <div
        [class]="cx('bar')"
        [pBind]="ptm('bar')"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        [attr.aria-valuenow]="progress().percent"
        [attr.aria-label]="fill(texts().progressLabel, { percent: progress().percent })"
      >
        <p-progressbar [value]="progress().percent" [showValue]="false" aria-hidden="true" />
      </div>
    </div>
    @if (tree().length === 0) {
      <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() ?? texts().empty }}</p>
    } @else {
      <ul
        [class]="cx('list', { sub: false })"
        [pBind]="ptm('list')"
        cdkDropList
        cdkDropListLockAxis="y"
        [cdkDropListDisabled]="!editable()"
        [oxReorderList]="editable() ? topIds() : []"
        (onReorder)="reorder($event, null)"
        [attr.aria-label]="ariaLabel() ?? texts().label"
        [attr.aria-describedby]="editable() ? uid + '-help' : null"
      >
        @for (view of tree(); track view.item.id) {
          <li [class]="cx('item')" [pBind]="ptm('item')" cdkDrag [attr.data-reorder-label]="view.item.text" tabindex="-1">
            <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: view, sub: false }" />
            @if (view.children.length > 0) {
              <ul
                [class]="cx('list', { sub: true })"
                [pBind]="ptm('list')"
                cdkDropList
                cdkDropListLockAxis="y"
                [cdkDropListDisabled]="!editable()"
                [oxReorderList]="editable() ? idsOf(view.children) : []"
                (onReorder)="reorder($event, view.item.id)"
                [attr.aria-label]="fill(texts().subtasksOf, { text: view.item.text })"
              >
                @for (child of view.children; track child.item.id) {
                  <li [class]="cx('item')" [pBind]="ptm('item')" cdkDrag [attr.data-reorder-label]="child.item.text" tabindex="-1">
                    <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: child, sub: true }" />
                  </li>
                }
              </ul>
            }
            @if (addingTo() === view.item.id) {
              <form [class]="cx('add', { sub: true })" [pBind]="ptm('add')" (ngSubmit)="add(view.item.id)" (keydown.escape)="closeSubtask($event)">
                <i class="pi pi-plus" [class]="cx('addIcon')" [pBind]="ptm('addIcon')" aria-hidden="true"></i>
                <input
                  [class]="cx('input')"
                  [pBind]="ptm('input')"
                  [attr.aria-label]="fill(texts().newSubtask, { text: view.item.text })"
                  [attr.placeholder]="texts().subtaskPlaceholder"
                  [ngModel]="subDraft()"
                  [ngModelOptions]="{ standalone: true }"
                  (ngModelChange)="subDraft.set($event ?? '')"
                />
                <p-button type="submit" size="small" [label]="texts().add" [disabled]="!subDraft().trim()" />
              </form>
            }
          </li>
        }
      </ul>
    }
    @if (editable()) {
      <form [class]="cx('add', { sub: false })" [pBind]="ptm('add')" (ngSubmit)="add(null)">
        <i class="pi pi-plus" [class]="cx('addIcon')" [pBind]="ptm('addIcon')" aria-hidden="true"></i>
        <input
          [class]="cx('input')"
          [pBind]="ptm('input')"
          [attr.aria-label]="texts().newItem"
          [attr.placeholder]="texts().placeholder"
          [ngModel]="draft()"
          [ngModelOptions]="{ standalone: true }"
          (ngModelChange)="draft.set($event ?? '')"
        />
        <p-button type="submit" size="small" [label]="texts().add" [disabled]="!draft().trim()" />
      </form>
    }
    @if (editable()) {
      <p [class]="cx('help')" [pBind]="ptm('help')" [id]="uid + '-help'">{{ texts().help }}</p>
    }
  `,
  providers: [ChecklistStyle, { provide: CHECKLIST_INSTANCE, useExisting: OxChecklist }, { provide: PARENT_INSTANCE, useExisting: OxChecklist }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxChecklist<T extends ChecklistItem = ChecklistItem> extends BaseComponent<ChecklistPassThrough> {
  componentName = 'OxChecklist';
  $pcOxChecklist: OxChecklist | undefined = inject(CHECKLIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ChecklistStyle);

  /** The items, flat: a subtask names its `parentId` (one level deep). */
  readonly items = input<readonly T[]>([]);
  /** Today, `YYYY-MM-DD`, for overdue and due-today marks; none are shown when `null`. */
  readonly today = input<string | null>(null);
  /** Show the add field and the actions, and allow renaming and reordering; off, items can only be ticked. */
  readonly editable = input(true, { transform: booleanAttribute });
  /** Items can have subtasks (*Add a subtask*); off for a flat list. */
  readonly subtasks = input(true, { transform: booleanAttribute });
  /** The locale for due dates (a BCP 47 tag); the browser's when `null`. */
  readonly locale = input<string | null>(null);
  /** What an empty list says, already translated; the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The list's accessible name (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** An item was ticked or unticked. */
  readonly onToggle = output<ChecklistToggle>();
  /** An item or subtask was added. */
  readonly onAdd = output<ChecklistAdd>();
  /** An item was removed; carries its `id` (its subtasks go with it, the parent decides). */
  readonly onRemove = output<string>();
  /** An item was moved among its siblings, by drag or key; the parent applies it (`applyChecklistReorder`). */
  readonly onReorder = output<ChecklistReorder>();
  /** An item was renamed in place (the pencil, or a double-click on its text; Enter saves, Esc cancels). */
  readonly onRename = output<ChecklistRename>();

  /** `oxChecklistItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<ChecklistItemContext> | null>(null);
  /** `oxChecklistMeta` as an input, for a wrapper that passes its own content on. */
  readonly metaTemplate = input<TemplateRef<ChecklistItemContext> | null>(null);

  private readonly itemSlot = contentChild(OxChecklistItem);
  private readonly metaSlot = contentChild(OxChecklistMeta);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemSlot()?.template ?? null);
  protected readonly ownMeta = computed(() => this.metaTemplate() ?? this.metaSlot()?.template ?? null);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly uid = `ox-checklist-${nextId++}`;
  protected readonly fill = fill;
  /** Optimus binds `pAutoFocus` to `autofocus || buttonProps?.autofocus`, and writes `autofocus` when that is undefined. */
  protected readonly noAutofocus = { autofocus: false };
  protected readonly draft = signal('');
  protected readonly subDraft = signal('');
  /** The item whose *Add a subtask* field is open. */
  protected readonly addingTo = signal<string | null>(null);
  /** The item being renamed, and its text while it is. */
  protected readonly renaming = signal<string | null>(null);
  protected readonly renameDraft = signal('');

  /** Done and total over every item, subtasks included. */
  readonly progress = computed(() => checklistProgress(this.items()));

  protected readonly tree = computed<readonly ItemView[]>(() => {
    const items = this.items();
    const today = this.today();
    const format = new Intl.DateTimeFormat(this.locale() ?? undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
    const view = (item: ChecklistItem, children: readonly ItemView[]): ItemView => ({
      item,
      due: item.due ? format.format(new Date(`${item.due}T00:00:00Z`)) : null,
      dueState: dueState(item.due, today, item.done),
      children,
    });
    return childrenOf(items, null).map((item) => view(item, childrenOf(items, item.id).map((child) => view(child, []))));
  });

  protected readonly topIds = computed(() => this.tree().map((v) => v.item.id));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected idsOf(views: readonly ItemView[]): readonly string[] {
    return views.map((v) => v.item.id);
  }

  protected inputId(id: string): string {
    return `${this.uid}-${id}`;
  }

  protected dueText(view: ItemView): string {
    if (!view.due) return '';
    return view.dueState === 'overdue' ? fill(this.texts().overdue, { date: view.due }) : view.dueState === 'today' ? this.texts().dueToday : view.due;
  }

  /** What a slot is called with. */
  protected contextOf(view: ItemView, sub: boolean): ChecklistItemView {
    return {
      $implicit: view.item,
      item: view.item,
      sub,
      due: view.due,
      dueState: view.dueState,
      dueText: view.due ? this.dueText(view) : null,
      inputId: this.inputId(view.item.id),
      rename: () => this.startRename(view.item),
    };
  }

  protected reorder(move: ReorderMove, parentId: string | null): void {
    this.onReorder.emit({ ...move, parentId });
  }

  protected add(parentId: string | null): void {
    const text = (parentId ? this.subDraft() : this.draft()).trim();
    if (!text) return;
    this.onAdd.emit({ text, parentId });
    if (parentId) {
      this.subDraft.set('');
      this.addingTo.set(null);
    } else {
      this.draft.set('');
    }
  }

  protected startRename(item: ChecklistItem, event?: Event): void {
    event?.preventDefault();
    this.renameDraft.set(item.text);
    this.renaming.set(item.id);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLInputElement>('input.ox-checklist-rename')?.select(), { injector: this.injector });
  }

  protected commitRename(item: ChecklistItem): void {
    if (this.renaming() !== item.id) return;
    const text = this.renameDraft().trim();
    this.renaming.set(null);
    if (text && text !== item.text) this.onRename.emit({ id: item.id, text });
  }

  protected cancelRename(event: Event): void {
    event.stopPropagation();
    this.renaming.set(null);
  }

  protected openSubtask(id: string): void {
    this.subDraft.set('');
    this.addingTo.set(this.addingTo() === id ? null : id);
    if (this.addingTo()) afterNextRender(() => this.host.nativeElement.querySelector<HTMLInputElement>('.ox-checklist-add-sub input')?.focus(), { injector: this.injector });
  }

  protected closeSubtask(event: Event): void {
    event.stopPropagation();
    this.addingTo.set(null);
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.has(key) ? aria : translation)[CHECKLIST_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
