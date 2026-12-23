import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { map } from 'rxjs';
import { STATUS_ICONS, type StatusMatrixAxis, type StatusMatrixCell, type StatusMatrixLegend, type StatusMatrixSelection, type StatusSeverity, moveCell, statusCellKey } from './status-matrix-model';
import { StatusMatrixStyle } from './status-matrix-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface StatusMatrixPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  table?: Record<string, unknown>;
  corner?: Record<string, unknown>;
  column?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  gridcell?: Record<string, unknown>;
  cell?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  text?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  legend?: Record<string, unknown>;
  legendItem?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `empty` (no rows). The grid's name,
 * `label`, and the legend's, `legend`, are spoken, so they are under `translation.aria`.
 */
export const STATUS_MATRIX_TRANSLATION_KEYS = {
  empty: 'oxStatusMatrixEmpty',
  label: 'oxStatusMatrixLabel',
  legend: 'oxStatusMatrixLegend',
} as const;

type TextKey = keyof typeof STATUS_MATRIX_TRANSLATION_KEYS;

const DEFAULT_TEXTS: Readonly<Record<TextKey, string>> = {
  empty: 'Nothing to show.',
  label: 'Status matrix',
  legend: 'Legend',
};

/** A cell with its words resolved, for a template that draws it. */
export interface StatusCellView {
  readonly row: StatusMatrixAxis;
  readonly column: StatusMatrixAxis;
  /** `null` for a combination without a cell. */
  readonly cell: StatusMatrixCell | null;
  /** The status in words (the legend's label), empty without a cell. */
  readonly status: string;
  readonly severity: StatusSeverity;
  /** The icon classes of the severity. */
  readonly icon: string;
  readonly text: string | null;
  readonly selected: boolean;
  readonly marked: boolean;
}
export interface StatusCellContext {
  readonly $implicit: StatusCellView;
}

/** A header: the row or the column it names. */
export interface StatusHeaderContext {
  readonly $implicit: StatusMatrixAxis;
  readonly kind: 'row' | 'column';
}

/** The glyph of a severity, in the cells and the legend. */
export interface StatusIconContext {
  readonly $implicit: StatusSeverity;
  /** The icon classes of the severity, over the `icons` input. */
  readonly icon: string;
  /** `true` in the legend, `false` in a cell. */
  readonly legend: boolean;
}

/** Draws what is in a cell's button (glyph and value). The button, its name and its keys stay. */
@Directive({ selector: 'ng-template[oxStatusCell]' })
export class OxStatusCell {
  readonly template = inject<TemplateRef<StatusCellContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStatusCell, context: unknown): context is StatusCellContext {
    void context;
    return true;
  }
}

/** Draws what is in a row or column header (the label and its hint). */
@Directive({ selector: 'ng-template[oxStatusHeader]' })
export class OxStatusHeader {
  readonly template = inject<TemplateRef<StatusHeaderContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStatusHeader, context: unknown): context is StatusHeaderContext {
    void context;
    return true;
  }
}

/** Draws the glyph of a severity, in the cells and in the legend; the status stays in words beside it. */
@Directive({ selector: 'ng-template[oxStatusIcon]' })
export class OxStatusIcon {
  readonly template = inject<TemplateRef<StatusIconContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxStatusIcon, context: unknown): context is StatusIconContext {
    void context;
    return true;
  }
}

const STATUS_MATRIX_INSTANCE = new InjectionToken<OxStatusMatrix>('STATUS_MATRIX_INSTANCE');

/**
 * Rows x columns of statuses in a table: a header row and a first column that stay put while the
 * grid scrolls, a coloured glyph and an optional value in every cell, a legend, and one selected cell.
 * Only a warning or a failure has a ground, so it stands out. Each
 * cell is a button whose name says row, column, status, value and detail. Keyboard: arrows move
 * between cells (one tab stop for the whole grid), Home and End jump along the row, Ctrl+Home and
 * Ctrl+End to the corners, Enter or Space selects.
 *
 * ```html
 * <ox-status-matrix [rows]="services" [columns]="signals" [cells]="cells" [legend]="legend" [(selected)]="key" />
 * ```
 */
@Component({
  selector: 'ox-status-matrix',
  imports: [Bind, NgTemplateOutlet],
  template: `
    <ng-template #glyph let-severity let-legend="legend">
      @if (ownIcon(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: severity, icon: iconOf(severity), legend }" />
      } @else {
        <i [class]="cx('icon') + ' ' + iconOf(severity)" [pBind]="ptm('icon')" aria-hidden="true"></i>
      }
    </ng-template>
    <ng-template #header let-axis let-kind="kind">
      @if (ownHeader(); as own) {
        <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: axis, kind }" />
      } @else {
        <span [class]="cx('label')" [pBind]="ptm('label')">{{ axis.label }}</span>
        @if (axis.hint) {
          <span [class]="cx('hint')" [pBind]="ptm('hint')">{{ axis.hint }}</span>
        }
      }
    </ng-template>

    <div [class]="cx('scroll')" [pBind]="ptm('scroll')">
      <table [class]="cx('table')" [pBind]="ptm('table')" [attr.aria-label]="ariaLabel() ?? texts().label">
        <thead>
          <tr>
            <th [class]="cx('corner')" [pBind]="ptm('corner')" scope="col">{{ corner() }}</th>
            @for (column of columns(); track column.id) {
              <th [class]="cx('column')" [pBind]="ptm('column')" scope="col">
                <ng-container [ngTemplateOutlet]="header" [ngTemplateOutletContext]="{ $implicit: column, kind: 'column' }" />
              </th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.id; let r = $index) {
            <tr>
              <th [class]="cx('row')" [pBind]="ptm('row')" scope="row">
                <ng-container [ngTemplateOutlet]="header" [ngTemplateOutletContext]="{ $implicit: row, kind: 'row' }" />
              </th>
              @for (column of columns(); track column.id; let c = $index) {
                @let view = viewOf(row, column);
                <td [class]="cx('gridcell')" [pBind]="ptm('gridcell')">
                  <button
                    type="button"
                    [class]="cx('cell', { severity: view.severity, marked: view.marked, empty: !view.cell, selected: view.selected, own: !!ownCell() })"
                    [pBind]="ptm('cell')"
                    [attr.data-r]="r"
                    [attr.data-c]="c"
                    [attr.data-severity]="view.severity"
                    [attr.aria-label]="describe(view)"
                    [attr.aria-pressed]="view.selected"
                    [attr.title]="view.cell?.detail ?? null"
                    [tabindex]="active().row === r && active().column === c ? 0 : -1"
                    (click)="pick(r, c)"
                    (keydown)="onKey($event, r, c)"
                  >
                    @if (ownCell(); as own) {
                      <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: view }" />
                    } @else {
                      <ng-container [ngTemplateOutlet]="glyph" [ngTemplateOutletContext]="{ $implicit: view.severity, legend: false }" />
                      @if (view.text) {
                        <span [class]="cx('text')" [pBind]="ptm('text')">{{ view.text }}</span>
                      }
                    }
                  </button>
                </td>
              }
            </tr>
          } @empty {
            <tr>
              <td [class]="cx('empty')" [pBind]="ptm('empty')" [attr.colspan]="columns().length + 1">{{ emptyText() ?? texts().empty }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (showLegend() && legend().length) {
      <ul [class]="cx('legend')" [pBind]="ptm('legend')" [attr.aria-label]="texts().legend">
        @for (entry of legend(); track entry.id) {
          <li [class]="cx('legendItem', { severity: entry.severity })" [pBind]="ptm('legendItem')">
            <ng-container [ngTemplateOutlet]="glyph" [ngTemplateOutletContext]="{ $implicit: entry.severity, legend: true }" />
            {{ entry.label }}
          </li>
        }
      </ul>
    }
  `,
  providers: [StatusMatrixStyle, { provide: STATUS_MATRIX_INSTANCE, useExisting: OxStatusMatrix }, { provide: PARENT_INSTANCE, useExisting: OxStatusMatrix }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxStatusMatrix extends BaseComponent<StatusMatrixPassThrough> {
  componentName = 'OxStatusMatrix';
  $pcOxStatusMatrix: OxStatusMatrix | undefined = inject(STATUS_MATRIX_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(StatusMatrixStyle);

  /** The rows, top to bottom. */
  readonly rows = input<readonly StatusMatrixAxis[]>([]);
  /** The columns, left to right. */
  readonly columns = input<readonly StatusMatrixAxis[]>([]);
  /** Cells by `statusCellKey(row, column)`; a missing key is an empty cell. */
  readonly cells = input<ReadonlyMap<string, StatusMatrixCell>>(new Map());
  /** The statuses a cell may have, each with a label and a severity; also the legend. */
  readonly legend = input<readonly StatusMatrixLegend[]>([]);
  /** Shows the legend under the grid. */
  readonly showLegend = input(true, { transform: booleanAttribute });
  /** The heading over the row labels (already translated). */
  readonly corner = input('');
  /** The selected cell's key (`statusCellKey`), or `null`. Two-way. */
  readonly selected = model<string | null>(null);
  /** Icon classes per severity, over the default ones. */
  readonly icons = input<Readonly<Record<StatusSeverity, string>>, Readonly<Partial<Record<StatusSeverity, string>>>>(STATUS_ICONS, { transform: (own) => ({ ...STATUS_ICONS, ...own }) });
  /** Text for no rows (already translated); the default from the translation when `null`. */
  readonly emptyText = input<string | null>(null);
  /** The accessible name of the grid (already translated); the default from the translation when `null`. */
  readonly ariaLabel = input<string | null>(null);

  /** A cell was activated, by click, Enter or Space. */
  readonly onSelect = output<StatusMatrixSelection>();

  /** `oxStatusCell`, `oxStatusHeader` and `oxStatusIcon` as inputs, for a wrapper that passes its own content on. */
  readonly cellTemplate = input<TemplateRef<StatusCellContext> | null>(null);
  /** The template for the headers, as an input; the same as projecting `oxStatusHeader`. */
  readonly headerTemplate = input<TemplateRef<StatusHeaderContext> | null>(null);
  /** The template for the glyphs, as an input; the same as projecting `oxStatusIcon`. */
  readonly iconTemplate = input<TemplateRef<StatusIconContext> | null>(null);

  private readonly cell = contentChild(OxStatusCell);
  private readonly header = contentChild(OxStatusHeader);
  private readonly icon = contentChild(OxStatusIcon);
  protected readonly ownCell = computed(() => this.cellTemplate() ?? this.cell()?.template ?? null);
  protected readonly ownHeader = computed(() => this.headerTemplate() ?? this.header()?.template ?? null);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.icon()?.template ?? null);
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  /** The cell that has the one tab stop. */
  protected readonly active = signal({ row: 0, column: 0 });
  private readonly legendById = computed(() => new Map(this.legend().map((entry) => [entry.id, entry])));

  protected iconOf(severity: StatusSeverity): string {
    return this.icons()[severity];
  }

  /** A cell's view: its words, severity and icon resolved from the legend. */
  protected viewOf(row: StatusMatrixAxis, column: StatusMatrixAxis): StatusCellView {
    const key = statusCellKey(row.id, column.id);
    const cell = this.cells().get(key) ?? null;
    const entry = cell ? this.legendById().get(cell.status) : undefined;
    const severity = entry?.severity ?? 'secondary';
    return { row, column, cell, status: entry?.label ?? '', severity, icon: this.icons()[severity], text: cell?.text || null, selected: this.selected() === key, marked: !!cell?.marked };
  }

  /** What a screen reader says for a cell: row, column, status, value, detail. */
  protected describe(view: StatusCellView): string {
    return [view.row.label, view.column.label, view.status, view.cell?.text, view.cell?.detail].filter(Boolean).join(', ');
  }

  protected pick(rowIndex: number, columnIndex: number): void {
    const row = this.rows()[rowIndex];
    const column = this.columns()[columnIndex];
    if (!row || !column) return;
    this.active.set({ row: rowIndex, column: columnIndex });
    this.selected.set(statusCellKey(row.id, column.id));
    this.onSelect.emit({ rowId: row.id, columnId: column.id });
  }

  protected onKey(event: KeyboardEvent, rowIndex: number, columnIndex: number): void {
    const next = moveCell({ row: rowIndex, column: columnIndex }, event.key, this.rows().length, this.columns().length, event.ctrlKey);
    if (!next) return;
    event.preventDefault();
    this.active.set(next);
    const table = (event.currentTarget as HTMLElement).closest('table');
    queueMicrotask(() => table?.querySelector<HTMLElement>(`[data-r="${next.row}"][data-c="${next.column}"]`)?.focus());
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): Readonly<Record<TextKey, string>> {
    const translation = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const read = (key: TextKey): string => {
      const value = (key === 'empty' ? translation : aria)[STATUS_MATRIX_TRANSLATION_KEYS[key]];
      return typeof value === 'string' ? value : DEFAULT_TEXTS[key];
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as TextKey[]).map((key) => [key, read(key)])) as Record<TextKey, string>;
  }
}
