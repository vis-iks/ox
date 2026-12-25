import { CdkDrag, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { DestroyRef, Directive, ElementRef, afterNextRender, afterRenderEffect, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent } from '@openng/optimus-ui/basecomponent';
import { Optimus } from '@openng/optimus-ui/config';
import { TabList, Tabs, TabsModule } from '@openng/optimus-ui/tabs';
import { OxReorderList } from 'optimus-ext/reorder-list';
import { map } from 'rxjs';
import { DocTabsStyle } from './doc-tabs-style';

/**
 * The text it speaks, keys of Optimus's `translation.aria` (set with `Optimus.setTranslation`).
 * `{label}` is the tab's name.
 */
export const DOC_TABS_TRANSLATION_KEYS = {
  close: 'oxDocTabClose',
  unsaved: 'oxDocTabUnsaved',
} as const;

export type DocTabsTexts = { [K in keyof typeof DOC_TABS_TRANSLATION_KEYS]: string };

const DEFAULT_TEXTS: DocTabsTexts = { close: 'Close {label}', unsaved: 'unsaved changes' };

function fill(text: string, params: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? params[key] : whole));
}

/** The text from Optimus's translation, English where a key is missing. */
function ariaTexts(config: Optimus): DocTabsTexts {
  const aria = (config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
  return {
    close: aria[DOC_TABS_TRANSLATION_KEYS.close] ?? DEFAULT_TEXTS.close,
    unsaved: aria[DOC_TABS_TRANSLATION_KEYS.unsaved] ?? DEFAULT_TEXTS.unsaved,
  };
}

/**
 * The tab strip of open documents, on a `p-tablist` inside `p-tabs scrollable`: it keeps the active
 * tab in view, says through `overflowing()` whether the tabs are wider than the strip (so the page
 * can offer a list of every tab), and moves a tab with Ctrl+Shift+Left/Right.
 *
 * Reordering is the CDK's, and `oxReorderList` does the rest of it, so put both on the tab list and
 * `cdkDrag` on every tab: a drag, and this directive's key move, both end in `oxReorderList`'s
 * `onReorder` (a `ReorderMove` the page applies with `applyReorder`), its focus and its spoken
 * "moved to place 2 of 5". Without `cdkDropList` the tabs are not reorderable. `oxReorderList`'s own
 * Alt+arrow keys cannot be used here: `Tab` stops every key event at the tab and reads an arrow
 * with any modifier as a move of focus, so the key is taken in the capture phase, before the tab.
 *
 * A component that may not import Optimus itself imports `OX_DOC_TABS_IMPORTS`.
 *
 * ```html
 * <p-tabs [value]="active" scrollable [showNavigators]="false" selectOnFocus>
 *   <p-tablist cdkDropList cdkDropListOrientation="horizontal" oxDocTabs [oxReorderList]="ids" (onReorder)="move($event)">
 *     @for (doc of docs; track doc.id) {
 *       <p-tab cdkDrag cdkDragLockAxis="x" oxDocTab [value]="doc.id" [oxDocTabDirty]="doc.dirty" (onClose)="close(doc.id)">
 *         <span class="ox-doc-tab-label">{{ doc.name }}</span>
 *       </p-tab>
 *     }
 *   </p-tablist>
 * </p-tabs>
 * ```
 */
@Directive({
  selector: 'p-tablist[oxDocTabs]',
  exportAs: 'oxDocTabs',
  providers: [DocTabsStyle],
  host: { '[class]': "cx('root')", '[attr.aria-keyshortcuts]': 'keys' },
})
export class OxDocTabs extends BaseComponent {
  componentName = 'OxDocTabs';
  _componentStyle = inject(DocTabsStyle);

  /** The tabs are wider than the strip. */
  readonly overflowing = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tabs = inject(Tabs);
  private readonly tabList = inject(TabList, { self: true });
  private readonly dropList = inject(CdkDropList, { self: true, optional: true });

  protected readonly keys = this.dropList ? 'Control+Shift+ArrowLeft Control+Shift+ArrowRight' : null;

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    // Before the tab's own key handling, which would read the arrow as a focus move.
    const onKey = (event: KeyboardEvent): void => this.onKey(event);
    this.host.addEventListener('keydown', onKey, true);
    destroyRef.onDestroy(() => this.host.removeEventListener('keydown', onKey, true));

    afterNextRender(() => {
      const content = this.tabList.content?.nativeElement;
      if (!content || typeof ResizeObserver === 'undefined') return;
      const measure = (): void => {
        // The tabs themselves: `scrollWidth` also counts the ink bar, which is still where the open tab was.
        const boxes = Array.from(this.host.querySelectorAll('[role="tab"]'), (tab) => tab.getBoundingClientRect());
        const width = Math.max(...boxes.map(({ right }) => right)) - Math.min(...boxes.map(({ left }) => left));
        this.overflowing.set(width > content.clientWidth + 1);
        this.tabList.updateInkBar();
      };
      const resize = new ResizeObserver(measure);
      resize.observe(content);
      // A tab added, closed or moved changes the width and the place of the ink bar.
      const mutation = new MutationObserver(measure);
      mutation.observe(this.tabList.tabs.nativeElement, { childList: true, subtree: true, characterData: true });
      destroyRef.onDestroy(() => {
        resize.disconnect();
        mutation.disconnect();
      });
    });

    // Keep the open tab in view when the page opens another one.
    afterRenderEffect(() => {
      this.tabs.value();
      this.host.querySelector<HTMLElement>('[role="tab"][data-p-active="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    });
  }

  /** Moves the focused tab one place with Ctrl+Shift+Left/Right (Right/Left reversed in a right-to-left page). */
  private onKey(event: KeyboardEvent): void {
    if (!this.dropList || !event.ctrlKey || !event.shiftKey || event.altKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const items = this.dropList.getSortedItems();
    const from = items.findIndex((item) => item.element.nativeElement.contains(event.target as Node));
    if (from < 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    const to = from + ((event.key === 'ArrowLeft') !== rtl ? -1 : 1);
    if (to < 0 || to >= items.length) return;
    // The same event a drop gives, so `oxReorderList` reports it, focuses the tab and says it.
    this.dropList.dropped.emit({ previousIndex: from, currentIndex: to, item: items[from], container: this.dropList, previousContainer: this.dropList, isPointerOverContainer: true, distance: { x: 0, y: 0 }, dropPoint: { x: 0, y: 0 } } as unknown as CdkDragDrop<unknown>);
  }
}

/**
 * A `p-tab` that is a document: an unsaved dot, a close button, a middle click and the Delete key
 * that close it, and a name for the screen reader that says "unsaved". It only asks, `onClose`; the
 * page decides (and asks first when the tab is dirty). Put the label in
 * `<span class="ox-doc-tab-label">` so a long one shortens; an icon goes before it.
 *
 * The close button is for the pointer: it is out of the tab order and hidden from assistive
 * technology, which have Delete (`aria-keyshortcuts` says so).
 */
@Directive({
  selector: 'p-tab[oxDocTab]',
  exportAs: 'oxDocTab',
  providers: [DocTabsStyle],
  host: {
    '[class]': "cx('tab')",
    '[attr.aria-keyshortcuts]': "oxDocTabClosable() ? 'Delete' : null",
    '(auxclick)': 'onAuxClick($event)',
    '(keydown)': 'onKey($event)',
  },
})
export class OxDocTab extends BaseComponent {
  componentName = 'OxDocTab';
  _componentStyle = inject(DocTabsStyle);

  /** Unsaved changes: a dot, and "unsaved" in the tab's name. */
  readonly oxDocTabDirty = input(false, { transform: booleanAttribute });
  /** `false` keeps it open (a pinned home tab): no close button, no middle click, no Delete. */
  readonly oxDocTabClosable = input(true, { transform: booleanAttribute });
  /** The tab's name, for the spoken texts; `null` reads the text of the tab. */
  readonly oxDocTabLabel = input<string | null>(null);
  /** The close button's name, already translated; `null` takes it from Optimus's translation. */
  readonly oxDocTabCloseText = input<string | null>(null);
  /** The spoken word for unsaved, already translated; `null` takes it from Optimus's translation. */
  readonly oxDocTabUnsavedText = input<string | null>(null);
  /** The id of the element that shows this document (`role="tabpanel"`), when the page has its own; Optimus's own `aria-controls` is replaced. */
  readonly oxDocTabPanelId = input<string | null>(null);

  /** The viewer asked to close this tab. */
  readonly onClose = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly texts = toSignal(this.config.translationObserver.pipe(map(() => ariaTexts(this.config))), { initialValue: ariaTexts(this.config) });
  private readonly label = signal('');
  private readonly closeText = computed(() => this.oxDocTabCloseText() ?? fill(this.texts().close, { label: this.oxDocTabLabel() ?? this.label() }));
  private readonly unsavedText = computed(() => this.oxDocTabUnsavedText() ?? this.texts().unsaved);

  private readonly dot = signal<HTMLElement | null>(null);
  private readonly word = signal<HTMLElement | null>(null);
  private readonly button = signal<HTMLElement | null>(null);

  constructor() {
    super();
    afterNextRender(() => this.build());
    afterRenderEffect(() => {
      const dirty = this.oxDocTabDirty();
      const closable = this.oxDocTabClosable();
      const unsaved = this.unsavedText();
      const close = this.closeText();
      const panel = this.oxDocTabPanelId();
      this.readLabel();
      const [dot, word, button] = [this.dot(), this.word(), this.button()];
      if (dot) dot.hidden = !dirty;
      if (word) {
        word.hidden = !dirty;
        word.textContent = unsaved;
      }
      if (button) {
        button.hidden = !closable;
        button.title = close;
      }
      if (panel) this.renderer.setAttribute(this.host, 'aria-controls', panel);
    });
  }

  protected onAuxClick(event: MouseEvent): void {
    if (event.button !== 1 || !this.oxDocTabClosable()) return;
    event.preventDefault();
    this.onClose.emit();
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.key !== 'Delete' || !this.oxDocTabClosable() || event.ctrlKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    this.onClose.emit();
  }

  /** The three pieces Optimus's tab has no place for, after the label. */
  private build(): void {
    const create = (tag: string, name: 'dirty' | 'close'): HTMLElement => {
      const el = this.renderer.createElement(tag) as HTMLElement;
      this.renderer.addClass(el, this.cx(name) ?? '');
      this.renderer.appendChild(this.host, el);
      return el;
    };
    const dot = create('span', 'dirty');
    this.dot.set(dot);
    this.renderer.setAttribute(dot, 'aria-hidden', 'true');
    const word = this.renderer.createElement('span') as HTMLElement;
    this.word.set(word);
    this.renderer.addClass(word, 'p-hidden-accessible');
    this.renderer.appendChild(this.host, word);
    const button = create('button', 'close');
    this.button.set(button);
    this.renderer.setAttribute(button, 'type', 'button');
    this.renderer.setAttribute(button, 'tabindex', '-1');
    this.renderer.setAttribute(button, 'aria-hidden', 'true');
    button.textContent = '✕';
    this.renderer.listen(button, 'click', (event: Event) => {
      event.stopPropagation();
      this.onClose.emit();
    });
    // A press on the button must not start a drag or open the tab.
    this.renderer.listen(button, 'pointerdown', (event: Event) => event.stopPropagation());
    this.renderer.listen(button, 'mousedown', (event: Event) => event.stopPropagation());
    this.readLabel();
  }

  /** The tab's own text: what is in it that this directive did not add. */
  private readLabel(): void {
    const own = [this.dot(), this.word(), this.button()];
    const text = Array.from(this.host.childNodes)
      .filter((node) => !own.includes(node as HTMLElement))
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
    if (text !== this.label()) this.label.set(text);
  }
}

/** The Optimus tabs, the CDK's drag and drop, `oxReorderList` and these two directives, for a component's `imports`. */
export const OX_DOC_TABS_IMPORTS = [TabsModule, CdkDropList, CdkDrag, OxReorderList, OxDocTabs, OxDocTab] as const;
