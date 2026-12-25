import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  InjectionToken,
  TemplateRef,
  ViewEncapsulation,
  computed,
  contentChildren,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind } from '@openng/optimus-ui/bind';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tag } from '@openng/optimus-ui/tag';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { map } from 'rxjs';
import { PropertyListStyle } from './property-list-style';

export type PropertyValue = string | number | boolean | null | undefined;

/** One chip of a multi-value property; `label` is in the reader's language. */
export interface PropertyChip {
  readonly label: string;
  readonly severity?: 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';
}

export interface PropertyItem {
  /** Names the row, so a page can put its own control in it (`oxPropertyValue`, `valueTemplates`). */
  readonly id?: string;
  readonly label: string;
  /** Icon classes shown before the label (`pi pi-envelope`). */
  readonly icon?: string;
  /** Shown as chips instead of `value`: the first `maxChips` and a *+N* chip. */
  readonly chips?: readonly PropertyChip[];
  /** Hidden until *Show all values* is pressed; the toggle appears when any row has this. */
  readonly more?: boolean;
  readonly value?: PropertyValue;
  /** `mono` for ids, hashes and addresses; `link` is implied by `href`. */
  readonly kind?: 'text' | 'mono';
  /** A link address. `http(s)://` ones open in a new tab; the rest raise `onLinkClick`. */
  readonly href?: string;
  /** Offer *Copy*; default true for `mono`. */
  readonly copyable?: boolean;
  /** Muted text after the value (a unit, a relative time). */
  readonly note?: string;
}

export interface PropertySection {
  /** Omitted for an untitled first block. */
  readonly heading?: string;
  readonly items: readonly PropertyItem[];
}

/** A copy: the row's label, the text and whether the browser allowed it. */
export interface PropertyCopyEvent {
  readonly label: string;
  readonly text: string;
  readonly ok: boolean;
}

/** A click on a row's link that the page may handle itself (a router); call `originalEvent.preventDefault()` to do so. */
export interface PropertyLinkEvent {
  readonly originalEvent: MouseEvent;
  readonly item: PropertyItem;
}

/** Attributes for each element, through `pt`, as every Optimus component takes them. */
export interface PropertyListPassThrough {
  host?: Record<string, unknown>;
  root?: Record<string, unknown>;
  heading?: Record<string, unknown>;
  list?: Record<string, unknown>;
  row?: Record<string, unknown>;
  label?: Record<string, unknown>;
  labelText?: Record<string, unknown>;
  value?: Record<string, unknown>;
  text?: Record<string, unknown>;
  chip?: Record<string, unknown>;
  empty?: Record<string, unknown>;
  note?: Record<string, unknown>;
  copy?: Record<string, unknown>;
  copied?: Record<string, unknown>;
  more?: Record<string, unknown>;
}

/**
 * The texts it speaks or shows, as keys of Optimus's translation: `noValue` and `copy` under
 * `translation.aria` (`{label}` is filled in), `copied`, `showAll` and `showFewer` at the top level.
 */
export const PROPERTY_LIST_TRANSLATION_KEYS = {
  noValue: 'oxPropertyListNoValue',
  copy: 'oxPropertyListCopy',
  copied: 'oxPropertyListCopied',
  showAll: 'oxPropertyListShowAll',
  showFewer: 'oxPropertyListShowFewer',
} as const;

const DEFAULT_TEXTS = {
  noValue: 'No value',
  copy: 'Copy {label}',
  copied: 'Copied',
  showAll: 'Show all values',
  showFewer: 'Show fewer',
};

const PROPERTY_LIST_INSTANCE = new InjectionToken<OxPropertyList>('PROPERTY_LIST_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** Marks the template that replaces a row's value, by the row's `id`: a select for a property that is edited in place. */
@Directive({ selector: 'ng-template[oxPropertyValue]' })
export class OxPropertyValue {
  /** The `id` of the row whose value this template replaces. */
  readonly id = input.required<string>({ alias: 'oxPropertyValue' });
  readonly template = inject(TemplateRef);
}

/**
 * A description list for a record: label and value rows under optional headings. A value is text,
 * monospace (ids, addresses), a link, chips, or your own template; a long one is cut to a line with
 * the whole value in a tooltip, an empty one shows a dash, and a row can offer *Copy*. Rows marked
 * `more` fold away behind *Show all values*.
 *
 * ```html
 * <ox-property-list [sections]="[{ items: [{ label: 'Email', value: 'a@b.c', copyable: true }] }]" />
 * ```
 */
@Component({
  selector: 'ox-property-list',
  imports: [Bind, NgTemplateOutlet, ButtonModule, Tag, Tooltip],
  template: `
    @for (section of sections(); track $index; let s = $index) {
      @if (section.heading) {
        <div role="heading" [attr.aria-level]="headingLevel()" [class]="cx('heading')" [pBind]="ptm('heading')">{{ section.heading }}</div>
      }
      <dl [class]="cx('list')" [pBind]="ptm('list')" [style.--ox-property-list-label]="labelWidth()">
        @for (item of section.items; track $index; let i = $index) {
          @if (!item.more || expanded()) {
            @let text = textOf(item.value);
            @let custom = customOf(item.id);
            @let key = s + '-' + i;
            <div [class]="cx('row')" [pBind]="ptm('row')">
              <dt [class]="cx('label')" [pBind]="ptm('label')">
                @if (item.icon) {
                  <i [class]="item.icon" aria-hidden="true"></i>
                }
                <span [class]="cx('labelText')" [pBind]="ptm('labelText')">{{ item.label }}</span>
              </dt>
              <dd [class]="cx('value', { chips: !!item.chips && !custom, mono: item.kind === 'mono' })" [pBind]="ptm('value')">
                @if (custom) {
                  <ng-container *ngTemplateOutlet="custom" />
                } @else if (item.chips) {
                  @for (chip of item.chips.slice(0, maxChips()); track $index) {
                    <p-tag [class]="cx('chip')" [pBind]="ptm('chip')" [severity]="chip.severity ?? 'secondary'" [value]="chip.label" />
                  }
                  @if (item.chips.length > maxChips()) {
                    <p-tag [class]="cx('chip')" [pBind]="ptm('chip')" severity="secondary" [value]="'+' + (item.chips.length - maxChips())" />
                  } @else if (!item.chips.length) {
                    <span [class]="cx('empty')" [pBind]="ptm('empty')" [attr.aria-label]="texts().noValue">—</span>
                  }
                } @else if (text === null) {
                  <span [class]="cx('empty')" [pBind]="ptm('empty')" [attr.aria-label]="texts().noValue">—</span>
                } @else if (item.href && isExternal(item.href)) {
                  <a [class]="cx('text')" [pBind]="ptm('text')" [href]="item.href" target="_blank" rel="noopener noreferrer" [pTooltip]="text">
                    {{ text }} <i [class]="cx('external') + ' pi pi-external-link'" aria-hidden="true"></i>
                  </a>
                } @else if (item.href) {
                  <a [class]="cx('text')" [pBind]="ptm('text')" [href]="item.href" [pTooltip]="text" (click)="onLinkClick.emit({ originalEvent: $event, item })">{{ text }}</a>
                } @else {
                  <span [class]="cx('text')" [pBind]="ptm('text')" [pTooltip]="text.length > 28 ? text : undefined">{{ text }}</span>
                }
                @if (item.note) {
                  <span [class]="cx('note')" [pBind]="ptm('note')">{{ item.note }}</span>
                }
                @if (text !== null && (item.copyable ?? item.kind === 'mono')) {
                  <p-button
                    type="button"
                    [class]="cx('copy')"
                    [pt]="copyPt()"
                    [text]="true"
                    severity="secondary"
                    [icon]="copiedKey() === key ? 'pi pi-check' : 'pi pi-copy'"
                    [ariaLabel]="fillCopy(item.label)"
                    (onClick)="copy(key, item.label, text)"
                  />
                  @if (copiedKey() === key) {
                    <span [class]="cx('copied')" [pBind]="ptm('copied')" role="status">{{ texts().copied }}</span>
                  }
                }
              </dd>
            </div>
          }
        }
      </dl>
    }
    @if (hasMore()) {
      <button type="button" [class]="cx('more')" [pBind]="ptm('more')" [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
        <i [class]="expanded() ? 'pi pi-chevron-up' : 'pi pi-chevron-right'" aria-hidden="true"></i>
        {{ expanded() ? texts().showFewer : texts().showAll }}
      </button>
    }
  `,
  providers: [PropertyListStyle, { provide: PROPERTY_LIST_INSTANCE, useExisting: OxPropertyList }, { provide: PARENT_INSTANCE, useExisting: OxPropertyList }],
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  host: { '[class]': "cx('root')" },
  hostDirectives: [Bind],
})
export class OxPropertyList extends BaseComponent<PropertyListPassThrough> {
  componentName = 'OxPropertyList';
  $pcOxPropertyList: OxPropertyList | undefined = inject(PROPERTY_LIST_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;
  bindDirectiveInstance = inject(Bind, { self: true });
  _componentStyle = inject(PropertyListStyle);

  /** The rows, in blocks with an optional heading each; a single untitled section is a plain list. */
  readonly sections = input<readonly PropertySection[]>([]);
  /** The label column's width (CSS length). */
  readonly labelWidth = input('8rem');
  /** How many chips a chip row shows before its *+N*. */
  readonly maxChips = input(3);
  /** `aria-level` of a section heading. */
  readonly headingLevel = input(3);
  /** Templates that replace a row's value, by the row's `id`; for a page that cannot project `oxPropertyValue` itself. */
  readonly valueTemplates = input<Readonly<Record<string, TemplateRef<unknown>>>>({});
  /** A *Copy* button was pressed. */
  readonly onCopy = output<PropertyCopyEvent>();
  /** A link of an in-app address was clicked; `preventDefault()` it to navigate yourself. */
  readonly onLinkClick = output<PropertyLinkEvent>();

  private readonly projected = contentChildren(OxPropertyValue);
  protected readonly expanded = signal(false);
  protected readonly copiedKey = signal<string | null>(null);
  protected readonly hasMore = computed(() => this.sections().some((section) => section.items.some((item) => item.more)));
  private readonly timer = signal<ReturnType<typeof setTimeout> | undefined>(undefined);

  protected readonly texts = toSignal(this.config.translationObserver.pipe(map(() => this.readTexts())), { initialValue: this.readTexts() });
  protected readonly copyPt = computed(() => ({ root: { ...this.ptm('copy') } }));

  override onAfterViewChecked(): void {
    this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
  }

  protected customOf(id: string | undefined): TemplateRef<unknown> | null {
    if (!id) return null;
    return this.projected().find((value) => value.id() === id)?.template ?? this.valueTemplates()[id] ?? null;
  }

  protected textOf(value: PropertyValue): string | null {
    if (value === null || value === undefined || value === '') return null;
    return String(value);
  }

  protected isExternal(href: string): boolean {
    return /^https?:\/\//.test(href);
  }

  protected fillCopy(label: string): string {
    return fill(this.texts().copy, { label });
  }

  protected async copy(key: string, label: string, text: string): Promise<void> {
    let ok: boolean;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
    this.onCopy.emit({ label, text, ok });
    if (!ok) return;
    this.copiedKey.set(key);
    clearTimeout(this.timer());
    this.timer.set(setTimeout(() => this.copiedKey.set(null), 1500));
  }

  /** The texts from Optimus's translation, English where a key is missing. */
  private readTexts(): typeof DEFAULT_TEXTS {
    const translation = (this.config.translation ?? {}) as Readonly<Record<string, unknown>>;
    const aria = (translation['aria'] ?? {}) as Readonly<Record<string, string | undefined>>;
    const top = (key: string, fallback: string): string => (typeof translation[key] === 'string' ? (translation[key] as string) : fallback);
    return {
      noValue: aria[PROPERTY_LIST_TRANSLATION_KEYS.noValue] ?? DEFAULT_TEXTS.noValue,
      copy: aria[PROPERTY_LIST_TRANSLATION_KEYS.copy] ?? DEFAULT_TEXTS.copy,
      copied: top(PROPERTY_LIST_TRANSLATION_KEYS.copied, DEFAULT_TEXTS.copied),
      showAll: top(PROPERTY_LIST_TRANSLATION_KEYS.showAll, DEFAULT_TEXTS.showAll),
      showFewer: top(PROPERTY_LIST_TRANSLATION_KEYS.showFewer, DEFAULT_TEXTS.showFewer),
    };
  }
}
