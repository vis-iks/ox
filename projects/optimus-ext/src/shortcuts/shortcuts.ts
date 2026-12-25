import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, ElementRef, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxKbd } from 'optimus-ext/kbd';
import { map } from 'rxjs';
import { type Shortcut, type ShortcutSection, type ShortcutsAction, isLongList, isTypingTarget, shortcutKeyLabel, shortcutSections } from './shortcuts-model';
import { ShortcutsStyle } from './shortcuts-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ShortcutsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  action?: Record<string, unknown>;
  list?: Record<string, unknown>;
  head?: Record<string, unknown>;
  title?: Record<string, unknown>;
  search?: Record<string, unknown>;
  clear?: Record<string, unknown>;
  body?: Record<string, unknown>;
  section?: Record<string, unknown>;
  group?: Record<string, unknown>;
  rows?: Record<string, unknown>;
  keys?: Record<string, unknown>;
  label?: Record<string, unknown>;
  empty?: Record<string, unknown>;
}

/**
 * The texts it shows, keys of Optimus's `translation`: `title`, `hint`, `helpHint`, `search` and
 * `none` at the top level; the two names of the button, `label` and `helpLabel` (spoken), and the
 * search field's `clear`, under `translation.aria`.
 */
export const SHORTCUTS_TRANSLATION_KEYS = {
  title: 'oxShortcutsTitle',
  hint: 'oxShortcutsHint',
  helpHint: 'oxShortcutsHelpHint',
  search: 'oxShortcutsSearch',
  none: 'oxShortcutsNone',
  label: 'oxShortcutsLabel',
  helpLabel: 'oxShortcutsHelpLabel',
  clear: 'oxShortcutsClear',
} as const;

/** The words of `ox-shortcuts` and `ox-shortcuts-list`, all already translated. */
export interface ShortcutsTexts {
  /** The list's heading. */
  readonly title: string;
  /** The tooltip of the button. */
  readonly hint: string;
  /** The tooltip of the button when there are help `actions`. */
  readonly helpHint: string;
  /** The search field's placeholder and name. */
  readonly search: string;
  /** What a search that finds nothing says. */
  readonly none: string;
  /** The button's and the panel's name. */
  readonly label: string;
  /** The button's and the panel's name when there are help `actions`. */
  readonly helpLabel: string;
  /** The search field's clear button. */
  readonly clear: string;
}

const DEFAULT_TEXTS: ShortcutsTexts = {
  title: 'Keyboard shortcuts',
  hint: 'Keyboard shortcuts (?)',
  helpHint: 'Help and keyboard shortcuts (?)',
  search: 'Search shortcuts',
  none: 'No shortcut matches.',
  label: 'Keyboard shortcuts',
  helpLabel: 'Help',
  clear: 'Clear',
};

const SPOKEN: readonly (keyof ShortcutsTexts)[] = ['label', 'helpLabel', 'clear'];

/** Reads the words from Optimus's translation, English where a key is missing, and `own` over both. */
function readTexts(translation: unknown, own: Partial<ShortcutsTexts>): ShortcutsTexts {
  const top = (translation ?? {}) as Readonly<Record<string, unknown>>;
  const aria = (top['aria'] ?? {}) as Readonly<Record<string, unknown>>;
  const read = (name: keyof ShortcutsTexts): string => {
    const value = (SPOKEN.includes(name) ? aria : top)[SHORTCUTS_TRANSLATION_KEYS[name]];
    return own[name] ?? (typeof value === 'string' ? value : DEFAULT_TEXTS[name]);
  };
  return Object.fromEntries((Object.keys(DEFAULT_TEXTS) as (keyof ShortcutsTexts)[]).map((name) => [name, read(name)])) as unknown as ShortcutsTexts;
}

/** What a trigger slot draws its button from. */
export interface ShortcutsTriggerView {
  /** The button's name. */
  readonly label: string;
  /** Its tooltip. */
  readonly hint: string;
  /** Whether the panel is open. */
  readonly open: boolean;
  /** Opens or closes the panel, anchored to the component. Call it from the button's click. */
  readonly toggle: () => void;
}
/** The context of `oxShortcutsTrigger`. */
export interface ShortcutsTriggerContext {
  readonly $implicit: ShortcutsTriggerView;
}
/** The context of `oxShortcutsRow`. */
export interface ShortcutsRowContext {
  readonly $implicit: Shortcut;
}

/** Draws the button that opens the panel, in place of the round question mark. Call `view.toggle()` from its click. */
@Directive({ selector: 'ng-template[oxShortcutsTrigger]' })
export class OxShortcutsTrigger {
  readonly template = inject<TemplateRef<ShortcutsTriggerContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxShortcutsTrigger, context: unknown): context is ShortcutsTriggerContext {
    void context;
    return true;
  }
}

/**
 * Draws one shortcut's row in place of the keys and the label. A row is two grid cells: give it a
 * key cell and a label cell (`<dt>` and `<dd>`, or two `span`s).
 */
@Directive({ selector: 'ng-template[oxShortcutsRow]' })
export class OxShortcutsRow {
  readonly template = inject<TemplateRef<ShortcutsRowContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxShortcutsRow, context: unknown): context is ShortcutsRowContext {
    void context;
    return true;
  }
}

const SHORTCUTS_INSTANCE = new InjectionToken<OxShortcuts>('SHORTCUTS_INSTANCE');
const SHORTCUTS_LIST_INSTANCE = new InjectionToken<OxShortcutsList>('SHORTCUTS_LIST_INSTANCE');

/**
 * The list of keys and what they do, without a button or a popover: put it in a dialog, a side
 * sheet or a page of its own. A long list (more than twelve) gets a search field, by name, group or
 * key, and flows into columns of sections; the body scrolls inside the space it is given.
 *
 * ```html
 * <ox-shortcuts-list [shortcuts]="[{ keys: ['Mod', 'S'], label: 'Save' }]" />
 * ```
 */
@Component({
  selector: 'ox-shortcuts-list',
  imports: [Bind, NgTemplateOutlet, OxKbd, IconField, InputIcon, InputText],
  template: `
    <ng-template #rowDefault let-shortcut>
      <dt [class]="cx('keys')" [pBind]="ptm('keys')">
        @for (key of shortcut.keys; track $index) {
          <ox-kbd [keys]="[show(key)]" />
        }
      </dt>
      <dd [class]="cx('label')" [pBind]="ptm('label')">{{ shortcut.label }}</dd>
    </ng-template>
    <ng-template #sectionTpl let-section>
      <section [class]="cx('section')" [pBind]="ptm('section')">
        @if (section.title) {
          <h3 [class]="cx('group')" [pBind]="ptm('group')">{{ section.title }}</h3>
        }
        <dl [class]="cx('rows')" [pBind]="ptm('rows')">
          @for (shortcut of section.rows; track $index) {
            <ng-container [ngTemplateOutlet]="ownRow() ?? rowDefault" [ngTemplateOutletContext]="{ $implicit: shortcut }" />
          }
        </dl>
      </section>
    </ng-template>

    @if (showTitle() || long()) {
      <div [class]="cx('head')" [pBind]="ptm('head')">
        <strong [class]="cx('title')" [pBind]="ptm('title')">{{ t().title }}</strong>
        @if (long()) {
          <p-iconfield iconPosition="left" [class]="cx('search')" [pBind]="ptm('search')">
            <p-inputicon styleClass="pi pi-search" />
            <input pInputText type="search" autocomplete="off" [attr.placeholder]="t().search" [attr.aria-label]="t().search" [value]="query()" (input)="query.set($any($event.target).value)" (keydown.escape)="clearOnEscape($event)" />
            @if (query()) {
              <button type="button" [class]="cx('clear')" [pBind]="ptm('clear')" [attr.aria-label]="t().clear" (click)="query.set('')"><i class="pi pi-times" aria-hidden="true"></i></button>
            }
          </p-iconfield>
        }
      </div>
    }
    <div [class]="cx('body')" [pBind]="ptm('body')">
      @for (section of sections(); track $index) {
        <ng-container [ngTemplateOutlet]="sectionTpl" [ngTemplateOutletContext]="{ $implicit: section }" />
      } @empty {
        <p [class]="cx('empty')" [pBind]="ptm('empty')">{{ t().none }}</p>
      }
      @if (!query().trim()) {
        @for (section of commonSections(); track $index) {
          <ng-container [ngTemplateOutlet]="sectionTpl" [ngTemplateOutletContext]="{ $implicit: section }" />
        }
      }
    </div>
  `,
  providers: [ShortcutsStyle, { provide: SHORTCUTS_LIST_INSTANCE, useExisting: OxShortcutsList }, { provide: PARENT_INSTANCE, useExisting: OxShortcutsList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('list', { long: long() })" },
  hostDirectives: [Bind],
})
export class OxShortcutsList extends BaseComponent<ShortcutsPassThrough> {
  componentName = 'OxShortcutsList';
  $pcOxShortcutsList: OxShortcutsList | undefined = inject(SHORTCUTS_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ShortcutsStyle);

  /** The page's shortcuts, in order; consecutive ones with the same `group` form a section. */
  readonly shortcuts = input<readonly Shortcut[]>([]);
  /** Shortcuts that hold on every page (`Esc`, `?`): listed after the others in their own sections, and left out while a search is typed. */
  readonly common = input<readonly Shortcut[]>([]);
  /** Words of your own over the translation's. */
  readonly texts = input<Partial<ShortcutsTexts>>({});
  /** Whether the heading shows when the list is short (a long list always has one, beside its search). */
  readonly showTitle = input(true, { transform: booleanAttribute });
  /** What is typed in the search field; two-way, so the owner can clear it when the list closes. */
  readonly query = model('');
  /** `oxShortcutsRow` as an input, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<ShortcutsRowContext> | null>(null);
  /** `oxShortcutsRow`, as content. */
  readonly rowSlot = contentChild(OxShortcutsRow);

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.config.translation)), { initialValue: this.config.translation });
  protected readonly t = computed(() => readTexts(this.translated(), this.texts()));
  protected readonly ownRow = computed(() => this.rowTemplate() ?? this.rowSlot()?.template ?? null);
  protected readonly long = computed(() => isLongList(this.shortcuts()));
  protected readonly sections = computed<readonly ShortcutSection[]>(() => shortcutSections(this.shortcuts(), this.query()));
  protected readonly commonSections = computed<readonly ShortcutSection[]>(() => shortcutSections(this.common()));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'list']));
  }

  protected show(key: string): string {
    return shortcutKeyLabel(key);
  }

  /** Escape empties a typed search first; with nothing typed it goes on to close the panel. */
  protected clearOnEscape(event: Event): void {
    if (!this.query()) return;
    event.stopPropagation();
    this.query.set('');
  }
}

/**
 * A page's keyboard shortcuts behind one small button: a panel of keys and what they do, instead
 * of a line of text on the page. `?` opens it from anywhere (not while typing, not under a dialog,
 * not with a modifier). A long list is grouped into sections, flows into columns, scrolls inside the
 * panel and can be searched by name or key. `actions` adds help entries above the keys (*Take the
 * tour*), so a page has one help button, not one for its keys and another for its walkthrough.
 *
 * ```html
 * <ox-shortcuts [shortcuts]="[{ keys: ['Mod', 'K'], label: 'Search' }]" />
 * ```
 */
@Component({
  selector: 'ox-shortcuts',
  imports: [Bind, NgTemplateOutlet, ButtonModule, OxFocusBack, Popover, Tooltip, OxShortcutsList],
  template: `
    <ng-template #triggerDefault let-view>
      <p-button
        type="button"
        severity="secondary"
        icon="pi pi-question-circle"
        [text]="true"
        [rounded]="true"
        size="small"
        [styleClass]="cx('trigger')"
        [pt]="{ root: triggerAttributes(view.open) }"
        [ariaLabel]="view.label"
        [pTooltip]="view.hint"
        tooltipPosition="top"
        [showDelay]="150"
        (onClick)="view.toggle()"
      />
    </ng-template>
    <ng-container [ngTemplateOutlet]="ownTrigger() ?? triggerDefault" [ngTemplateOutletContext]="{ $implicit: view() }" />
    <p-popover #panel appendTo="body" [ariaLabel]="view().label" (onShow)="shown()" (onHide)="hidden()">
      <div [class]="cx('panel', { long: long(), help: help() })" [pBind]="ptm('panel')" [style.--ox-shortcuts-room]="room()">
        @if (help()) {
          <div [class]="cx('actions')" [pBind]="ptm('actions')">
            @for (action of actions(); track action.id) {
              <p-button type="button" size="small" severity="secondary" [text]="true" [icon]="icon(action)" [label]="action.label" [styleClass]="cx('action')" [pt]="{ root: ptm('action') }" (onClick)="act(action)" />
            }
          </div>
        }
        <ox-shortcuts-list [shortcuts]="shortcuts()" [common]="common()" [texts]="texts()" [query]="query()" (queryChange)="query.set($event)" [rowTemplate]="ownRow()" [pt]="listPt()" />
      </div>
    </p-popover>
  `,
  providers: [ShortcutsStyle, { provide: SHORTCUTS_INSTANCE, useExisting: OxShortcuts }, { provide: PARENT_INSTANCE, useExisting: OxShortcuts }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')", '(document:keydown)': 'onKey($event)' },
  hostDirectives: [Bind],
})
export class OxShortcuts extends BaseComponent<ShortcutsPassThrough> {
  componentName = 'OxShortcuts';
  $pcOxShortcuts: OxShortcuts | undefined = inject(SHORTCUTS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ShortcutsStyle);

  /** The page's shortcuts, in order; consecutive ones with the same `group` form a section. */
  readonly shortcuts = input<readonly Shortcut[]>([]);
  /** Shortcuts that hold on every page, listed last and left out while a search is typed. */
  readonly common = input<readonly Shortcut[]>([]);
  /** Help entries above the keys; the button is then a help button, with the help names and hint. */
  readonly actions = input<readonly ShortcutsAction[]>([]);
  /** Words of your own over the translation's. */
  readonly texts = input<Partial<ShortcutsTexts>>({});
  /** Whether `?` opens the panel; turn it off where another part of the page owns that key. */
  readonly keyboard = input(true, { transform: booleanAttribute });

  /** The panel opened. */
  readonly onShow = output<void>();
  /** The panel closed, whichever way (Escape, a click outside, a pick, `hide()`). */
  readonly onHide = output<void>();
  /** A help entry was picked (its `id`); the panel has closed. */
  readonly onAction = output<string>();
  /** `oxShortcutsTrigger` as an input, for a wrapper that passes its own content on. */
  readonly triggerTemplate = input<TemplateRef<ShortcutsTriggerContext> | null>(null);
  /** `oxShortcutsRow` as an input, for a wrapper that passes its own content on. */
  readonly rowTemplate = input<TemplateRef<ShortcutsRowContext> | null>(null);
  /** `oxShortcutsTrigger`, as content. */
  readonly triggerSlot = contentChild(OxShortcutsTrigger);
  /** `oxShortcutsRow`, as content. */
  readonly rowSlot = contentChild(OxShortcutsRow);

  private readonly popover = viewChild.required<Popover>('panel');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.config.translation)), { initialValue: this.config.translation });
  protected readonly query = signal('');
  protected readonly opened = signal(false);
  /** The height the panel can have beside the button, so it never lies over it. */
  protected readonly room = signal<string | null>(null);
  protected readonly t = computed(() => readTexts(this.translated(), this.texts()));
  /** The parts of `pt` that belong to the list, which finds its own host and root. */
  protected readonly listPt = computed(() => {
    const { host, root, ...rest } = (this.pt() ?? {}) as ShortcutsPassThrough;
    void host;
    void root;
    return rest;
  });
  protected readonly help = computed(() => this.actions().length > 0);
  protected readonly long = computed(() => isLongList(this.shortcuts()));
  protected readonly ownTrigger = computed(() => this.triggerTemplate() ?? this.triggerSlot()?.template ?? null);
  protected readonly ownRow = computed(() => this.rowTemplate() ?? this.rowSlot()?.template ?? null);
  protected readonly view = computed<ShortcutsTriggerView>(() => {
    const t = this.t();
    return { label: this.help() ? t.helpLabel : t.label, hint: this.help() ? t.helpHint : t.hint, open: this.opened(), toggle: () => this.toggle() };
  });

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** Opens the panel (from a Help menu, say), anchored to this component. */
  open(): void {
    if (this.opened()) return;
    this.measureRoom();
    this.popover().show(new MouseEvent('click'), this.host.nativeElement);
  }

  /** Closes the panel. */
  hide(): void {
    this.popover().hide();
  }

  /** Opens or closes the panel, anchored to this component. */
  toggle(event: Event = new MouseEvent('click')): void {
    if (!this.opened()) this.measureRoom();
    this.popover().toggle(event, this.host.nativeElement);
  }

  /** What the default button says about the panel, over what `pt` gives it. */
  protected triggerAttributes(open: boolean): Record<string, unknown> {
    return { ...(this.ptm('trigger') as Record<string, unknown> | undefined), 'aria-haspopup': 'dialog', 'aria-expanded': open };
  }

  /** The popover goes below the button, or above it when it does not fit there: the larger side is the most it can use. */
  private measureRoom(): void {
    const { top, bottom } = this.host.nativeElement.getBoundingClientRect();
    this.room.set(`${Math.round(Math.max(top, window.innerHeight - bottom))}px`);
  }

  protected icon(action: ShortcutsAction): string | undefined {
    return action.icon && (action.icon.includes(' ') ? action.icon : `pi ${action.icon}`);
  }

  protected act(action: ShortcutsAction): void {
    this.hide();
    this.onAction.emit(action.id);
  }

  protected shown(): void {
    this.opened.set(true);
    this.onShow.emit();
  }

  protected hidden(): void {
    this.opened.set(false);
    this.query.set('');
    this.onHide.emit();
  }

  /** `?`, unless typing, under a modifier, already handled, or a dialog (not this panel) is open. */
  protected onKey(event: KeyboardEvent): void {
    if (!this.keyboard() || event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
    if (isTypingTarget(event.target)) return;
    if (document.querySelector('.p-dialog-mask, dialog[open], [role="dialog"][aria-modal="true"]:not(.p-popover)')) return;
    event.preventDefault();
    this.toggle(event);
  }
}
