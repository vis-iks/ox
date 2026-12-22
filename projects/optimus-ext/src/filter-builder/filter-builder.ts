import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, InjectionToken, ViewEncapsulation, computed, inject, input, linkedSignal, model, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { EMPTY_QUERY, type Query, type QueryCondition, type QueryField, type QueryJoin, type QueryNode, condition, formatQuery, group } from 'optimus-ext/query';
import { map } from 'rxjs';
import {
  BUILDER_OPERATORS,
  type BuilderKind,
  type BuilderOperator,
  blankCondition,
  builderArity,
  builderOperator,
  fromDraft,
  toDraft,
  updateDraft,
  withOperator,
} from './filter-builder-draft';
import { FilterBuilderStyle } from './filter-builder-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface FilterBuilderPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  group?: Record<string, unknown>;
  join?: Record<string, unknown>;
  joinLabel?: Record<string, unknown>;
  joinButtons?: Record<string, unknown>;
  row?: Record<string, unknown>;
  field?: Record<string, unknown>;
  operator?: Record<string, unknown>;
  value?: Record<string, unknown>;
  input?: Record<string, unknown>;
  remove?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  add?: Record<string, unknown>;
  addButton?: Record<string, unknown>;
  footer?: Record<string, unknown>;
  dirty?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  apply?: Record<string, unknown>;
}

/** What the builder says: the visible words, and the spoken ones (`group` … `removeGroup`) that name a control. */
const DEFAULT_TEXTS = {
  // Spoken: `translation.aria`, as `oxFilterBuilder<Key>`.
  group: 'Condition group',
  condition: 'Condition {index}',
  field: 'Field',
  operator: 'Operator',
  value: 'Value',
  rangeFrom: 'From',
  rangeTo: 'To',
  removeCondition: 'Remove condition',
  removeGroup: 'Remove group',
  // Visible: top level of `translation`, as `oxFilterBuilder<Key>`.
  match: 'Match',
  all: 'All',
  any: 'Any',
  anyText: 'Any text',
  valuePlaceholder: 'Value',
  addCondition: 'Add condition',
  addGroup: 'Add group',
  noConditions: 'No conditions: every row matches.',
  unapplied: 'Changes not applied',
  clear: 'Clear',
  apply: 'Apply',
  opIs: 'is',
  opIsNot: 'is not',
  opContains: 'contains',
  opNotContains: 'does not contain',
  opEquals: 'equals',
  opNotEquals: 'does not equal',
  opStartsWith: 'starts with',
  opEndsWith: 'ends with',
  opLt: 'less than',
  opLte: 'at most',
  opGt: 'greater than',
  opGte: 'at least',
  opBetween: 'between',
  opOn: 'on',
  opBefore: 'before',
  opAfter: 'after',
  opToday: 'today',
  opLast7: 'in the last 7 days',
  opThisMonth: 'this month',
  opBlank: 'is empty',
  opNotBlank: 'is not empty',
} as const;

export type FilterBuilderTextKey = keyof typeof DEFAULT_TEXTS;
export type FilterBuilderTexts = Readonly<Record<FilterBuilderTextKey, string>>;

const SPOKEN: ReadonlySet<FilterBuilderTextKey> = new Set(['group', 'condition', 'field', 'operator', 'value', 'rangeFrom', 'rangeTo', 'removeCondition', 'removeGroup']);

/** The translation key of a text: `oxFilterBuilder<Key>`, under `translation.aria` for the spoken ones, at the top level for the others. */
export const FILTER_BUILDER_TRANSLATION_KEYS = Object.fromEntries(
  (Object.keys(DEFAULT_TEXTS) as FilterBuilderTextKey[]).map((key) => [key, `oxFilterBuilder${key[0].toUpperCase()}${key.slice(1)}`]),
) as Readonly<Record<FilterBuilderTextKey, string>>;

/** The text key of an operator's name (`notContains` is `opNotContains`). */
export function filterBuilderOperatorKey(operator: BuilderOperator): FilterBuilderTextKey {
  return `op${operator[0].toUpperCase()}${operator.slice(1)}` as FilterBuilderTextKey;
}

const SLOTS: readonly (readonly number[])[] = [[], [0], [0, 1]];
const NO_OPTIONS: Option<string>[] = [];
const FILTER_BUILDER_INSTANCE = new InjectionToken<OxFilterBuilder>('FILTER_BUILDER_INSTANCE');

type Path = readonly number[];
/** Any-text conditions (free text) are the field `''` in the field select. */
const FREE = '';

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** `yyyy-mm-dd` to a local-midnight `Date`; anything else to null. */
function fromIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
}

function toIso(date: Date | null): string {
  if (!date) return '';
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface Option<V> {
  readonly label: string;
  readonly value: V;
}

/**
 * Rows of field, operator (by the field's type: text, number, date, enum) and value, in an AND/OR
 * group with nested groups one level down. It edits a draft of a `Query` (`optimus-ext/query`,
 * the same tree a filter bar types): *Apply* sets `query` (empty rows dropped), *Clear* empties it,
 * and the draft follows `query` when that changes from outside.
 *
 * ```html
 * <ox-filter-builder [fields]="fields" [(query)]="query" />
 * ```
 *
 * Every word has an English default from Optimus's translation, and `texts` replaces any of them.
 */
@Component({
  selector: 'ox-filter-builder',
  imports: [Bind, FormsModule, NgTemplateOutlet, ButtonModule, DatePicker, InputNumber, InputText, Select, SelectButton],
  template: `
    <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: draft(), path: [] }" />

    <ng-template #groupTpl let-node let-path="path">
      <div [class]="cx('group', { nested: path.length > 0 })" [pBind]="ptm('group')" role="group" [attr.aria-label]="text('group')">
        <div [class]="cx('join')" [pBind]="ptm('join')">
          <span [class]="cx('joinLabel')" [pBind]="ptm('joinLabel')">{{ text('match') }}</span>
          <p-selectbutton
            [class]="cx('joinButtons')"
            [pt]="part('joinButtons')"
            [options]="joins()"
            optionLabel="label"
            optionValue="value"
            [allowEmpty]="false"
            size="small"
            [attr.aria-label]="text('match')"
            [ngModel]="node.join"
            [ngModelOptions]="{ standalone: true }"
            (ngModelChange)="setJoin(path, $event)"
          />
          @if (path.length > 0) {
            <p-button
              type="button"
              [class]="cx('remove')"
              [pt]="part('remove')"
              icon="pi pi-trash"
              [text]="true"
              [rounded]="true"
              size="small"
              severity="danger"
              [ariaLabel]="text('removeGroup')"
              (onClick)="remove(path)"
            />
          }
        </div>
        @for (child of node.children; track $index; let i = $index) {
          @if (child.kind === 'group') {
            <ng-container [ngTemplateOutlet]="groupTpl" [ngTemplateOutletContext]="{ $implicit: child, path: path.concat(i) }" />
          } @else {
            @let kind = kindOf(child);
            @let operator = operatorOf(child);
            @let arity = arityOf(operator);
            <div [class]="cx('row')" [pBind]="ptm('row')" role="group" [attr.aria-label]="rowLabel(i)">
              <p-select
                [class]="cx('field')"
                [pt]="part('field')"
                appendTo="body"
                [autofocus]="false"
                [options]="fieldOptions()"
                optionLabel="label"
                optionValue="value"
                [ariaLabel]="text('field')"
                [ngModel]="child.field ?? ''"
                [ngModelOptions]="{ standalone: true }"
                (ngModelChange)="setField(path.concat(i), $event)"
              />
              <p-select
                [class]="cx('operator')"
                [pt]="part('operator')"
                appendTo="body"
                [autofocus]="false"
                [options]="operatorOptions()[kind]"
                optionLabel="label"
                optionValue="value"
                [ariaLabel]="text('operator')"
                [ngModel]="operator"
                [ngModelOptions]="{ standalone: true }"
                (ngModelChange)="setOperator(path.concat(i), $event)"
              />
              <div [class]="cx('value', { two: arity === 2 })" [pBind]="ptm('value')">
                @for (slot of slots(arity); track slot) {
                  @let current = partOf(child, arity, slot);
                  @let valueLabel = arity === 2 ? (slot === 0 ? text('rangeFrom') : text('rangeTo')) : text('value');
                  @switch (kind) {
                    @case ('enum') {
                      <p-select
                        [class]="cx('input')"
                        [pt]="part('input')"
                        appendTo="body"
                        [autofocus]="false"
                        [options]="valueOptions(child)"
                        optionLabel="label"
                        optionValue="value"
                        [ariaLabel]="valueLabel"
                        [ngModel]="current"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setValue(path.concat(i), $event, slot)"
                      />
                    }
                    @case ('date') {
                      <p-datepicker
                        [class]="cx('input')"
                        [pt]="part('input')"
                        appendTo="body"
                        [autofocus]="false"
                        [ariaLabel]="valueLabel"
                        [dateFormat]="dateFormat()"
                        [firstDayOfWeek]="firstDayOfWeek()"
                        [showIcon]="true"
                        iconDisplay="input"
                        [ngModel]="dateOf(current)"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setValue(path.concat(i), toIso($event), slot)"
                      />
                    }
                    @case ('number') {
                      <p-inputnumber
                        [class]="cx('input')"
                        [pt]="part('input')"
                        [useGrouping]="false"
                        [maxFractionDigits]="6"
                        [ariaLabel]="valueLabel"
                        [placeholder]="valueLabel"
                        [ngModel]="current === '' ? null : +current"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setValue(path.concat(i), $event, slot)"
                      />
                    }
                    @default {
                      <input
                        pInputText
                        type="text"
                        [class]="cx('input')"
                        [pBind]="ptm('input')"
                        [attr.aria-label]="valueLabel"
                        [attr.placeholder]="text('valuePlaceholder')"
                        [ngModel]="current"
                        [ngModelOptions]="{ standalone: true }"
                        (ngModelChange)="setValue(path.concat(i), $event, slot)"
                      />
                    }
                  }
                }
              </div>
              <p-button
                type="button"
                [class]="cx('remove')"
                [pt]="part('remove')"
                icon="pi pi-times"
                [text]="true"
                [rounded]="true"
                size="small"
                severity="secondary"
                [ariaLabel]="text('removeCondition')"
                (onClick)="remove(path.concat(i))"
              />
            </div>
          }
        } @empty {
          <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ text('noConditions') }}</p>
        }
        <div [class]="cx('add')" [pBind]="ptm('add')">
          <p-button type="button" [class]="cx('addButton')" [pt]="part('addButton')" [label]="text('addCondition')" icon="pi pi-plus" size="small" [text]="true" (onClick)="addCondition(path)" />
          @if (path.length === 0) {
            <p-button type="button" [class]="cx('addButton')" [pt]="part('addButton')" [label]="text('addGroup')" icon="pi pi-sitemap" size="small" [text]="true" (onClick)="addGroup()" />
          }
        </div>
      </div>
    </ng-template>

    <div [class]="cx('footer')" [pBind]="ptm('footer')">
      @if (dirty()) {
        <span [class]="cx('dirty')" [pBind]="ptm('dirty')" role="status"><i class="pi pi-circle-fill" aria-hidden="true"></i> {{ text('unapplied') }}</span>
      }
      <span [class]="cx('spacer')"></span>
      <p-button type="button" [class]="cx('clear')" [pt]="part('clear')" [label]="text('clear')" severity="secondary" [outlined]="true" size="small" (onClick)="clear()" />
      <p-button type="button" [class]="cx('apply')" [pt]="part('apply')" [label]="text('apply')" icon="pi pi-check" size="small" [disabled]="!dirty()" (onClick)="apply()" />
    </div>
  `,
  providers: [FilterBuilderStyle, { provide: FILTER_BUILDER_INSTANCE, useExisting: OxFilterBuilder }, { provide: PARENT_INSTANCE, useExisting: OxFilterBuilder }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxFilterBuilder<T = unknown> extends BaseComponent<FilterBuilderPassThrough> {
  componentName = 'OxFilterBuilder';
  $pcOxFilterBuilder: OxFilterBuilder | undefined = inject(FILTER_BUILDER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(FilterBuilderStyle);

  /** The applied query; set on *Apply* and *Clear* (two-way). */
  readonly query = model<Query>(EMPTY_QUERY);
  /** The fields a condition can name, with their types; the first is the one a new row starts with. */
  readonly fields = input<readonly QueryField<T>[]>([]);
  /** Replaces any of the translation's words (see `FilterBuilderTextKey`); `{index}` is the row's number. */
  readonly texts = input<Readonly<Partial<Record<FilterBuilderTextKey, string>>>>({});
  /** A date's format, in PrimeNG's pattern (`yy-mm-dd`, `dd-mm-yy`); values are always `yyyy-mm-dd`. */
  readonly dateFormat = input('yy-mm-dd');
  /** `0` is Sunday, `1` Monday. */
  readonly firstDayOfWeek = input(1);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  private readonly words = computed<FilterBuilderTexts>(() => ({ ...this.translated(), ...this.texts() }));
  private readonly dates = new Map<string, Date | null>();

  /**
   * What is being edited; follows `query` when that changes from outside, and only then: fields
   * re-read with their translations must not throw unapplied rows away.
   */
  protected readonly draft = linkedSignal<Query>(() => toDraft(this.query(), untracked(() => this.fields()[0]?.key ?? null)));
  protected readonly dirty = computed(() => formatQuery(fromDraft(this.draft())) !== formatQuery(this.query()));

  protected readonly joins = computed<Option<QueryJoin>[]>(() => [
    { value: 'and', label: this.words().all },
    { value: 'or', label: this.words().any },
  ]);

  protected readonly fieldOptions = computed<Option<string>[]>(() => [
    ...this.fields().map((field) => ({ value: field.key, label: field.label })),
    { value: FREE, label: this.words().anyText },
  ]);

  protected readonly operatorOptions = computed(() => {
    const options = (kind: BuilderKind): Option<BuilderOperator>[] => BUILDER_OPERATORS[kind].map((op) => ({ value: op, label: this.words()[filterBuilderOperatorKey(op)] }));
    return { text: options('text'), enum: options('enum'), number: options('number'), date: options('date'), free: options('free') };
  });

  /** One stable options array per enum field (a fresh array each check would reset the select). */
  private readonly enumOptions = computed(() => new Map(this.fields().map((field) => [field.key, (field.options ?? []).map((option) => ({ value: option, label: option }))])));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected text(key: FilterBuilderTextKey): string {
    return this.words()[key];
  }

  protected rowLabel(index: number): string {
    return fill(this.words().condition, { index: index + 1 });
  }

  /** The `pt` of a child component: yours under `name`, on its root. */
  protected part(name: keyof FilterBuilderPassThrough): { root: Record<string, unknown> } {
    return { root: { ...this.ptm(name) } };
  }

  protected kindOf(node: QueryCondition): BuilderKind {
    if (node.field === null) return 'free';
    return this.fields().find((field) => field.key === node.field)?.type ?? 'text';
  }

  protected operatorOf(node: QueryCondition): BuilderOperator {
    return builderOperator(node, this.kindOf(node));
  }

  protected arityOf(operator: BuilderOperator): number {
    return builderArity(operator);
  }

  protected valueOptions(node: QueryCondition): Option<string>[] {
    return this.enumOptions().get(node.field ?? '') ?? NO_OPTIONS;
  }

  /** The value boxes an operator shows: none, one, or from and to. */
  protected slots(arity: number): readonly number[] {
    return SLOTS[arity] ?? SLOTS[1];
  }

  /** One value of a condition: the whole value, or one end of a range. */
  protected partOf(node: QueryCondition, arity: number, slot: number): string {
    if (arity !== 2) return node.value;
    const [from = '', to = ''] = node.value.split('..');
    return slot === 0 ? from : to;
  }

  /** The same `Date` for the same day, so the date picker's model stays stable between checks. */
  protected dateOf(value: string): Date | null {
    if (!this.dates.has(value)) this.dates.set(value, fromIso(value));
    return this.dates.get(value) ?? null;
  }

  protected toIso(date: Date | null): string {
    return toIso(date);
  }

  protected setJoin(path: Path, join: QueryJoin | null): void {
    if (join) this.edit(path, (node) => (node.kind === 'group' ? { ...node, join } : node));
  }

  protected setField(path: Path, key: string | null): void {
    const field = key ? key : null;
    this.edit(path, (node) => {
      if (node.kind !== 'condition') return node;
      const kind: BuilderKind = field === null ? 'free' : (this.fields().find((each) => each.key === field)?.type ?? 'text');
      return blankCondition(field, kind);
    });
  }

  protected setOperator(path: Path, operator: BuilderOperator | null): void {
    if (!operator) return;
    this.edit(path, (node) => {
      if (node.kind !== 'condition') return node;
      const keeps = builderArity(operator) === 1 && builderArity(this.operatorOf(node)) === 1;
      return withOperator(node, operator, keeps);
    });
  }

  protected setValue(path: Path, value: string | number | null, slot = 0): void {
    const text = value === null ? '' : String(value);
    this.edit(path, (node) => {
      if (node.kind !== 'condition') return node;
      if (node.op !== 'between') return { ...node, value: text };
      const [from = '', to = ''] = node.value.split('..');
      const [nextFrom, nextTo] = slot === 0 ? [text, to] : [from, text];
      return { ...node, value: nextFrom || nextTo ? `${nextFrom}..${nextTo}` : '' };
    });
  }

  protected addCondition(path: Path): void {
    const first = this.fields()[0];
    const added = blankCondition(first?.key ?? null, first?.type ?? 'free');
    this.edit(path, (node) => (node.kind === 'group' ? { ...node, children: [...node.children, added] } : node));
  }

  protected addGroup(): void {
    const first = this.fields()[0];
    const blank = (): QueryNode => blankCondition(first?.key ?? null, first?.type ?? 'free');
    this.draft.update((root) => ({ ...root, children: [...root.children, group('or', [blank(), blank()])] }));
  }

  protected remove(path: Path): void {
    const index = path[path.length - 1];
    this.edit(path.slice(0, -1), (node) => (node.kind === 'group' ? { ...node, children: node.children.filter((_, i) => i !== index) } : node));
  }

  protected clear(): void {
    this.query.set(EMPTY_QUERY);
    this.draft.set(group('and', [condition(this.fields()[0]?.key ?? null, '')]));
  }

  protected apply(): void {
    this.query.set(fromDraft(this.draft()));
  }

  private edit(path: Path, change: (node: QueryNode) => QueryNode): void {
    this.draft.update((root) => updateDraft(root, path, change));
  }

  /** The words from Optimus's translation, English where a key is missing. */
  private readTexts(): FilterBuilderTexts {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, string | undefined>>;
    const texts: Record<string, string> = {};
    for (const key of Object.keys(DEFAULT_TEXTS) as FilterBuilderTextKey[]) {
      const own = FILTER_BUILDER_TRANSLATION_KEYS[key];
      const found = SPOKEN.has(key) ? aria[own] : typeof translation[own] === 'string' ? (translation[own] as string) : undefined;
      texts[key] = found ?? DEFAULT_TEXTS[key];
    }
    return texts as FilterBuilderTexts;
  }
}
