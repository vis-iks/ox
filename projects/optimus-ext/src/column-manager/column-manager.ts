import { CdkDrag, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxReorderList, type ReorderMove } from 'optimus-ext/reorder-list';
import { map } from 'rxjs';
import { type ColumnManagerChange, type ColumnManagerItem, canHide, moveColumnItem, toggleColumn } from './column-manager-model';
import { ColumnManagerStyle } from './column-manager-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ColumnManagerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  handle?: Record<string, unknown>;
  label?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows. `reset` (the button's words) is a top-level key of Optimus's
 * `translation`; the others are spoken, so they are under `translation.aria`: `label` names the
 * list, `moveUp` and `moveDown` take `{label}`. The announcement of a keyboard move is the
 * reorder list's own (`oxReorderListMoved`).
 */
export const COLUMN_MANAGER_TRANSLATION_KEYS = {
  reset: 'oxColumnManagerReset',
  label: 'oxColumnManagerLabel',
  moveUp: 'oxColumnManagerMoveUp',
  moveDown: 'oxColumnManagerMoveDown',
} as const;

const DEFAULT_TEXTS = {
  reset: 'Reset columns',
  label: 'Show, hide and order columns',
  moveUp: 'Move {label} up',
  moveDown: 'Move {label} down',
};

const SPOKEN = ['label', 'moveUp', 'moveDown'] as const;

/** What the label slot draws for a column. */
export interface ColumnManagerLabelContext {
  /** The column. */
  readonly $implicit: ColumnManagerItem;
  /** Its place in the list, from 0. */
  readonly index: number;
}

/** Draws a column's name in place of its plain label: an icon, a type badge. Keep the name in words. */
@Directive({ selector: 'ng-template[oxColumnManagerLabel]' })
export class OxColumnManagerLabel {
  readonly template = inject<TemplateRef<ColumnManagerLabelContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxColumnManagerLabel, context: unknown): context is ColumnManagerLabelContext {
    void context;
    return true;
  }
}

const COLUMN_MANAGER_INSTANCE = new InjectionToken<OxColumnManager>('COLUMN_MANAGER_INSTANCE');

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/**
 * A list of columns to show, hide and put in order: a checkbox per column, move up and down
 * buttons, a drag handle, and *Reset columns*. Alt+Arrow keys on a row move it too (Alt+Home and
 * Alt+End to the ends), announced to a screen reader. The list never hides the last shown column,
 * nor a `locked` one. It does not keep the list: each change is reported, with the new list, and the
 * parent passes it back in. Put it in a popover next to a grid or a table, or in a settings panel.
 *
 * ```html
 * <ox-column-manager [columns]="columns()" (onChange)="columns.set($event.columns)" (onReset)="columns.set(defaults)" />
 * ```
 */
@Component({
  selector: 'ox-column-manager',
  imports: [Bind, Button, Checkbox, CdkDrag, CdkDragHandle, CdkDropList, FormsModule, NgTemplateOutlet, OxReorderList, Tooltip],
  template: `
    <ul
      cdkDropList
      [class]="cx('list')"
      [pBind]="ptm('list')"
      [oxReorderList]="ids()"
      [attr.aria-label]="ariaLabel() ?? texts().label"
      (onReorder)="reorder($event)"
    >
      @for (column of columns(); track column.id; let index = $index; let first = $first; let last = $last) {
        <li cdkDrag cdkDragLockAxis="y" [class]="cx('item')" [pBind]="ptm('item')" [attr.data-reorder-label]="column.label">
          <span cdkDragHandle [class]="cx('handle')" [pBind]="ptm('handle')" aria-hidden="true"><i class="pi pi-bars"></i></span>
          <p-checkbox
            [binary]="true"
            [inputId]="uid + column.id"
            [ngModel]="column.visible"
            [ngModelOptions]="{ standalone: true }"
            [disabled]="!canHide(columns(), column)"
            (ngModelChange)="toggle(column.id, $event)"
          />
          <label [class]="cx('label')" [pBind]="ptm('label')" [for]="uid + column.id">
            @if (ownLabel(); as slot) {
              <ng-container [ngTemplateOutlet]="slot" [ngTemplateOutletContext]="{ $implicit: column, index }" />
            } @else {
              {{ column.label }}
            }
          </label>
          <p-button
          [autofocus]="false"
          [buttonProps]="noAutofocus"
            type="button"
            size="small"
            severity="secondary"
            [text]="true"
            [rounded]="true"
            icon="pi pi-arrow-up"
            [disabled]="first"
            [ariaLabel]="fill(texts().moveUp, { label: column.label })"
            [pTooltip]="fill(texts().moveUp, { label: column.label })"
            [showDelay]="150"
            (onClick)="step(column.id, -1)"
          />
          <p-button
          [autofocus]="false"
          [buttonProps]="noAutofocus"
            type="button"
            size="small"
            severity="secondary"
            [text]="true"
            [rounded]="true"
            icon="pi pi-arrow-down"
            [disabled]="last"
            [ariaLabel]="fill(texts().moveDown, { label: column.label })"
            [pTooltip]="fill(texts().moveDown, { label: column.label })"
            [showDelay]="150"
            (onClick)="step(column.id, 1)"
          />
        </li>
      }
    </ul>
    @if (resettable()) {
      <p-button [autofocus]="false" [buttonProps]="noAutofocus" type="button" size="small" icon="pi pi-undo" [text]="true" [class]="cx('reset')" [label]="texts().reset" (onClick)="onReset.emit()" />
    }
  `,
  providers: [ColumnManagerStyle, { provide: COLUMN_MANAGER_INSTANCE, useExisting: OxColumnManager }, { provide: PARENT_INSTANCE, useExisting: OxColumnManager }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxColumnManager extends BaseComponent<ColumnManagerPassThrough> {
  componentName = 'OxColumnManager';
  $pcOxColumnManager: OxColumnManager | undefined = inject(COLUMN_MANAGER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  /** Optimus writes `autofocus` on every button unless told not to, and a popover or dialog then focuses the first one. */
  protected readonly noAutofocus = { autofocus: false };
  _componentStyle = inject(ColumnManagerStyle);

  /** The columns in their order, each shown or hidden. */
  readonly columns = input.required<readonly ColumnManagerItem[]>();
  /** The list's accessible name (already translated); the translation's when `null`. */
  readonly ariaLabel = input<string | null>(null);
  /** Shows *Reset columns*; turn it off when the page has no defaults to go back to. */
  readonly resettable = input(true);
  /** `oxColumnManagerLabel` as an input, for a wrapper that passes its own content on. */
  readonly labelTemplate = input<TemplateRef<ColumnManagerLabelContext> | null>(null);

  /** A column was shown or hidden, or moved by button, drag or Alt+arrow. Carries the new list: pass it back as `columns`. */
  readonly onChange = output<ColumnManagerChange>();
  /** *Reset columns* was pressed; the parent knows what its defaults are. */
  readonly onReset = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly labelSlot = contentChild(OxColumnManagerLabel);
  protected readonly ownLabel = computed(() => this.labelTemplate() ?? this.labelSlot()?.template ?? null);
  protected readonly uid = `ox-column-manager-${nextId++}-`;
  protected readonly canHide = canHide;
  protected readonly fill = fill;
  protected readonly ids = computed(() => this.columns().map((column) => column.id));
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected toggle(id: string, visible: boolean): void {
    const column = this.columns().find((each) => each.id === id);
    if (!column || column.visible === visible || !canHide(this.columns(), column)) return;
    this.onChange.emit({ kind: 'toggle', id, visible, columns: toggleColumn(this.columns(), id, visible) });
  }

  /** Moves a column one place by its button, and keeps focus on a button the move left enabled. */
  protected step(id: string, delta: -1 | 1): void {
    const from = this.columns().findIndex((column) => column.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= this.columns().length) return;
    this.reorder({ id, fromIndex: from, toIndex: to });
    afterNextRender(
      () => {
        const buttons = this.host.querySelectorAll<HTMLElement>('li')[to]?.querySelectorAll<HTMLButtonElement>('button.p-button');
        const wanted = buttons?.[delta < 0 ? 0 : 1];
        (wanted && !wanted.disabled ? wanted : buttons?.[delta < 0 ? 1 : 0])?.focus();
      },
      { injector: this.injector },
    );
  }

  protected reorder(move: ReorderMove): void {
    if (move.fromIndex === move.toIndex) return;
    this.onChange.emit({ kind: 'move', id: move.id, fromIndex: move.fromIndex, toIndex: move.toIndex, columns: moveColumnItem(this.columns(), move.id, move.toIndex) });
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as (keyof typeof DEFAULT_TEXTS)[]).map((name) => {
        const value = ((SPOKEN as readonly string[]).includes(name) ? aria : top)[COLUMN_MANAGER_TRANSLATION_KEYS[name]];
        return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
      }),
    ) as Record<keyof typeof DEFAULT_TEXTS, string>;
  }
}
