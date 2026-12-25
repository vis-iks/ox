import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, Directive, InjectionToken, TemplateRef, ViewEncapsulation, booleanAttribute, computed, contentChild, inject, input, model, output, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { Button } from '@openng/optimus-ui/button';
import { Listbox } from '@openng/optimus-ui/listbox';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { map } from 'rxjs';
import { type PickerItem, canCreateItem, idsOf } from './item-picker-model';
import { ItemPickerStyle } from './item-picker-style';

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface ItemPickerPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  item?: Record<string, unknown>;
  dot?: Record<string, unknown>;
  text?: Record<string, unknown>;
  detail?: Record<string, unknown>;
  footer?: Record<string, unknown>;
}

/** Its texts, as keys of Optimus's `translation`: `search`, `none` and `create` (`{name}`). */
export const ITEM_PICKER_TRANSLATION_KEYS = { search: 'oxItemPickerSearch', none: 'oxItemPickerNone', create: 'oxItemPickerCreate' } as const;

type Texts = Readonly<Record<keyof typeof ITEM_PICKER_TRANSLATION_KEYS, string>>;
const DEFAULT_TEXTS: Texts = { search: 'Search', none: 'Nothing found', create: 'Create "{name}"' };

function readTexts(translation: unknown): Texts {
  const own = (translation ?? {}) as Readonly<Record<string, string | undefined>>;
  const read = (key: keyof Texts): string => own[ITEM_PICKER_TRANSLATION_KEYS[key]] ?? DEFAULT_TEXTS[key];
  return { search: read('search'), none: read('none'), create: read('create') };
}

/** What a template that draws an option gets. */
export interface PickerItemContext {
  readonly $implicit: PickerItem;
}

/** Draws an option, in place of its dot or icon, label and detail: an avatar with a name. */
@Directive({ selector: 'ng-template[oxPickerItem]' })
export class OxPickerItem {
  readonly template = inject<TemplateRef<PickerItemContext>>(TemplateRef);
  static ngTemplateContextGuard(_directive: OxPickerItem, context: unknown): context is PickerItemContext {
    void context;
    return true;
  }
}

/** Draws what is in the button, in place of the icon and label: the value itself, for a status or a face in a row that is also the way to change it. */
@Directive({ selector: 'ng-template[oxPickerButton]' })
export class OxPickerButton {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

const ITEM_PICKER_INSTANCE = new InjectionToken<OxItemPicker>('ITEM_PICKER_INSTANCE');

/**
 * A button that opens a list to search and tick: the labels, assignees or status of an issue, beside
 * the place where the picked ones are shown. A `p-multiselect` is a field that shows its own value;
 * this one leaves that to the page. The change is there with every tick, so there is nothing to save.
 *
 * ```html
 * <ox-item-picker label="Labels" multiple [items]="labels" [(selected)]="picked" creatable (onCreate)="add($event)" />
 * ```
 */
@Component({
  selector: 'ox-item-picker',
  imports: [Bind, Button, FormsModule, Listbox, NgTemplateOutlet, OxFocusBack, Popover],
  template: `
    @let t = texts();
    <p-button
      type="button"
      size="small"
      severity="secondary"
      [text]="iconOnly() || !!ownButton()"
      [rounded]="iconOnly()"
      [outlined]="!iconOnly() && !ownButton()"
      [icon]="ownButton() ? undefined : (icon() ?? undefined)"
      [label]="iconOnly() || ownButton() ? undefined : label()"
      [styleClass]="ownButton() ? cx('value') : undefined"
      [ariaLabel]="label()"
      [disabled]="disabled()"
      [pt]="buttonPt"
      (onClick)="panel.toggle($event)"
    >
      @if (ownButton(); as own) {
        <ng-container [ngTemplateOutlet]="own" />
      }
    </p-button>
    <p-popover #panel [ariaLabel]="label()" [styleClass]="cx('panel')" (onShow)="opened()" (onHide)="query.set('')">
      <p-listbox
        optionLabel="label"
        optionValue="id"
        filterBy="label,detail"
        scrollHeight="16rem"
        [options]="list()"
        [multiple]="multiple()"
        [checkbox]="multiple()"
        [checkmark]="!multiple()"
        [showToggleAll]="false"
        [filter]="searchable()"
        [filterPlaceHolder]="t.search"
        [ariaFilterLabel]="t.search"
        [emptyFilterMessage]="t.none"
        [ariaLabel]="label()"
        [ngModel]="value()"
        [ngModelOptions]="{ standalone: true }"
        (ngModelChange)="pick($event)"
        (onFilter)="query.set($event.filter ?? '')"
      >
        <ng-template #item let-item>
          @if (ownItem(); as own) {
            <ng-container [ngTemplateOutlet]="own" [ngTemplateOutletContext]="{ $implicit: item }" />
          } @else {
            <span [class]="cx('item')" [pBind]="ptm('item')">
              @if (item.color) {
                <span [class]="cx('dot')" [pBind]="ptm('dot')" [style.background]="item.color"></span>
              } @else if (item.icon) {
                <i [class]="item.icon" aria-hidden="true"></i>
              }
              <span [class]="cx('text')" [pBind]="ptm('text')">
                <span>{{ item.label }}</span>
                @if (item.detail) {
                  <span [class]="cx('detail')" [pBind]="ptm('detail')">{{ item.detail }}</span>
                }
              </span>
            </span>
          }
        </ng-template>
      </p-listbox>
      @if (creatable() && canCreate()) {
        <div [class]="cx('footer')" [pBind]="ptm('footer')">
          <p-button type="button" size="small" severity="secondary" icon="pi pi-plus" [text]="true" [label]="t.create.replace('{name}', query().trim())" (onClick)="create()" />
        </div>
      }
    </p-popover>
  `,
  providers: [ItemPickerStyle, { provide: ITEM_PICKER_INSTANCE, useExisting: OxItemPicker }, { provide: PARENT_INSTANCE, useExisting: OxItemPicker }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxItemPicker extends BaseComponent<ItemPickerPassThrough> {
  componentName = 'OxItemPicker';
  $pcOxItemPicker: OxItemPicker | undefined = inject(ITEM_PICKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(ItemPickerStyle);

  /** What is picked here ("Labels"): on the button, and the name of the list. */
  readonly label = input.required<string>();
  /** The button's icon; `null` for none. */
  readonly icon = input<string | null>('pi pi-cog');
  /** Shows the icon alone, for a button beside a heading that says the same. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** What there is to pick. */
  readonly items = input<readonly PickerItem[]>([]);
  /** The ids of what is picked. */
  readonly selected = model<readonly string[]>([]);
  /** More than one can be picked; without it a pick replaces the last one and closes the list. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Shows the search field. */
  readonly searchable = input(true, { transform: booleanAttribute });
  /** Offers to make what was typed when nothing has that name. */
  readonly creatable = input(false, { transform: booleanAttribute });
  /** Turns the button off. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Draws an option, for a wrapper that cannot project `oxPickerItem`. */
  readonly itemTemplate = input<TemplateRef<PickerItemContext> | null>(null);
  /** Draws what is in the button, for a wrapper that cannot project `oxPickerButton`. */
  readonly buttonTemplate = input<TemplateRef<unknown> | null>(null);
  /** The viewer wants an item with this name; add it to `items`, and to `selected`. */
  readonly onCreate = output<string>();

  protected readonly query = signal('');
  protected readonly list = computed(() => [...this.items()]);
  protected readonly value = computed(() => (this.multiple() ? [...this.selected()] : (this.selected()[0] ?? null)));
  protected readonly canCreate = computed(() => canCreateItem(this.items(), this.query()));
  protected readonly buttonPt = { root: { 'aria-haspopup': 'dialog' } };
  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => readTexts(this.config.translation))), { initialValue: readTexts(this.config.translation) });

  private readonly panel = viewChild.required(Popover);
  private readonly listbox = viewChild(Listbox);
  private readonly itemSlot = contentChild(OxPickerItem);
  private readonly buttonSlot = contentChild(OxPickerButton);
  protected readonly ownButton = computed(() => this.buttonTemplate() ?? this.buttonSlot()?.template ?? null);
  protected readonly ownItem = computed(() => this.itemTemplate() ?? this.itemSlot()?.template ?? null);

  protected pick(value: string | readonly string[] | null): void {
    this.selected.set(idsOf(value));
    if (!this.multiple()) this.panel().hide();
  }

  protected create(): void {
    this.onCreate.emit(this.query().trim());
    this.panel().hide();
  }

  /** The field to type in, or the list itself, gets the focus. */
  protected opened(): void {
    const list = this.listbox()?.el.nativeElement as HTMLElement | undefined;
    (list?.querySelector<HTMLElement>('input[role=searchbox]') ?? list?.querySelector<HTMLElement>('[role=listbox]'))?.focus();
  }

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }
}
