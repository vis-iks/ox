import { A11yModule } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, afterNextRender, booleanAttribute, computed, contentChild, effect, inject, input, linkedSignal, model, numberAttribute, output, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SpinnerIcon } from '@openng/optimus-ui/icons/spinner';
import { OxKbd } from 'optimus-ext/kbd';
import { map } from 'rxjs';
import { type HighlightPart, type PaletteGroup, type PaletteItem, type PaletteRow, countItems, filterGroups, highlightParts, paletteKeyTarget, paletteSections } from './command-palette-model';
import { CommandPaletteStyle } from './command-palette-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface CommandPalettePassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  mask?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  search?: Record<string, unknown>;
  searchIcon?: Record<string, unknown>;
  input?: Record<string, unknown>;
  esc?: Record<string, unknown>;
  summary?: Record<string, unknown>;
  list?: Record<string, unknown>;
  group?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  option?: Record<string, unknown>;
  icon?: Record<string, unknown>;
  label?: Record<string, unknown>;
  match?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  tag?: Record<string, unknown>;
  shortcut?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  loading?: Record<string, unknown>;
  more?: Record<string, unknown>;
  footer?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `placeholder`, `empty` (`{query}`), `loading`,
 * `count` (`{count}`), `more`, `recent`, `keys` and `esc` at the top level; the spoken names of the
 * dialog (`label`) and of the list (`list`) under `translation.aria`.
 */
export const COMMAND_PALETTE_TRANSLATION_KEYS = {
  placeholder: 'oxCommandPalettePlaceholder',
  empty: 'oxCommandPaletteEmpty',
  loading: 'oxCommandPaletteLoading',
  count: 'oxCommandPaletteCount',
  more: 'oxCommandPaletteMore',
  recent: 'oxCommandPaletteRecent',
  keys: 'oxCommandPaletteKeys',
  esc: 'oxCommandPaletteEsc',
  label: 'oxCommandPaletteLabel',
  list: 'oxCommandPaletteList',
} as const;

/** The words of `ox-command-palette`, already translated; `{query}` and `{count}` are filled in. */
export interface CommandPaletteTexts {
  /** The search field's placeholder. */
  readonly placeholder: string;
  /** What shows when nothing matches; `{query}` is the typed text. */
  readonly empty: string;
  /** What shows while `loading`. */
  readonly loading: string;
  /** The line above the results when `showCount` is on; `{count}`. */
  readonly count: string;
  /** The button that shows the next batch. */
  readonly more: string;
  /** The heading over `recent` items. */
  readonly recent: string;
  /** The hint in the footer. */
  readonly keys: string;
  /** The Esc key cap beside the field. */
  readonly esc: string;
  /** The dialog's and the field's accessible name. */
  readonly label: string;
  /** The result list's accessible name. */
  readonly list: string;
}

const DEFAULT_TEXTS: CommandPaletteTexts = {
  placeholder: 'Search…',
  empty: 'Nothing matches “{query}”.',
  loading: 'Searching…',
  count: '{count} results',
  more: 'Show more results',
  recent: 'Recent',
  keys: '↑ ↓ to move · Enter to open · Esc to close',
  esc: 'Esc',
  label: 'Command palette',
  list: 'Results',
};

const SPOKEN: readonly (keyof CommandPaletteTexts)[] = ['label', 'list'];

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** What the palette reports when an item is picked. */
export interface PalettePick {
  readonly item: PaletteItem;
  /** The item was opened for a new tab (Ctrl/⌘ with Enter, or a modified click on its link); the palette stays open. */
  readonly newTab: boolean;
  /**
   * The click or key press. For an item with an `href`, call `originalEvent.preventDefault()` to
   * go there yourself (a router) instead of letting the link load the page.
   */
  readonly originalEvent: Event;
}

/** The context of `oxCommandPaletteItem`. */
export interface PaletteItemContext {
  readonly $implicit: PaletteItem;
  /** The arrow keys (or the pointer) are on it. */
  readonly active: boolean;
  /** The label cut into pieces, the ones matching the typed text marked. */
  readonly parts: readonly HighlightPart[];
  /** The typed text. */
  readonly query: string;
}
/** The context of `oxCommandPaletteEmpty`. */
export interface PaletteEmptyContext {
  /** The typed text. */
  readonly $implicit: string;
}

/** Draws what is inside one option (icon, label, detail), in place of the default. The option keeps its role, link and click. */
@Directive({ selector: 'ng-template[oxCommandPaletteItem]' })
export class OxCommandPaletteItem {
  readonly template = inject<TemplateRef<PaletteItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommandPaletteItem, context: unknown): context is PaletteItemContext {
    void context;
    return true;
  }
}

/** Draws what shows when nothing matches, in place of the sentence. */
@Directive({ selector: 'ng-template[oxCommandPaletteEmpty]' })
export class OxCommandPaletteEmpty {
  readonly template = inject<TemplateRef<PaletteEmptyContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxCommandPaletteEmpty, context: unknown): context is PaletteEmptyContext {
    void context;
    return true;
  }
}

/** Draws the footer, in place of the hint about the keys. */
@Directive({ selector: 'ng-template[oxCommandPaletteFooter]' })
export class OxCommandPaletteFooter {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

const COMMAND_PALETTE_INSTANCE = new InjectionToken<OxCommandPalette>('COMMAND_PALETTE_INSTANCE');

let nextId = 0;

/**
 * A search over groups of items: type, walk the results with the arrow keys, Enter picks. It knows
 * no apps, router or data: it takes `groups` (and `recent` items for when nothing is typed), filters
 * them itself or, with `filter` off, reports the typed text (`onSearch`) for you to answer with new
 * `groups`, from a server say, with `loading` while it waits. Items with an `href` are real links.
 * Long results come in batches (`batch`). It is a dialog of its own (`[(visible)]`: the backdrop, a
 * trapped focus, Escape to close, focus back where it was) or, with `inline`, just the panel.
 *
 * ```html
 * <ox-command-palette [(visible)]="open" [groups]="groups" (onPick)="run($event.item)" />
 * ```
 */
@Component({
  selector: 'ox-command-palette',
  imports: [Bind, NgTemplateOutlet, A11yModule, ButtonModule, OxKbd, SpinnerIcon],
  template: `
    <!-- The options are clicked with the pointer; the keyboard works from the field (the combobox pattern: arrows and Enter), and the backdrop is only a pointer's way out (Escape closes). -->
    <!-- eslint-disable @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <ng-template #itemDefault let-item let-parts="parts">
      <i [class]="icon(item.icon)" [pBind]="ptm('icon')" aria-hidden="true"></i>
      <span [class]="cx('label')" [pBind]="ptm('label')">
        @for (part of parts; track $index) {@if (part.match) {<mark [class]="cx('match')" [pBind]="ptm('match')">{{ part.text }}</mark>} @else {{{ part.text }}}}
      </span>
      @if (item.detail) {
        <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ item.detail }}</span>
      }
      @if (item.tag) {
        <span [class]="cx('tag')" [pBind]="ptm('tag')">{{ item.tag }}</span>
      }
      @if (item.shortcut?.length) {
        <ox-kbd [class]="cx('shortcut')" [keys]="item.shortcut" />
      }
    </ng-template>

    @if (inline() || visible()) {
      @if (!inline()) {
        <div [class]="cx('mask')" [pBind]="ptm('mask')" aria-hidden="true" (click)="close()"></div>
      }
      <div
        [class]="cx('panel')"
        [pBind]="ptm('panel')"
        [attr.role]="inline() ? null : 'dialog'"
        [attr.aria-modal]="inline() ? null : 'true'"
        [attr.aria-label]="inline() ? null : t().label"
        [cdkTrapFocus]="!inline()"
        [cdkTrapFocusAutoCapture]="!inline()"
        (keydown.escape)="onEscape($event)"
      >
        <div [class]="cx('search')" [pBind]="ptm('search')">
          <i class="pi pi-search" [class]="cx('searchIcon')" [pBind]="ptm('searchIcon')" aria-hidden="true"></i>
          <input
            #field
            cdkFocusInitial
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            autocomplete="off"
            spellcheck="false"
            [class]="cx('input')"
            [pBind]="ptm('input')"
            [attr.aria-controls]="uid + '-list'"
            [attr.aria-activedescendant]="count() > 0 ? optionId(activeIndex()) : null"
            [attr.aria-label]="placeholder() ?? t().label"
            [attr.placeholder]="placeholder() ?? t().placeholder"
            [value]="query()"
            (input)="query.set($any($event.target).value)"
            (keydown)="onKey($event)"
          />
          @if (!inline()) {
            <kbd [class]="cx('esc')" [pBind]="ptm('esc')">{{ t().esc }}</kbd>
          }
        </div>

        @if (showCount() && trimmed() && !loading()) {
          <div [class]="cx('summary')" [pBind]="ptm('summary')" role="status">{{ countText() }}</div>
        }

        <div #list [id]="uid + '-list'" [class]="cx('list')" [pBind]="ptm('list')" role="listbox" [attr.aria-label]="t().list" [attr.aria-busy]="loading()">
          @for (section of sections(); track section.id) {
            <div [class]="cx('group')" [pBind]="ptm('group')" role="group" [attr.aria-labelledby]="uid + '-g-' + section.id">
              @if (section.label) {
                <div [id]="uid + '-g-' + section.id" [class]="cx('heading')" [pBind]="ptm('heading')">{{ section.label }}</div>
              }
              @for (row of section.rows; track row.item.id) {
                @if (row.item.href) {
                  <a
                    role="option"
                    tabindex="-1"
                    [id]="optionId(row.index)"
                    [class]="cx('option', { active: row.index === activeIndex() })"
                    [pBind]="ptm('option')"
                    [attr.href]="row.item.href"
                    [attr.aria-selected]="row.index === activeIndex()"
                    (click)="onLinkClick($event, row.item)"
                    (mousemove)="active.set(row.index)"
                  >
                    <ng-container [ngTemplateOutlet]="ownItem() ?? itemDefault" [ngTemplateOutletContext]="context(row)" />
                  </a>
                } @else {
                  <div
                    role="option"
                    tabindex="-1"
                    [id]="optionId(row.index)"
                    [class]="cx('option', { active: row.index === activeIndex() })"
                    [pBind]="ptm('option')"
                    [attr.aria-selected]="row.index === activeIndex()"
                    (click)="pick(row.item, $event)"
                    (mousemove)="active.set(row.index)"
                  >
                    <ng-container [ngTemplateOutlet]="ownItem() ?? itemDefault" [ngTemplateOutletContext]="context(row)" />
                  </div>
                }
              }
            </div>
          }
          @if (loading()) {
            <p [class]="cx('loading')" [pBind]="ptm('loading')" role="status"><svg data-p-icon="spinner" class="pi-spin" style="width: 1em; height: 1em" aria-hidden="true"></svg> {{ t().loading }}</p>
          } @else if (count() === 0) {
            @if (ownEmpty(); as own) {
              <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: query() }" />
            } @else if (query().trim()) {
              <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ emptyText() }}</p>
            }
          }
        </div>

        @if (hasMore()) {
          <div [class]="cx('more')" [pBind]="ptm('more')">
            <p-button type="button" size="small" severity="secondary" [text]="true" [label]="t().more" (onClick)="showMore()" />
          </div>
        }
        @if (ownFooter(); as own) {
          <div [class]="cx('footer')" [pBind]="ptm('footer')"><ng-container [ngTemplateOutlet]="own" /></div>
        } @else if (t().keys) {
          <div [class]="cx('footer')" [pBind]="ptm('footer')">{{ t().keys }}</div>
        }
      </div>
    }
  `,
  providers: [CommandPaletteStyle, { provide: COMMAND_PALETTE_INSTANCE, useExisting: OxCommandPalette }, { provide: PARENT_INSTANCE, useExisting: OxCommandPalette }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root', { dialog: !inline() && visible() })" },
  hostDirectives: [Bind],
})
export class OxCommandPalette extends BaseComponent<CommandPalettePassThrough> {
  componentName = 'OxCommandPalette';
  $pcOxCommandPalette: OxCommandPalette | undefined = inject(COMMAND_PALETTE_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(CommandPaletteStyle);

  /** The items to search, in groups. With `filter` on they are matched against the typed text; with it off they are shown as given. */
  readonly groups = input<readonly PaletteGroup[]>([]);
  /** Items offered while nothing is typed, under their own heading, before the groups. */
  readonly recent = input<readonly PaletteItem[]>([]);
  /** Whether the palette matches and ranks the items itself; turn it off when you answer `onSearch` with ready results. */
  readonly filter = input(true, { transform: booleanAttribute });
  /** The typed text; two-way, so it can start filled. */
  readonly query = model('');
  /** Shown in the empty field, and as its name; the translation's by default. */
  readonly placeholder = input<string | null>(null);
  /** Words of your own over the translation's. */
  readonly texts = input<Partial<CommandPaletteTexts>>({});
  /** Waiting for results: a line says so, and the list is marked busy. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** How many results there are in all, when more than `groups` holds (a server's count). */
  readonly total = input<number | null>(null);
  /** Shows a line with the number of results above the list once something is typed. */
  readonly showCount = input(false, { transform: booleanAttribute });
  /** How many results show at first and with each press of the button; all of them when `null`. */
  readonly batch = input<number | null, unknown>(null, { transform: (value: unknown) => (value === null || value === undefined || value === '' ? null : numberAttribute(value)) });
  /** The palette is just its panel, in the page, with no backdrop and no trapped focus. */
  readonly inline = input(false, { transform: booleanAttribute });
  /** Whether the dialog is open; two-way. Ignored when `inline`. */
  readonly visible = model(false);
  /** Whether picking an item closes the dialog. */
  readonly closeOnPick = input(true, { transform: booleanAttribute });
  /** Puts the caret in the field when an inline palette is drawn; a dialog always does. */
  readonly autofocus = input(false, { transform: booleanAttribute });
  /** Whether the typed text is marked in the labels. */
  readonly highlight = input(true, { transform: booleanAttribute });
  /** How long to wait after typing before `onSearch`, in milliseconds. */
  readonly debounceMs = input(0, { transform: numberAttribute });
  /** `oxCommandPaletteItem` as an input, for a wrapper that passes its own content on. */
  readonly itemTemplate = input<TemplateRef<PaletteItemContext> | null>(null);
  /** `oxCommandPaletteEmpty` as an input. */
  readonly emptyTemplate = input<TemplateRef<PaletteEmptyContext> | null>(null);
  /** `oxCommandPaletteFooter` as an input. */
  readonly footerTemplate = input<TemplateRef<unknown> | null>(null);
  /** `oxCommandPaletteItem`, as content. */
  readonly itemSlot = contentChild(OxCommandPaletteItem);
  /** `oxCommandPaletteEmpty`, as content. */
  readonly emptySlot = contentChild(OxCommandPaletteEmpty);
  /** `oxCommandPaletteFooter`, as content. */
  readonly footerSlot = contentChild(OxCommandPaletteFooter);

  /** The typed text, trimmed, after `debounceMs`; also once at the start. Answer it with new `groups`. */
  readonly onSearch = output<string>();
  /** An item was picked, by click or Enter. */
  readonly onPick = output<PalettePick>();
  /** The palette asks to close: Escape, a click on the backdrop, or a pick when `closeOnPick`. A dialog has set `visible` to `false` already. */
  readonly onClose = output<void>();
  /** More results were asked for: the number now shown. Load more of them when `groups` holds fewer. */
  readonly onMore = output<number>();

  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly list = viewChild<ElementRef<HTMLElement>>('list');
  protected readonly uid = `ox-command-palette-${++nextId}`;
  protected readonly active = signal(0);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.config.translation)), { initialValue: this.config.translation });

  protected readonly t = computed<CommandPaletteTexts>(() => {
    const top = (this.translated() ?? {}) as unknown as Readonly<Record<string, unknown>>;
    const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
    const own = this.texts();
    const read = (name: keyof CommandPaletteTexts): string => {
      const value = (SPOKEN.includes(name) ? aria : top)[COMMAND_PALETTE_TRANSLATION_KEYS[name]];
      return own[name] ?? (typeof value === 'string' ? value : DEFAULT_TEXTS[name]);
    };
    return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as (keyof CommandPaletteTexts)[]).map((name) => [name, read(name)])) as unknown as CommandPaletteTexts;
  });
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemSlot()?.template ?? null);
  protected readonly ownEmpty = computed(() => this.emptyTemplate() ?? this.emptySlot()?.template ?? null);
  protected readonly ownFooter = computed(() => this.footerTemplate() ?? this.footerSlot()?.template ?? null);
  protected readonly trimmed = computed(() => this.query().trim());

  /** How many results show now: `batch`, grown by each press of the button; a new text starts over. */
  private readonly limit = linkedSignal<number | null>(() => {
    this.query();
    return this.batch();
  });
  /** The groups to show: recent items while nothing is typed, then the groups, matched when `filter` is on. */
  private readonly shown = computed<readonly PaletteGroup[]>(() => {
    const typed = this.trimmed();
    const groups = this.filter() ? filterGroups(this.groups(), typed) : this.groups();
    const recent = this.recent();
    return !typed && recent.length ? [{ id: 'recent', label: this.t().recent, items: recent }, ...groups] : groups;
  });
  protected readonly sections = computed(() => paletteSections(this.shown(), this.limit()));
  protected readonly count = computed(() => this.sections().reduce((sum, section) => sum + section.rows.length, 0));
  /** Every item the groups hold, or the server's `total`. */
  private readonly all = computed(() => Math.max(countItems(this.shown()), this.total() ?? 0));
  protected readonly hasMore = computed(() => this.limit() !== null && this.count() < this.all());
  protected readonly activeIndex = computed(() => Math.min(this.active(), Math.max(0, this.count() - 1)));
  protected readonly countText = computed(() => fill(this.t().count, { count: this.all() }));
  protected readonly emptyText = computed(() => fill(this.t().empty, { query: this.query() }));

  constructor() {
    super();
    // A new text starts at the top.
    effect(() => {
      this.query();
      untracked(() => this.active.set(0));
    });
    // The typed text goes out, once things settle.
    effect((onCleanup) => {
      const text = this.trimmed();
      const wait = this.debounceMs();
      if (wait <= 0) {
        untracked(() => this.onSearch.emit(text));
        return;
      }
      const timer = setTimeout(() => this.onSearch.emit(text), wait);
      onCleanup(() => clearTimeout(timer));
    });
    // An inline palette may take the caret when it is drawn.
    afterNextRender(() => {
      if (this.inline() && this.autofocus()) this.field()?.nativeElement.focus();
    });
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Puts the caret in the field. */
  focus(): void {
    this.field()?.nativeElement.focus();
  }

  /** Closes the dialog and says so. */
  close(): void {
    if (!this.inline()) this.visible.set(false);
    this.onClose.emit();
  }

  protected icon(icon: string | undefined): string {
    return icon ? `${icon.includes(' ') ? icon : `pi ${icon}`} ${this.cx('icon') ?? ''}` : (this.cx('icon') ?? '');
  }

  protected optionId(index: number): string {
    return `${this.uid}-option-${index}`;
  }

  protected context(row: PaletteRow): PaletteItemContext {
    const query = this.query();
    return { $implicit: row.item, active: row.index === this.activeIndex(), parts: highlightParts(row.item.label, this.highlight() ? query.trim() : ''), query };
  }

  protected showMore(): void {
    const batch = this.batch();
    if (batch === null) return;
    const next = (this.limit() ?? this.count()) + batch;
    this.limit.set(next);
    this.onMore.emit(next);
  }

  /** A plain click on a link: the owner decides how to go (and may stop the page load); a modified one is the browser's and leaves the palette open. */
  protected onLinkClick(event: MouseEvent, item: PaletteItem): void {
    const modified = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0;
    this.onPick.emit({ item, newTab: modified, originalEvent: event });
    if (!modified && this.closeOnPick()) this.close();
  }

  /** Picks an item that is no link. */
  protected pick(item: PaletteItem, event: Event): void {
    this.onPick.emit({ item, newTab: false, originalEvent: event });
    if (this.closeOnPick()) this.close();
  }

  protected onEscape(event: Event): void {
    event.stopPropagation();
    if (this.inline() && this.query()) {
      this.query.set('');
      return;
    }
    this.close();
  }

  protected onKey(event: KeyboardEvent): void {
    const target = paletteKeyTarget(this.activeIndex(), this.count(), event.key);
    if (target !== null) {
      event.preventDefault();
      this.active.set(target);
      afterNextRender(() => this.list()?.nativeElement.querySelector(`#${this.optionId(target)}`)?.scrollIntoView?.({ block: 'nearest' }), { injector: this.injector });
      return;
    }
    if (event.key !== 'Enter') return;
    event.preventDefault();
    const row = this.sections().flatMap((section) => section.rows).find((candidate) => candidate.index === this.activeIndex());
    if (!row) return;
    const newTab = event.ctrlKey || event.metaKey;
    if (!row.item.href) {
      this.pick(row.item, event);
    } else if (newTab) {
      this.onPick.emit({ item: row.item, newTab: true, originalEvent: event });
      window.open(row.item.href, '_blank', 'noopener');
    } else {
      // The same path as a click, so the owner handles both the same way.
      this.list()?.nativeElement.querySelector<HTMLElement>(`#${this.optionId(row.index)}`)?.click();
    }
  }
}
