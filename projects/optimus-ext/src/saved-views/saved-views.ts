import { ChangeDetectionStrategy, Component, ElementRef, InjectionToken, ViewEncapsulation, afterNextRender, booleanAttribute, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Badge } from '@openng/optimus-ui/badge';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { ChevronDownIcon } from '@openng/optimus-ui/icons/chevrondown';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { map } from 'rxjs';
import { SavedViewsStyle } from './saved-views-style';

/** A named view of a list: its filters, columns, sort: whatever `state` the page keeps. */
export interface SavedView<S> {
  readonly id: string;
  readonly name: string;
  readonly state: S;
  /** Shipped with the page: cannot be renamed or deleted. */
  readonly builtIn?: boolean;
}

export interface SavedViewRename {
  readonly id: string;
  readonly name: string;
}

/** Attributes for each element, through `pt` (`{ pick: { 'data-x': 1 } }`), as every Optimus component takes them. */
export interface SavedViewsPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  trigger?: Record<string, unknown>;
  current?: Record<string, unknown>;
  panel?: Record<string, unknown>;
  list?: Record<string, unknown>;
  item?: Record<string, unknown>;
  pick?: Record<string, unknown>;
  name?: Record<string, unknown>;
  builtIn?: Record<string, unknown>;
  actions?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  input?: Record<string, unknown>;
  save?: Record<string, unknown>;
  hint?: Record<string, unknown>;
  restore?: Record<string, unknown>;
}

/**
 * The texts it shows, as keys of Optimus's `translation`. Spoken ones are under `translation.aria`
 * (`picker` with `{name}`, `rename` and `delete` with `{name}`, `newName`); the visible ones are
 * top-level (`title`, `none`, `modified`, `builtIn`, `empty`, `saveAs`, `namePlaceholder`,
 * `duplicate`, `save`, `restoreDefault`).
 */
export const SAVED_VIEWS_TRANSLATION_KEYS = {
  picker: 'oxSavedViewsPicker',
  rename: 'oxSavedViewsRename',
  delete: 'oxSavedViewsDelete',
  newName: 'oxSavedViewsNewName',
  title: 'oxSavedViewsTitle',
  none: 'oxSavedViewsNone',
  modified: 'oxSavedViewsModified',
  builtIn: 'oxSavedViewsBuiltIn',
  empty: 'oxSavedViewsEmpty',
  saveAs: 'oxSavedViewsSaveAs',
  namePlaceholder: 'oxSavedViewsNamePlaceholder',
  duplicate: 'oxSavedViewsDuplicate',
  save: 'oxSavedViewsSave',
  restoreDefault: 'oxSavedViewsRestoreDefault',
} as const;

const DEFAULT_ARIA = {
  oxSavedViewsPicker: 'Saved views, current: {name}',
  oxSavedViewsRename: 'Rename {name}',
  oxSavedViewsDelete: 'Delete {name}',
  oxSavedViewsNewName: 'New name',
};
const DEFAULT_TEXTS = {
  oxSavedViewsTitle: 'Saved views',
  oxSavedViewsNone: 'Unsaved view',
  oxSavedViewsModified: 'modified',
  oxSavedViewsBuiltIn: 'default',
  oxSavedViewsEmpty: 'No saved views yet.',
  oxSavedViewsSaveAs: 'Save current view as',
  oxSavedViewsNamePlaceholder: 'View name',
  oxSavedViewsDuplicate: 'A view with this name exists.',
  oxSavedViewsSave: 'Save',
  oxSavedViewsRestoreDefault: 'Restore default view',
};

const SAVED_VIEWS_INSTANCE = new InjectionToken<OxSavedViews<unknown>>('SAVED_VIEWS_INSTANCE');
let nextId = 0;

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/**
 * The saved views picker: a button naming the current view (*modified* when the page's state has
 * moved away from it) that opens the list. Pick one, rename or delete your own, *Save current
 * view as* a new name, *Restore default view*. The page owns the views and where they are kept
 * (`localStorage`, a server): this only asks, through its outputs. `state` is whatever the page
 * keeps and is never read here.
 *
 * ```html
 * <ox-saved-views [views]="views()" [activeId]="activeId()" [modified]="dirty()"
 *   (onSelect)="apply($event)" (onSave)="store.add($event)" (onRename)="store.rename($event)"
 *   (onDelete)="store.remove($event)" (onRestore)="reset()" />
 * ```
 */
@Component({
  selector: 'ox-saved-views',
  imports: [Badge, Bind, ButtonModule, ChevronDownIcon, InputText, OxFocusBack, Popover],
  template: `
    <p-button type="button" severity="secondary" [outlined]="true" [size]="size()" [ariaLabel]="pickerLabel()" [styleClass]="cx('trigger')" [pt]="triggerPt()" (onClick)="popover.toggle($event)">
      <i class="pi pi-bookmark" aria-hidden="true"></i>
      <span [class]="cx('current')" [pBind]="ptm('current')">{{ active()?.name ?? texts().oxSavedViewsNone }}</span>
      @if (modified()) {
        <p-badge severity="secondary" size="small" [value]="texts().oxSavedViewsModified" />
      }
      <svg data-p-icon="chevron-down" aria-hidden="true"></svg>
    </p-button>
    <p-popover #popover appendTo="body" [ariaLabel]="texts().oxSavedViewsTitle" (onShow)="opened.set(true)" (onHide)="closed()">
      <div [class]="cx('panel')" [pBind]="ptm('panel')">
        <ul [class]="cx('list')" [pBind]="ptm('list')" [attr.aria-label]="texts().oxSavedViewsTitle">
          @for (view of views(); track view.id) {
            <li [class]="cx('item', { active: view.id === activeId(), renaming: renaming() === view.id })" [pBind]="ptm('item')">
              @if (renaming() === view.id) {
                <input
                  #renameField
                  pInputText
                  [class]="cx('input')"
                  [attr.aria-label]="aria().oxSavedViewsNewName"
                  [value]="view.name"
                  (keydown.enter)="finishRename(view, $any($event.target).value)"
                  (keydown.escape)="$event.stopPropagation(); renaming.set(null)"
                  (blur)="finishRename(view, $any($event.target).value)"
                />
              } @else {
                <button type="button" [class]="cx('pick')" [pBind]="ptm('pick')" [attr.aria-current]="view.id === activeId() ? true : null" (click)="pick(view)">
                  <span [class]="cx('name')" [pBind]="ptm('name')">{{ view.name }}</span>
                  @if (view.builtIn) {
                    <span [class]="cx('builtIn')" [pBind]="ptm('builtIn')">{{ texts().oxSavedViewsBuiltIn }}</span>
                  }
                </button>
                @if (!view.builtIn) {
                  <span [class]="cx('actions')" [pBind]="ptm('actions')">
                    <p-button type="button" icon="pi pi-pencil" size="small" severity="secondary" [text]="true" [rounded]="true" [ariaLabel]="named('oxSavedViewsRename', view.name)" (onClick)="startRename(view.id)" />
                    <p-button type="button" icon="pi pi-trash" size="small" severity="secondary" [text]="true" [rounded]="true" [ariaLabel]="named('oxSavedViewsDelete', view.name)" (onClick)="onDelete.emit(view.id)" />
                  </span>
                }
              }
            </li>
          } @empty {
            <li [class]="cx('empty')" [pBind]="ptm('empty')">{{ texts().oxSavedViewsEmpty }}</li>
          }
        </ul>
        <form [class]="cx('save')" [pBind]="ptm('save')" (submit)="$event.preventDefault(); save()">
          <label [class]="cx('label')" [for]="uid">{{ texts().oxSavedViewsSaveAs }}</label>
          <div [class]="cx('saveRow')">
            <input
              pInputText
              [class]="cx('input')"
              [pBind]="ptm('input')"
              [id]="uid"
              [value]="draftName()"
              [attr.placeholder]="texts().oxSavedViewsNamePlaceholder"
              (input)="draftName.set($any($event.target).value)"
            />
            <p-button type="submit" [label]="texts().oxSavedViewsSave" [disabled]="!canSave()" />
          </div>
          @if (duplicate()) {
            <span [class]="cx('hint')" [pBind]="ptm('hint')" role="status">{{ texts().oxSavedViewsDuplicate }}</span>
          }
        </form>
        @if (canRestore()) {
          <button type="button" [class]="cx('restore')" [pBind]="ptm('restore')" (click)="restore()"><i class="pi pi-replay" aria-hidden="true"></i>{{ texts().oxSavedViewsRestoreDefault }}</button>
        }
      </div>
    </p-popover>
  `,
  providers: [SavedViewsStyle, { provide: SAVED_VIEWS_INSTANCE, useExisting: OxSavedViews }, { provide: PARENT_INSTANCE, useExisting: OxSavedViews }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxSavedViews<S> extends BaseComponent<SavedViewsPassThrough> {
  componentName = 'OxSavedViews';
  $pcOxSavedViews: OxSavedViews<unknown> | undefined = inject(SAVED_VIEWS_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(SavedViewsStyle);

  /** The views, built-in ones first. */
  readonly views = input<readonly SavedView<S>[]>([]);
  /** The `id` of the view the page is showing; it gets the check mark and the name on the button. `null` for none. */
  readonly activeId = input<string | null>(null);
  /** The page's state no longer equals the active view's. */
  readonly modified = input(false, { transform: booleanAttribute });
  /** The size of the button, for a toolbar with small buttons. */
  readonly size = input<'small' | undefined>(undefined);

  /** A view was picked. */
  readonly onSelect = output<SavedView<S>>();
  /** *Save current view as*: the page stores its current state under this name. */
  readonly onSave = output<string>();
  /** A custom view was renamed to a new, non-empty name; the page stores it. Built-in views cannot be renamed. */
  readonly onRename = output<SavedViewRename>();
  /** The id of the view to delete. */
  readonly onDelete = output<string>();
  /** *Restore default view*; offered while another view is active or the page is `modified`. */
  readonly onRestore = output<void>();

  private readonly popover = viewChild.required(Popover);
  private readonly renameField = viewChild<ElementRef<HTMLInputElement>>('renameField');
  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });

  protected readonly uid = `ox-saved-views-${nextId++}`;
  protected readonly opened = signal(false);
  protected readonly renaming = signal<string | null>(null);
  protected readonly draftName = signal('');
  protected readonly texts = computed(() => this.translated().texts);
  protected readonly aria = computed(() => this.translated().aria);

  protected readonly active = computed(() => this.views().find((view) => view.id === this.activeId()) ?? null);
  protected readonly pickerLabel = computed(() => fill(this.aria().oxSavedViewsPicker, { name: this.active()?.name ?? this.texts().oxSavedViewsNone }));
  protected readonly duplicate = computed(() => {
    const name = this.draftName().trim().toLocaleLowerCase();
    return name !== '' && this.views().some((view) => view.name.toLocaleLowerCase() === name);
  });
  /** There is something to go back from: another view, or a default view the page has moved away from. */
  protected readonly canRestore = computed(() => this.modified() || !this.active()?.builtIn);
  protected readonly canSave = computed(() => this.draftName().trim() !== '' && !this.duplicate());

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  /** The button says that it opens a panel, and whether it is open. */
  protected triggerPt(): Record<string, unknown> {
    return { root: { ...(this.ptm('trigger') as Record<string, unknown> | undefined), 'aria-haspopup': 'dialog', 'aria-expanded': this.opened() } };
  }

  protected closed(): void {
    this.opened.set(false);
    this.renaming.set(null);
  }

  protected named(key: 'oxSavedViewsRename' | 'oxSavedViewsDelete', name: string): string {
    return fill(this.aria()[key], { name });
  }

  protected pick(view: SavedView<S>): void {
    this.onSelect.emit(view);
    this.popover().hide();
  }

  protected startRename(id: string): void {
    this.renaming.set(id);
    afterNextRender(
      () => {
        const field = this.renameField()?.nativeElement;
        field?.focus();
        field?.select();
      },
      { injector: this.injector },
    );
  }

  protected finishRename(view: SavedView<S>, name: string): void {
    if (this.renaming() !== view.id) return;
    this.renaming.set(null);
    const trimmed = name.trim();
    if (trimmed && trimmed !== view.name) this.onRename.emit({ id: view.id, name: trimmed });
  }

  protected save(): void {
    if (!this.canSave()) return;
    this.onSave.emit(this.draftName().trim());
    this.draftName.set('');
  }

  protected restore(): void {
    this.onRestore.emit();
    this.popover().hide();
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): { texts: typeof DEFAULT_TEXTS; aria: typeof DEFAULT_ARIA } {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, unknown>>;
    const pick = <T extends Record<string, string>>(defaults: T, from: Readonly<Record<string, unknown>>): T => {
      const out: Record<string, string> = {};
      for (const [key, fallback] of Object.entries(defaults)) out[key] = typeof from[key] === 'string' ? (from[key] as string) : fallback;
      return out as T;
    };
    return { texts: pick(DEFAULT_TEXTS, translation), aria: pick(DEFAULT_ARIA, aria) };
  }
}

/** For a component that may not import Optimus itself. */
export const OX_SAVED_VIEWS_IMPORTS = [OxSavedViews] as const;
