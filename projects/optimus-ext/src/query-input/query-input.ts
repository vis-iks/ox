import { CdkConnectedOverlay, CdkOverlayOrigin, type ConnectedPosition } from '@angular/cdk/overlay';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, computed, contentChild, inject, input, model, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ExclamationTriangleIcon } from '@openng/optimus-ui/icons/exclamationtriangle';
import { FilterIcon } from '@openng/optimus-ui/icons/filter';
import { TimesIcon } from '@openng/optimus-ui/icons/times';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { EMPTY_QUERY, type Query, type QueryField, addToQuery, formatNode, parseQuery, removeFromQuery } from 'optimus-ext/query';
import { map } from 'rxjs';
import { type QueryChip, type QuerySuggestion, endsWithTerm, lastWord, queryChipParts, queryChips, querySuggestions } from './query-input-model';
import { QueryInputStyle } from './query-input-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface QueryInputPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  box?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  content?: Record<string, unknown>;
  chips?: Record<string, unknown>;
  chip?: Record<string, unknown>;
  warning?: Record<string, unknown>;
  chipText?: Record<string, unknown>;
  remove?: Record<string, unknown>;
  field?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  list?: Record<string, unknown>;
  option?: Record<string, unknown>;
  optionLabel?: Record<string, unknown>;
  optionDetail?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `placeholder` and `unknown` (`{field}`) at the
 * top level; the spoken ones, `label`, `chips`, `edit` and `remove` (`{filter}`), `clear` and
 * `suggestions`, under `translation.aria`.
 */
export const QUERY_INPUT_TRANSLATION_KEYS = {
  placeholder: 'oxQueryInputPlaceholder',
  unknown: 'oxQueryInputUnknown',
  label: 'oxQueryInputLabel',
  chips: 'oxQueryInputChips',
  edit: 'oxQueryInputEdit',
  remove: 'oxQueryInputRemove',
  clear: 'oxQueryInputClear',
  suggestions: 'oxQueryInputSuggestions',
} as const;

/** The words of `ox-query-input`, already translated; `{filter}` and `{field}` are filled in. */
export interface QueryInputTexts {
  /** Shown while there is no chip and nothing typed. */
  readonly placeholder: string;
  /** The tooltip and spoken name of a chip naming a field the input does not know; `{field}`. */
  readonly unknown: string;
  /** The field's name. */
  readonly label: string;
  /** The name of the list of chips. */
  readonly chips: string;
  /** A chip's edit button; `{filter}` is the chip's text. */
  readonly edit: string;
  /** A chip's remove button; `{filter}` is the chip's text. */
  readonly remove: string;
  /** The button that removes every chip. */
  readonly clear: string;
  /** The name of the suggestion list. */
  readonly suggestions: string;
}

const DEFAULT_TEXTS: QueryInputTexts = {
  placeholder: 'Filter… e.g. status:open -label:wontfix',
  unknown: 'Unknown field: {field}',
  label: 'Add a filter',
  chips: 'Active filters',
  edit: 'Edit filter {filter}',
  remove: 'Remove filter {filter}',
  clear: 'Clear all filters',
  suggestions: 'Suggestions',
};

const SPOKEN: readonly (keyof QueryInputTexts)[] = ['label', 'chips', 'edit', 'remove', 'clear', 'suggestions'];

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/** The context of `oxQueryChip`. */
export interface QueryChipContext {
  /** The chip. */
  readonly $implicit: QueryChip;
}
/** The context of `oxQuerySuggestion`. */
export interface QuerySuggestionContext {
  /** The suggestion. */
  readonly $implicit: QuerySuggestion;
  /** Whether the arrow keys (or the pointer) are on it. */
  readonly active: boolean;
}

/**
 * Draws what is inside a chip's edit button, in place of its text (`status:open`): a swatch, an
 * avatar, a friendlier wording. The chip keeps its edit and remove buttons.
 */
@Directive({ selector: 'ng-template[oxQueryChip]' })
export class OxQueryChip {
  readonly template = inject<TemplateRef<QueryChipContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxQueryChip, context: unknown): context is QueryChipContext {
    void context;
    return true;
  }
}

/** Draws what is inside one suggestion, in place of the name and its field. The option keeps its role and click. */
@Directive({ selector: 'ng-template[oxQuerySuggestion]' })
export class OxQuerySuggestion {
  readonly template = inject<TemplateRef<QuerySuggestionContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxQuerySuggestion, context: unknown): context is QuerySuggestionContext {
    void context;
    return true;
  }
}

const QUERY_INPUT_INSTANCE = new InjectionToken<OxQueryInput>('QUERY_INPUT_INSTANCE');

let nextId = 0;

/**
 * A search field where `status:open priority:high "free text"` becomes removable chips: ANDed, with
 * `-` to exclude and `OR` and parentheses for groups (`optimus-ext/query` has the syntax).
 * Field names are suggested from `fields`, and an enum field's values after `field:`; the arrow keys
 * pick, Enter or Tab takes one. Enter adds what is typed, Backspace in the empty field takes the last
 * chip back for editing, as does a click on a chip. A chip naming an unknown field says so. It only
 * holds the `query`; applying it to rows is `filterRows` or the server's job.
 *
 * ```html
 * <ox-query-input [(query)]="query" [fields]="fields" />
 * ```
 */
@Component({
  selector: 'ox-query-input',
  imports: [Bind, CdkConnectedOverlay, CdkOverlayOrigin, ExclamationTriangleIcon, FilterIcon, NgTemplateOutlet, TimesIcon, Tooltip],
  template: `
    <!-- A click anywhere in the box is a click in the field, and an option is clicked while focus stays in the field (the combobox pattern): the keyboard's way in is the field and the buttons. -->
    <!-- eslint-disable @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div [class]="cx('box', { focused: focused() })" [pBind]="ptm('box')" cdkOverlayOrigin #origin="cdkOverlayOrigin" (click)="focusField($event)">
      <span [class]="cx('icon')" [pBind]="ptm('icon')" aria-hidden="true"><svg data-p-icon="filter"></svg></span>
      <div [class]="cx('content')" [pBind]="ptm('content')">
        @if (chips().length) {
          <ul [class]="cx('chips')" [pBind]="ptm('chips')" [attr.aria-label]="t().chips">
            @for (chip of chips(); track $index) {
              <li [class]="cx('chip', { chip })" [pBind]="ptm('chip')">
                @if (chip.unknown.length) {
                  <span [class]="cx('warning')" [pBind]="ptm('warning')" role="img" [attr.aria-label]="unknownText(chip)" [pTooltip]="unknownText(chip)"><svg data-p-icon="exclamation-triangle" aria-hidden="true"></svg></span>
                }
                <button type="button" [class]="cx('chipText')" [pBind]="ptm('chipText')" [attr.aria-label]="fill(t().edit, chip.text)" (click)="edit(chip.index)">
                  @if (ownChip(); as own) {
                    <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: chip }" />
                  } @else {
                    @for (part of parts(chip.text); track $index) {<span [class]="cx('chipPart', { kind: part.kind })">{{ part.text }}</span>}
                  }
                </button>
                <button type="button" [class]="cx('remove')" [pBind]="ptm('remove')" [attr.aria-label]="fill(t().remove, chip.text)" (click)="remove(chip.index)">
                  <svg data-p-icon="times" aria-hidden="true"></svg>
                </button>
              </li>
            }
          </ul>
        }
        <input
          #field
          type="text"
          role="combobox"
          autocomplete="off"
          spellcheck="false"
          aria-autocomplete="list"
          [class]="cx('field')"
          [pBind]="ptm('field')"
          [attr.aria-label]="ariaLabel() ?? t().label"
          [attr.aria-expanded]="open()"
          [attr.aria-controls]="uid + '-list'"
          [attr.aria-activedescendant]="open() && activeIndex() >= 0 ? suggestions()[activeIndex()].id : null"
          [attr.placeholder]="chips().length ? null : (placeholder() ?? t().placeholder)"
          [value]="text()"
          (input)="onInput($event)"
          (keydown)="onKeydown($event)"
          (focus)="focused.set(true)"
          (blur)="onBlur()"
        />
      </div>
      @if (chips().length) {
        <button type="button" [class]="cx('clear')" [pBind]="ptm('clear')" [attr.aria-label]="t().clear" [pTooltip]="t().clear" (click)="clear()">
          <svg data-p-icon="times" aria-hidden="true"></svg>
        </button>
      }
    </div>
    <!-- On the body (a CDK overlay), so a toolbar or pane that clips never cuts the list off. -->
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayMinWidth]="'16rem'"
      [cdkConnectedOverlayViewportMargin]="8"
      [cdkConnectedOverlayDisableClose]="true"
    >
      <ul [class]="cx('list')" [pBind]="ptm('list')" role="listbox" [id]="uid + '-list'" [attr.aria-label]="t().suggestions">
        @for (suggestion of suggestions(); track suggestion.id; let i = $index) {
          <li
            role="option"
            [class]="cx('option', { active: i === activeIndex() })"
            [pBind]="ptm('option')"
            [id]="suggestion.id"
            [attr.aria-selected]="i === activeIndex()"
            (mousedown)="$event.preventDefault()"
            (click)="apply(suggestion)"
          >
            @if (ownSuggestion(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: suggestion, active: i === activeIndex() }" />
            } @else {
              <span [class]="cx('optionLabel', { complete: suggestion.complete })" [pBind]="ptm('optionLabel')">{{ suggestion.label }}</span>
              <span [class]="cx('optionDetail')" [pBind]="ptm('optionDetail')">{{ suggestion.detail }}</span>
            }
          </li>
        }
      </ul>
    </ng-template>
  `,
  providers: [QueryInputStyle, { provide: QUERY_INPUT_INSTANCE, useExisting: OxQueryInput }, { provide: PARENT_INSTANCE, useExisting: OxQueryInput }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxQueryInput extends BaseComponent<QueryInputPassThrough> {
  componentName = 'OxQueryInput';
  $pcOxQueryInput: OxQueryInput | undefined = inject(QUERY_INPUT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(QueryInputStyle);

  /** The query, as chips; two-way. A new object on every change. */
  readonly query = model<Query>(EMPTY_QUERY);
  /** The fields a query may name, for the suggestions and to flag unknown ones. */
  readonly fields = input<readonly QueryField<never>[]>([]);
  /** Shown while empty; the translation's by default. */
  readonly placeholder = input<string | null>(null);
  /** The field's accessible name (already translated); the translation's by default. */
  readonly ariaLabel = input<string | null>(null);
  /** Words of your own over the translation's. */
  readonly texts = input<Partial<QueryInputTexts>>({});
  /** `oxQueryChip` as an input, for a wrapper that passes its own content on. */
  readonly chipTemplate = input<TemplateRef<QueryChipContext> | null>(null);
  /** `oxQuerySuggestion` as an input, for a wrapper that passes its own content on. */
  readonly suggestionTemplate = input<TemplateRef<QuerySuggestionContext> | null>(null);
  /** `oxQueryChip`, as content. */
  readonly chipSlot = contentChild(OxQueryChip);
  /** `oxQuerySuggestion`, as content. */
  readonly suggestionSlot = contentChild(OxQuerySuggestion);

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly uid = `ox-query-input-${++nextId}`;
  protected readonly text = signal('');
  protected readonly focused = signal(false);
  protected readonly activeIndex = signal(-1);
  private readonly dismissed = signal(false);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.config.translation)), { initialValue: this.config.translation });

  protected readonly t = computed<QueryInputTexts>(() => {
    const top = (this.translated() ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    const own = this.texts();
    const read = (name: keyof QueryInputTexts): string => {
      const value = (SPOKEN.includes(name) ? aria : top)[QUERY_INPUT_TRANSLATION_KEYS[name]];
      return own[name] ?? (typeof value === 'string' ? value : DEFAULT_TEXTS[name]);
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as (keyof QueryInputTexts)[]).map((name) => [name, read(name)])) as unknown as QueryInputTexts;
  });
  protected readonly ownChip = computed(() => this.chipTemplate() ?? this.chipSlot()?.template ?? null);
  protected readonly ownSuggestion = computed(() => this.suggestionTemplate() ?? this.suggestionSlot()?.template ?? null);
  protected readonly chips = computed(() => queryChips(this.query(), this.fields()));
  protected readonly suggestions = computed(() => querySuggestions(this.text(), this.fields(), this.uid));
  protected readonly open = computed(() => this.focused() && !this.dismissed() && this.suggestions().length > 0);

  /** Under the field, or above it when there is no room below. */
  protected readonly positions: ConnectedPosition[] = [
    { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 2 },
    { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -2 },
  ];

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Puts the caret in the field. */
  focus(): void {
    this.field().nativeElement.focus();
  }

  protected readonly parts = queryChipParts;

  protected fill(text: string, filter: string): string {
    return fill(text, { filter });
  }

  protected unknownText(chip: QueryChip): string {
    return fill(this.t().unknown, { field: chip.unknown.join(', ') });
  }

  protected focusField(event: MouseEvent): void {
    if ((event.target as HTMLElement).closest('button')) return;
    this.focus();
  }

  protected onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.text.set(value);
    this.dismissed.set(false);
    this.activeIndex.set(-1);
    // A finished `field:value` followed by a space becomes a chip at once.
    if (endsWithTerm(value)) this.commit();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count = this.suggestions().length;
    switch (event.key) {
      case 'ArrowDown':
        if (!count) return;
        this.dismissed.set(false);
        this.activeIndex.update((i) => (i + 1) % count);
        break;
      case 'ArrowUp':
        if (!count) return;
        this.activeIndex.update((i) => (i <= 0 ? count - 1 : i - 1));
        break;
      case 'Tab':
        if (!this.open() || this.activeIndex() < 0) return;
        this.apply(this.suggestions()[this.activeIndex()]);
        break;
      case 'Enter':
        if (this.open() && this.activeIndex() >= 0) this.apply(this.suggestions()[this.activeIndex()]);
        else this.commit();
        break;
      case 'Escape':
        if (this.open()) this.dismissed.set(true);
        else if (this.text()) this.setText('');
        else return;
        break;
      case 'Backspace':
        if (this.text() !== '' || this.query().children.length === 0) return;
        this.edit(this.query().children.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.activeIndex.set(-1);
  }

  protected apply(suggestion: QuerySuggestion): void {
    const { start } = lastWord(this.text());
    this.setText(this.text().slice(0, start) + suggestion.insert);
    this.activeIndex.set(-1);
    if (suggestion.complete) this.commit();
    this.focus();
  }

  /** Adds what is typed as chips. */
  protected commit(): void {
    const parsed = parseQuery(this.text());
    if (parsed.children.length) this.query.set(addToQuery(this.query(), parsed));
    this.setText('');
  }

  protected remove(index: number): void {
    this.query.set(removeFromQuery(this.query(), index));
    this.focus();
  }

  /** Takes a chip back into the text field for editing. */
  protected edit(index: number): void {
    const node = this.query().children[index];
    if (!node) return;
    const typed = this.text().trim();
    this.query.set(removeFromQuery(this.query(), index));
    this.setText(`${typed ? `${typed} ` : ''}${formatNode(node)}`);
    this.focus();
  }

  protected clear(): void {
    this.query.set(EMPTY_QUERY);
    this.setText('');
    this.focus();
  }

  private setText(value: string): void {
    this.text.set(value);
    this.field().nativeElement.value = value;
  }
}
