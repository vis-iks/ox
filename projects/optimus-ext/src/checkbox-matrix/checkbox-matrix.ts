import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import {
  type CheckboxMatrixChange,
  type CheckboxMatrixColumn,
  type CheckboxMatrixGroup,
  type CheckboxMatrixRow,
  checkboxMatrixKey,
  columnCounts,
  groupChanges,
  groupRows,
  groupState,
} from './checkbox-matrix-model';
import { CheckboxMatrixStyle } from './checkbox-matrix-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CheckboxMatrixPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  table?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  column?: Record<string, unknown>;
  groupRow?: Record<string, unknown>;
  groupName?: Record<string, unknown>;
  line?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  checkbox?: Record<string, unknown>;
  lock?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `count` (`{count}`, `{total}`, under each
 * column) and `empty`. What a screen reader hears is under `translation.aria`: `label` (the grid),
 * `cell` (`{row}`, `{column}`), `cellLocked` (adds `{reason}`) and `groupAll` (`{group}`, `{column}`).
 */
export const CHECKBOX_MATRIX_TRANSLATION_KEYS = {
  count: 'oxCheckboxMatrixCount',
  empty: 'oxCheckboxMatrixEmpty',
  label: 'oxCheckboxMatrixLabel',
  cell: 'oxCheckboxMatrixCell',
  cellLocked: 'oxCheckboxMatrixCellLocked',
  groupAll: 'oxCheckboxMatrixGroupAll',
} as const;

type TextKey = keyof typeof CHECKBOX_MATRIX_TRANSLATION_KEYS;
const SPOKEN: readonly TextKey[] = ['label', 'cell', 'cellLocked', 'groupAll'];

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  count: '{count} of {total}',
  empty: 'Nothing to show.',
  label: 'Checkbox matrix',
  cell: '{column}: {row}',
  cellLocked: '{column}: {row} ({reason})',
  groupAll: 'All of {group} for {column}',
};

/** A row header's content. */
export interface CheckboxMatrixRowContext {
  readonly $implicit: CheckboxMatrixRow;
  /** The heading it sits under, `null` without a group. */
  readonly group: string | null;
}
/** A column header's content. */
export interface CheckboxMatrixColumnContext {
  readonly $implicit: CheckboxMatrixColumn;
  /** How many rows are ticked in the column. */
  readonly count: number;
  readonly total: number;
  /** The line under the label: the column's `hint`, or "3 of 8" worded. */
  readonly summary: string;
}
/** A group heading's content. */
export interface CheckboxMatrixGroupContext {
  readonly $implicit: string;
  readonly rows: readonly CheckboxMatrixRow[];
}
/** The sign that a cell is locked, beside its checkbox. */
export interface CheckboxMatrixLockContext {
  /** Why the cell cannot be changed. */
  readonly $implicit: string;
  readonly row: CheckboxMatrixRow;
  readonly column: CheckboxMatrixColumn;
}

/** Draws what is in a row's header: the label and its hint. The `th` stays. */
@Directive({ selector: 'ng-template[oxCheckboxMatrixRow]' })
export class OxCheckboxMatrixRow {
  readonly template = inject<TemplateRef<CheckboxMatrixRowContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCheckboxMatrixRow, context: unknown): context is CheckboxMatrixRowContext {
    void context;
    return true;
  }
}

/** Draws what is in a column's header, with how many rows are ticked. The `th` stays. */
@Directive({ selector: 'ng-template[oxCheckboxMatrixColumn]' })
export class OxCheckboxMatrixColumn {
  readonly template = inject<TemplateRef<CheckboxMatrixColumnContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCheckboxMatrixColumn, context: unknown): context is CheckboxMatrixColumnContext {
    void context;
    return true;
  }
}

/** Draws a group's heading; the group's checkboxes stay. */
@Directive({ selector: 'ng-template[oxCheckboxMatrixGroup]' })
export class OxCheckboxMatrixGroup {
  readonly template = inject<TemplateRef<CheckboxMatrixGroupContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCheckboxMatrixGroup, context: unknown): context is CheckboxMatrixGroupContext {
    void context;
    return true;
  }
}

/** Draws the sign beside a locked cell's checkbox (a lock, the reason on hover). Say the reason: it is the sign's name too. */
@Directive({ selector: 'ng-template[oxCheckboxMatrixLock]' })
export class OxCheckboxMatrixLock {
  readonly template = inject<TemplateRef<CheckboxMatrixLockContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCheckboxMatrixLock, context: unknown): context is CheckboxMatrixLockContext {
    void context;
    return true;
  }
}

const CHECKBOX_MATRIX_INSTANCE = new InjectionToken<OxCheckboxMatrix>('CHECKBOX_MATRIX_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Rows against columns with a checkbox where they meet: rows may sit in groups under a heading, a
 * group's checkbox ticks or unticks the whole group in a column (a dash when only some are ticked),
 * and each column says how many rows it has. The header row and the first column stay put while the
 * grid scrolls. Input and output only: `checked` holds `checkboxMatrixKey(row, column)` for every
 * ticked box, and every click comes back as `onChange` (one cell, or a group's cells) for the page to
 * apply. `locked` takes cells away from the person with the reason beside a lock.
 *
 * ```html
 * <ox-checkbox-matrix [rows]="rows" [columns]="columns" [checked]="checked()" (onChange)="apply($event)" />
 * ```
 */
@Component({
  selector: 'ox-checkbox-matrix',
  imports: [Bind, NgTemplateOutlet, FormsModule, Checkbox, Tooltip],
  template: `
    <div [class]="cx('scroll')" [pBind]="ptm('scroll')" tabindex="-1">
      <table [class]="cx('table')" [pBind]="ptm('table')" [attr.aria-label]="ariaLabel() ?? texts().label">
        <thead>
          <tr>
            <th [class]="cx('corner')" [pBind]="ptm('corner')" scope="col">{{ corner() }}</th>
            @for (column of columns(); track column.id) {
              <th [class]="cx('column')" [pBind]="ptm('column')" scope="col">
                @let count = counts().get(column.id) ?? 0;
                @let summary = column.hint ?? countText(count);
                @if (ownColumn(); as own) {
                  <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: column, count, total: rows().length, summary }" />
                } @else {
                  <span [class]="cx('label')" [pBind]="ptm('label')">{{ column.label }}</span>
                  @if (showCounts() || column.hint) {
                    <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ summary }}</span>
                  }
                }
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (group of groups(); track group.name) {
            @if (group.name) {
              <tr [class]="cx('groupRow')" [pBind]="ptm('groupRow')">
                <th [class]="cx('groupName')" [pBind]="ptm('groupName')" scope="rowgroup">
                  @if (ownGroup(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: group.name, rows: group.rows }" />
                  } @else {
                    {{ group.name }}
                  }
                </th>
                @for (column of columns(); track column.id) {
                  <td [class]="cx('cell', { checked: false })" [pBind]="ptm('cell')">
                    <p-checkbox
                      [class]="cx('checkbox')"
                      [pt]="part('checkbox')"
                      [binary]="true"
                      [ariaLabel]="groupLabel(group.name, column.label)"
                      [indeterminate]="stateOf(group, column.id) === 'some'"
                      [ngModel]="stateOf(group, column.id) === 'all'"
                      [ngModelOptions]="{ standalone: true }"
                      [disabled]="readonly()"
                      (ngModelChange)="toggleGroup(group, column.id, $event)"
                    />
                  </td>
                }
              </tr>
            }
            @for (row of group.rows; track row.id) {
              <tr [class]="cx('line')" [pBind]="ptm('line')">
                <th [class]="cx('row', { grouped: !!group.name })" [pBind]="ptm('row')" scope="row">
                  @if (ownRow(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: row, group: group.name }" />
                  } @else {
                    <span [class]="cx('label')" [pBind]="ptm('label')">{{ row.label }}</span>
                    @if (row.hint) {
                      <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ row.hint }}</span>
                    }
                  }
                </th>
                @for (column of columns(); track column.id) {
                  @let reason = lockedReason(row.id, column.id);
                  <td [class]="cx('cell', { checked: has(row.id, column.id) })" [pBind]="ptm('cell')">
                    <p-checkbox
                      [class]="cx('checkbox')"
                      [pt]="part('checkbox')"
                      [binary]="true"
                      [ariaLabel]="cellLabel(row.label, column.label, reason)"
                      [ngModel]="has(row.id, column.id)"
                      [ngModelOptions]="{ standalone: true }"
                      [disabled]="readonly() || !!reason"
                      (ngModelChange)="onChange.emit([{ rowId: row.id, columnId: column.id, checked: $event }])"
                    />
                    @if (reason) {
                      @if (ownLock(); as own) {
                        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: reason, row, column }" />
                      } @else {
                        <span [class]="cx('lock')" [pBind]="ptm('lock')" role="img" tabindex="0" [pTooltip]="reason" [attr.aria-label]="reason"><i class="pi pi-lock" aria-hidden="true"></i></span>
                      }
                    }
                  </td>
                }
              </tr>
            }
          } @empty {
            <tr>
              <td [class]="cx('empty')" [pBind]="ptm('empty')" [attr.colspan]="columns().length + 1">{{ emptyText() ?? texts().empty }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  providers: [CheckboxMatrixStyle, { provide: CHECKBOX_MATRIX_INSTANCE, useExisting: OxCheckboxMatrix }, { provide: PARENT_INSTANCE, useExisting: OxCheckboxMatrix }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxCheckboxMatrix extends BaseComponent<CheckboxMatrixPassThrough> {
  componentName = 'OxCheckboxMatrix';
  $pcOxCheckboxMatrix: OxCheckboxMatrix | undefined = inject(CHECKBOX_MATRIX_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CheckboxMatrixStyle);

  /** The rows; those with the same `group` sit under one heading. */
  readonly rows = input<readonly CheckboxMatrixRow[]>([]);
  /** The columns. */
  readonly columns = input<readonly CheckboxMatrixColumn[]>([]);
  /** `checkboxMatrixKey(row, column)` of every ticked box. */
  readonly checked = input<ReadonlySet<string>>(new Set());
  /** The heading over the row labels (already translated). */
  readonly corner = input('');
  /** Takes every box away from the person: nothing can be changed. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /**
   * Cells that cannot be changed, by `checkboxMatrixKey(row, column)`, with the reason (already
   * translated): the box is disabled and a lock beside it shows the reason on hover and focus. A
   * group's checkbox skips them.
   */
  readonly locked = input<ReadonlyMap<string, string>>(new Map());
  /** Shows how many rows are ticked under each column's label. */
  readonly showCounts = input(true, { transform: booleanAttribute });
  /** Text for no rows (already translated); the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The accessible name of the grid (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** One or more cells were ticked or unticked; the page applies them and passes a new `checked`. */
  readonly onChange = output<readonly CheckboxMatrixChange[]>();

  /** `oxCheckboxMatrixRow`, `…Column`, `…Group` and `…Lock` as inputs, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<CheckboxMatrixRowContext> | null>(null);
  /** The template for the column headers, as an input; the same as projecting `oxCheckboxMatrixColumn`. */
  readonly columnTemplate = input<TemplateRef<CheckboxMatrixColumnContext> | null>(null);
  /** The template for the group headings, as an input; the same as projecting `oxCheckboxMatrixGroup`. */
  readonly groupTemplate = input<TemplateRef<CheckboxMatrixGroupContext> | null>(null);
  /** The template for the lock sign, as an input; the same as projecting `oxCheckboxMatrixLock`. */
  readonly lockTemplate = input<TemplateRef<CheckboxMatrixLockContext> | null>(null);

  private readonly row = contentChild(OxCheckboxMatrixRow);
  private readonly column = contentChild(OxCheckboxMatrixColumn);
  private readonly group = contentChild(OxCheckboxMatrixGroup);
  private readonly lock = contentChild(OxCheckboxMatrixLock);
  protected readonly ownRow = computed(() => this.rowTemplate() ?? this.row()?.template ?? null);
  protected readonly ownColumn = computed(() => this.columnTemplate() ?? this.column()?.template ?? null);
  protected readonly ownGroup = computed(() => this.groupTemplate() ?? this.group()?.template ?? null);
  protected readonly ownLock = computed(() => this.lockTemplate() ?? this.lock()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly groups = computed<readonly CheckboxMatrixGroup[]>(() => groupRows(this.rows()));
  protected readonly counts = computed(() => columnCounts(this.rows(), this.columns(), this.checked()));

  protected has(rowId: string, columnId: string): boolean {
    return this.checked().has(checkboxMatrixKey(rowId, columnId));
  }

  protected lockedReason(rowId: string, columnId: string): string | null {
    return this.locked().get(checkboxMatrixKey(rowId, columnId)) ?? null;
  }

  protected stateOf(group: CheckboxMatrixGroup, columnId: string): 'none' | 'some' | 'all' {
    return groupState(group, columnId, this.checked());
  }

  protected toggleGroup(group: CheckboxMatrixGroup, columnId: string, wanted: boolean): void {
    const changes = groupChanges(group, columnId, wanted, this.checked(), this.locked());
    if (changes.length) this.onChange.emit(changes);
  }

  protected countText(count: number): string {
    return fill(this.texts().count, { count, total: this.rows().length });
  }

  protected cellLabel(row: string, column: string, reason: string | null): string {
    return fill(reason ? this.texts().cellLocked : this.texts().cell, { row, column, reason: reason ?? '' });
  }

  protected groupLabel(group: string, column: string): string {
    return fill(this.texts().groupAll, { group, column });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof CheckboxMatrixPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (SPOKEN.includes(key) ? aria : translation)[CHECKBOX_MATRIX_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
