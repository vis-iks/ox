import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { BaseEditableHolder } from '@openng/optimus-ui/baseeditableholder';
import { Bind } from '@openng/optimus-ui/bind';
import { IconField } from '@openng/optimus-ui/iconfield';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { PlusIcon } from '@openng/optimus-ui/icons/plus';
import { SearchIcon } from '@openng/optimus-ui/icons/search';
import { TimesIcon } from '@openng/optimus-ui/icons/times';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { map } from 'rxjs';
import { ICON_PICKER_PAGE, type IconSet, browseIcons, iconGridTarget, iconPickerValue, parseIconPickerValue, searchIcons, ICON_PICKER_COLUMNS } from './icon-picker-model';
import { IconPickerStyle } from './icon-picker-style';

/** A change of the value: the event that made it and the new value (`null` when removed). */
export interface IconPickerChangeEvent {
  readonly originalEvent: Event;
  readonly value: string | null;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface IconPickerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  field?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  preview?: Record<string, unknown>;
  name?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  chevron?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  sets?: Record<string, unknown>;
  search?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  scroll?: Record<string, unknown>;
  group?: Record<string, unknown>;
  groupLabel?: Record<string, unknown>;
  grid?: Record<string, unknown>;
  tile?: Record<string, unknown>;
  footer?: Record<string, unknown>;
  footerName?: Record<string, unknown>;
  remove?: Record<string, unknown>;
}

/**
 * The texts it shows or speaks. `choose`, `clear`, `searchPlaceholder`, `suggested`, `all`, `loading`,
 * `noResults` (`{query}`), `results` (`{total}`) and `browse` (`{total}`) are top-level keys of
 * Optimus's `translation`; `change`, `search` and `set` are spoken, so they are under `translation.aria`.
 */
export const ICON_PICKER_TRANSLATION_KEYS = {
  choose: 'oxIconPickerChoose',
  clear: 'oxIconPickerClear',
  searchPlaceholder: 'oxIconPickerSearchPlaceholder',
  suggested: 'oxIconPickerSuggested',
  all: 'oxIconPickerAll',
  loading: 'oxIconPickerLoading',
  noResults: 'oxIconPickerNoResults',
  results: 'oxIconPickerResults',
  browse: 'oxIconPickerBrowse',
  change: 'oxIconPickerChange',
  search: 'oxIconPickerSearch',
  set: 'oxIconPickerSet',
} as const;

const DEFAULT_TEXTS = {
  choose: 'Choose icon',
  clear: 'Remove icon',
  searchPlaceholder: 'Search icons',
  suggested: 'Suggested',
  all: 'All icons',
  loading: 'Loading icons…',
  noResults: 'No icon matches “{query}”.',
  results: 'Matching icons: {total}',
  browse: '{total} icons',
  change: 'Change',
  search: 'Search icons',
  set: 'Icon set',
};

const SPOKEN: readonly string[] = ['change', 'search', 'set'];

/** What the icon slot draws. */
export interface IconPickerIconContext {
  /** The icon's name within its set. */
  readonly $implicit: string;
  /** What picking it stores. */
  readonly value: string;
  /** The set it is from. */
  readonly set: IconSet;
  /** The size to draw it at, in pixels. */
  readonly size: number;
}

/**
 * Draws an icon from its name: the field's preview and the grid's tiles. The picker
 * knows no icon font, so without it a tile shows the name as text. Give it a `size`-pixel box.
 */
@Directive({ selector: 'ng-template[oxIconPickerIcon]' })
export class OxIconPickerIcon {
  readonly template = inject<TemplateRef<IconPickerIconContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxIconPickerIcon, context: unknown): context is IconPickerIconContext {
    void context;
    return true;
  }
}

const ICON_PICKER_INSTANCE = new InjectionToken<OxIconPicker>('ICON_PICKER_INSTANCE');

export const ICON_PICKER_VALUE_ACCESSOR = {
  provide: NG_VALUE_ACCESSOR,
  useExisting: forwardRef(() => OxIconPicker),
  multi: true,
};

let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Picks one icon from the sets the app gives. A form control (`ngModel`, `formControl`) holding the
 * icon's value or `null`. It looks like a field (the icon, its name, a chevron, × to remove) or,
 * `compact`, just the icon in a square. A click opens a grid in a popup anchored to it:
 * suggestions first, then every icon of the set, a page at a time as you scroll, the names loaded
 * only when the popup first opens. Typing searches, the arrow keys move through the grid (a row at
 * a time), Enter picks, Escape closes. With more than one set a switch on top changes set.
 *
 * It knows no icon font: a set is a list of names, and the `oxIconPickerIcon` slot draws one.
 *
 * ```html
 * <ox-icon-picker [sets]="sets" [(ngModel)]="icon">
 *   <ng-template oxIconPickerIcon let-name let-size="size"><i [class]="'pi pi-' + name"></i></ng-template>
 * </ox-icon-picker>
 * ```
 */
@Component({
  selector: 'ox-icon-picker',
  imports: [Bind, ChevronDownIcon, FormsModule, IconField, InputIcon, InputText, NgTemplateOutlet, PlusIcon, Popover, SearchIcon, SelectButton, TimesIcon],
  template: `
    <ng-template #draw let-name="name" let-set="set" let-size="size">
      @if (ownIcon(); as slot) {
        <ng-container [ngTemplateOutlet]="slot" [ngTemplateOutletContext]="{ $implicit: name, value: valueFor(set, name), set, size }" />
      } @else {
        <span class="ox-icon-picker-fallback">{{ name }}</span>
      }
    </ng-template>

    <ng-template #tile let-name let-index="index">
      @let value = valueFor(set(), name);
      <button
        type="button"
        role="option"
        tabindex="-1"
        [class]="cx('tile', { selected: value === current()?.value, active: index === active() })"
        [pBind]="ptm('tile')"
        [attr.id]="tileId(index)"
        [attr.aria-selected]="value === current()?.value"
        [attr.aria-label]="name"
        (mouseenter)="active.set(index)"
        (click)="choose(value, $event)"
      >
        <ng-container [ngTemplateOutlet]="draw" [ngTemplateOutletContext]="{ name, set: set(), size: set().tileSize ?? 20 }" />
      </button>
    </ng-template>

    <div [class]="cx('field', { compact: compact(), open: open() })" [pBind]="ptm('field')">
      <button
        #trigger
        type="button"
        [class]="cx('trigger')"
        [pBind]="ptm('trigger')"
        [attr.id]="inputId() ?? null"
        [disabled]="$disabled()"
        aria-haspopup="dialog"
        [attr.aria-expanded]="open()"
        [attr.aria-label]="triggerLabel()"
        [attr.title]="compact() ? triggerLabel() : null"
        (click)="toggle($event)"
      >
        @if (shownRef(); as ref) {
          <span [class]="cx('preview', { placeholder: !current() })" [pBind]="ptm('preview')">
            <ng-container [ngTemplateOutlet]="draw" [ngTemplateOutletContext]="{ name: ref.name, set: ref.set, size: compact() ? 20 : 18 }" />
          </span>
        } @else if (compact()) {
          <span [class]="cx('preview', { placeholder: true })" [pBind]="ptm('preview')"><svg data-p-icon="plus" aria-hidden="true"></svg></span>
        }
        @if (!compact()) {
          <span [class]="cx('name', { empty: !current() })" [pBind]="ptm('name')">{{ current()?.name ?? texts().choose }}</span>
        }
      </button>
      @if (!compact()) {
        @if (current() && !$disabled()) {
          <button type="button" [class]="cx('clear')" [pBind]="ptm('clear')" [attr.aria-label]="texts().clear" [attr.title]="texts().clear" (click)="clear($event)">
            <svg data-p-icon="times" aria-hidden="true"></svg>
          </button>
        }
        <span [class]="cx('chevron')" [pBind]="ptm('chevron')" aria-hidden="true"><svg data-p-icon="chevron-down"></svg></span>
      }
    </div>

    <p-popover #popover appendTo="body" [ariaLabel]="texts().choose" (onShow)="opened()" (onHide)="closed()">
      <div #panel [class]="cx('panel')" [pBind]="ptm('panel')">
        @if (sets().length > 1) {
          <div [class]="cx('sets')" [pBind]="ptm('sets')">
            <p-selectbutton
              [options]="setOptions()"
              optionLabel="label"
              optionValue="id"
              [allowEmpty]="false"
              [attr.aria-label]="texts().set"
              [ngModel]="setId()"
              [ngModelOptions]="{ standalone: true }"
              (ngModelChange)="selectSet($event)"
            />
          </div>
        }
        <p-iconfield>
          <p-inputicon><svg data-p-icon="search" aria-hidden="true"></svg></p-inputicon>
          <input
            pInputText
            type="text"
            role="combobox"
            autocomplete="off"
            aria-autocomplete="list"
            aria-expanded="true"
            [class]="cx('search')"
            [pBind]="ptm('search')"
            [attr.placeholder]="texts().searchPlaceholder"
            [attr.aria-label]="texts().search"
            [attr.aria-controls]="gridId"
            [attr.aria-activedescendant]="activeId()"
            [value]="query()"
            (input)="onQuery($event)"
            (keydown)="onKey($event)"
          />
        </p-iconfield>
        <div [class]="cx('scroll')" [pBind]="ptm('scroll')" [id]="gridId" role="listbox" [attr.aria-label]="texts().search" (scroll)="onScroll($event)">
          @for (group of groups(); track group.start) {
            <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-label]="group.label">
              @if (group.label) {
                <span [class]="cx('groupLabel')" [pBind]="ptm('groupLabel')" aria-hidden="true">{{ group.label }}</span>
              }
              <div [class]="cx('grid')" [pBind]="ptm('grid')" role="presentation">
                @for (name of group.names; track $index) {
                  <ng-container [ngTemplateOutlet]="tile" [ngTemplateOutletContext]="{ $implicit: name, index: group.start + $index }" />
                }
              </div>
            </div>
          }
        </div>
        <p [class]="cx('hint', { shown: shown().length === 0 })" [pBind]="ptm('hint')" aria-live="polite">{{ hint() }}</p>
        @if (shown().length > 0 || (compact() && current())) {
          <div [class]="cx('footer')" [pBind]="ptm('footer')">
            <span [class]="cx('footerName')" [pBind]="ptm('footerName')">{{ shown()[active()] }}</span>
            <!-- Compact: the field has no remove button of its own, so removing the icon is offered here. -->
            @if (compact() && current() && !$disabled()) {
              <button type="button" [class]="cx('remove')" [pBind]="ptm('remove')" (click)="clear($event); popover.hide()">{{ texts().clear }}</button>
            }
          </div>
        }
      </div>
    </p-popover>
  `,
  providers: [ICON_PICKER_VALUE_ACCESSOR, IconPickerStyle, { provide: ICON_PICKER_INSTANCE, useExisting: OxIconPicker }, { provide: PARENT_INSTANCE, useExisting: OxIconPicker }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '[attr.id]': 'null' },
  hostDirectives: [Bind],
})
export class OxIconPicker extends BaseEditableHolder<IconPickerPassThrough> {
  componentName = 'OxIconPicker';
  $pcOxIconPicker: OxIconPicker | undefined = inject(ICON_PICKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(IconPickerStyle);

  /** The sets offered, the first one opening by default; a switch shows when there are two or more. */
  readonly sets = input.required<readonly IconSet[]>();
  /** Names the field's button, so a `<label for>` points at it; the host keeps no `id`. */
  readonly inputId = input<string | null>(null);
  /** Just the icon, in a square the height of a field (beside a title); otherwise a full field. */
  readonly compact = input(false, { transform: booleanAttribute });
  /** An icon value shown faded while nothing is picked: what the record falls back to. */
  readonly placeholder = input<string | null>(null);
  /** `oxIconPickerIcon` as an input, for a wrapper that passes its own content on. */
  readonly iconTemplate = input<TemplateRef<IconPickerIconContext> | null>(null);

  /** An icon was picked or removed. */
  readonly onChange = output<IconPickerChangeEvent>();
  /** The grid opened. */
  readonly onShow = output<void>();
  /** The grid closed. */
  readonly onHide = output<void>();

  private readonly iconSlot = contentChild(OxIconPickerIcon);
  protected readonly ownIcon = computed(() => this.iconTemplate() ?? this.iconSlot()?.template ?? null);
  private readonly popover = viewChild.required(Popover);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  private readonly uid = `ox-icon-picker-${++nextId}`;
  protected readonly gridId = `${this.uid}-grid`;
  protected readonly open = signal(false);
  protected readonly query = signal('');
  /** The set the grid shows. */
  protected readonly setId = signal('');
  /** The highlighted tile: the arrow keys and the pointer move it, Enter picks it. */
  protected readonly active = signal(0);
  /** How many tiles are drawn; grows a page at a time. */
  private readonly limit = signal(ICON_PICKER_PAGE);
  /** The names of each set that has loaded. */
  private readonly loaded = signal<Readonly<Record<string, readonly string[]>>>({});
  private readonly loading = new Set<string>();

  protected readonly set = computed<IconSet>(() => this.sets().find((each) => each.id === this.setId()) ?? this.sets()[0]);
  protected readonly setOptions = computed(() => this.sets().map((each) => ({ id: each.id, label: each.label })));
  private readonly names = computed(() => this.loaded()[this.set().id] ?? null);
  private readonly matches = computed(() => {
    const names = this.names();
    const query = this.query();
    const set = this.set();
    if (query.trim() === '') return browseIcons(set.suggestions ?? [], names);
    return names ? (set.search ?? searchIcons)(names, query) : [];
  });
  protected readonly searching = computed(() => this.query().trim() !== '');
  protected readonly shown = computed(() => this.matches().slice(0, this.limit()));
  /** How many of the tiles are the set's suggestions: a group of their own above the rest. */
  private readonly split = computed(() => (this.searching() ? 0 : Math.min(this.set().suggestions?.length ?? 0, this.shown().length)));
  protected readonly groups = computed<readonly { readonly label: string | null; readonly start: number; readonly names: readonly string[] }[]>(() => {
    const shown = this.shown();
    const split = this.split();
    if (split === 0) return shown.length ? [{ label: null, start: 0, names: shown }] : [];
    const suggested = { label: this.texts().suggested, start: 0, names: shown.slice(0, split) };
    return split < shown.length ? [suggested, { label: this.texts().all, start: split, names: shown.slice(split) }] : [suggested];
  });
  protected readonly total = computed(() => this.matches().length);
  protected readonly hint = computed(() => {
    const texts = this.texts();
    if (this.names() === null) return texts.loading;
    if (!this.searching()) return fill(texts.browse, { total: this.total() });
    return this.total() === 0 ? fill(texts.noResults, { query: this.query() }) : fill(texts.results, { total: this.total() });
  });
  protected readonly activeId = computed(() => (this.shown().length > 0 && this.open() ? this.tileId(this.active()) : null));

  /** The picked value split into its set and name; `null` when empty or no set claims it. */
  protected readonly current = computed(() => {
    const value = this.modelValue() as string | null | undefined;
    const ref = parseIconPickerValue(this.sets(), value);
    return ref ? { ...ref, value: value as string } : null;
  });
  protected readonly placeholderRef = computed(() => parseIconPickerValue(this.sets(), this.placeholder()));
  /** What the preview draws: the pick, else the faded default. */
  protected readonly shownRef = computed(() => this.current() ?? this.placeholderRef());
  protected readonly triggerLabel = computed(() => (this.current() ? this.texts().change : this.texts().choose));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  override writeControlValue(value: unknown, setModelValue?: (value: unknown) => void): void {
    setModelValue?.(typeof value === 'string' && value ? value : null);
  }

  protected tileId(index: number): string {
    return `${this.uid}-${index}`;
  }

  /** What picking `name` in `set` stores. */
  protected valueFor(set: IconSet, name: string): string {
    return iconPickerValue(set, name);
  }

  /** Opens or closes the grid. */
  toggle(event: Event): void {
    if (this.$disabled()) return;
    if (!this.open()) this.selectSet(this.current()?.set.id ?? this.sets()[0]?.id ?? '');
    this.popover().toggle(event, this.trigger().nativeElement);
  }

  protected selectSet(id: string): void {
    this.setId.set(id);
    this.limit.set(ICON_PICKER_PAGE);
    this.active.set(0);
    const set = this.sets().find((each) => each.id === id);
    if (!set || this.loaded()[id] || this.loading.has(id)) return;
    this.loading.add(id);
    void set.loadNames().then((names) => {
      this.loading.delete(id);
      this.loaded.update((all) => ({ ...all, [id]: names }));
    });
  }

  /** The grid opened: start on the current icon (or the first), with the search focused. */
  protected opened(): void {
    this.open.set(true);
    const current = this.current();
    this.active.set(Math.max(0, current && current.set.id === this.set().id ? this.shown().indexOf(current.name) : -1));
    this.onShow.emit();
    setTimeout(() => this.panel()?.nativeElement.querySelector('input')?.focus());
  }

  protected closed(): void {
    this.open.set(false);
    this.onModelTouched();
    // Where a pick or Escape leaves focus: the field, not the page's top.
    const focused = document.activeElement;
    if (!focused || focused === document.body || this.panel()?.nativeElement.contains(focused)) this.trigger().nativeElement.focus();
    this.onHide.emit();
  }

  protected onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.limit.set(ICON_PICKER_PAGE);
    this.active.set(0);
  }

  /** Near the bottom of the grid: draw the next page. */
  protected onScroll(event: Event): void {
    const grid = event.target as HTMLElement;
    if (grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 80) this.more();
  }

  private more(): void {
    if (this.limit() < this.total()) this.limit.update((limit) => limit + ICON_PICKER_PAGE);
  }

  /** From the search box: arrows move through the grid (a row at a time), Enter picks. */
  protected onKey(event: KeyboardEvent): void {
    const next = iconGridTarget(this.active(), event.key, this.shown().length, this.split());
    if (next !== null) {
      event.preventDefault();
      if (next >= this.shown().length - ICON_PICKER_COLUMNS) this.more();
      this.active.set(next);
      this.panel()?.nativeElement.querySelector(`[id="${this.tileId(next)}"]`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const name = this.shown()[this.active()];
      if (name) this.choose(this.valueFor(this.set(), name), event);
    }
  }

  protected choose(value: string, event: Event): void {
    this.commit(value, event);
    this.popover().hide();
  }

  protected clear(event: Event): void {
    this.commit(null, event);
  }

  private commit(next: string | null, event: Event): void {
    this.writeModelValue(next);
    this.onModelChange(next);
    this.onModelTouched();
    this.onChange.emit({ originalEvent: event, value: next });
  }

  private readTexts(): Readonly<Record<keyof typeof DEFAULT_TEXTS, string>> {
    const top = (this.config.translation ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    return Object.fromEntries(
      (Object.keys(DEFAULT_TEXTS) as (keyof typeof DEFAULT_TEXTS)[]).map((name) => {
        const value = (SPOKEN.includes(name) ? aria : top)[ICON_PICKER_TRANSLATION_KEYS[name]];
        return [name, typeof value === 'string' ? value : DEFAULT_TEXTS[name]];
      }),
    ) as Record<keyof typeof DEFAULT_TEXTS, string>;
  }
}
