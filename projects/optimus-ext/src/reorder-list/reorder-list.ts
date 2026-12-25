import { CdkDropList } from '@angular/cdk/drag-drop';
import { DOCUMENT } from '@angular/common';
import { DestroyRef, Directive, ElementRef, Injector, type OnInit, afterNextRender, computed, inject, input, output } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Optimus } from '@openng/optimus-ui/config';
import { map } from 'rxjs';
import { type ReorderMove, keyboardTarget } from './reorder-list-model';

/**
 * The text it speaks, a key of Optimus's `translation.aria` (set with `Optimus.setTranslation`).
 * `{label}`, `{position}` (1-based) and `{count}` are filled in.
 */
export const REORDER_LIST_TRANSLATION_KEYS = {
  moved: 'oxReorderListMoved',
} as const;

export type ReorderListTexts = { [K in keyof typeof REORDER_LIST_TRANSLATION_KEYS]: string };

const DEFAULT_TEXTS: ReorderListTexts = {
  moved: '{label} moved to place {position} of {count}',
};

const FOCUSABLE = 'input, button, a[href], [tabindex]:not([tabindex="-1"])';

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * `oxReorderList` on a `cdkDropList` whose items are `cdkDrag`: the keyboard half of reordering.
 * Alt+ArrowUp / Alt+ArrowDown on a focused item (or on anything inside it) move it one place,
 * Alt+Home / Alt+End to the ends; dragging works as the CDK gives it. Both emit `onReorder` with a
 * `ReorderMove`, which the parent applies (`applyReorder`) and which is announced in a polite live
 * region ("Pasta moved to place 2 of 5"). Focus stays on the moved item.
 *
 * An item drags along the list only: up and down, or sideways in a list with
 * `cdkDropListOrientation="horizontal"`. Set `[cdkDropListLockAxis]="null"` to let it go anywhere, as for a
 * second list beside it.
 *
 * The value is the item ids in their current order, so the move can say which item it was; the
 * i-th `cdkDrag` of the list is `ids[i]`. The announcement names the item by `data-reorder-label`,
 * else its `aria-label`, else its text.
 *
 * ```html
 * <ul cdkDropList [oxReorderList]="ids" (onReorder)="move($event)">
 *   @for (item of items; track item.id) { <li cdkDrag tabindex="0">{{ item.name }}</li> }
 * </ul>
 * ```
 */
@Directive({
  selector: '[cdkDropList][oxReorderList]',
  exportAs: 'oxReorderList',
  host: {
    '(keydown)': 'onKeydown($event)',
  },
})
export class OxReorderList implements OnInit {
  /** The item ids in their current order. */
  readonly oxReorderList = input.required<readonly string[]>();
  /** Any text, already translated (with the `{label}` style placeholders); each falls back to Optimus's translation, then to English. */
  readonly texts = input<Partial<ReorderListTexts>>({});
  /** An item moved, by drag or by key. The parent applies it. */
  readonly onReorder = output<ReorderMove>();

  private readonly dropList = inject(CdkDropList);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(Optimus);
  private readonly live = this.document.createElement('div');

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.configTexts())), {
    initialValue: this.configTexts(),
  });
  private readonly resolved = computed<ReorderListTexts>(() => ({ ...this.translated(), ...this.texts() }));

  constructor() {
    // Before the list's own inputs are set, so a page's `cdkDropListLockAxis` wins.
    this.dropList.lockAxis = 'y';
    this.dropList.dropped.pipe(takeUntilDestroyed()).subscribe((event) => {
      // From another list: the page hears that from `cdkDropListDropped`.
      if (event.previousContainer !== event.container || event.previousIndex === event.currentIndex) return;
      const id = this.oxReorderList()[event.previousIndex];
      if (id !== undefined) this.emit({ id, fromIndex: event.previousIndex, toIndex: event.currentIndex });
    });
    // A visually hidden polite live region beside the list, not inside it (a list holds only items).
    this.live.className = 'p-hidden-accessible';
    this.live.setAttribute('aria-live', 'polite');
    this.live.setAttribute('role', 'status');
    afterNextRender(() => this.host.after(this.live));
    inject(DestroyRef).onDestroy(() => this.live.remove());
  }

  ngOnInit(): void {
    if (this.dropList.lockAxis === 'y' && this.dropList.orientation !== 'vertical') this.dropList.lockAxis = this.dropList.orientation === 'horizontal' ? 'x' : null;
  }

  protected onKeydown(event: KeyboardEvent): void {
    // An inner list's own handler has already moved its item.
    if (this.dropList.disabled || event.defaultPrevented || !event.altKey || event.ctrlKey || event.metaKey) return;
    const items = this.dropList.getSortedItems();
    const from = items.findIndex((item) => item.element.nativeElement.contains(event.target as Node));
    const id = this.oxReorderList()[from];
    if (from < 0 || id === undefined) return;
    const to = keyboardTarget(event.key, from, items.length);
    if (to === null) return;
    event.preventDefault();
    this.emit({ id, fromIndex: from, toIndex: to });
  }

  /** Say `text` to screen readers (a parent can use it for an undo). */
  announce(text: string): void {
    // Clear first so the same sentence twice is still read.
    this.live.textContent = '';
    setTimeout(() => (this.live.textContent = text), 50);
  }

  private emit(move: ReorderMove): void {
    this.onReorder.emit(move);
    afterNextRender(
      () => {
        const moved = this.dropList.getSortedItems()[move.toIndex]?.element.nativeElement;
        if (!moved) return;
        if (this.document.activeElement === this.document.body || !this.host.contains(this.document.activeElement)) {
          // The item itself when it takes focus, else its first control (a checkbox, a link).
          const target = moved.hasAttribute('tabindex') ? moved : (moved.querySelector<HTMLElement>(FOCUSABLE) ?? moved);
          target.focus();
        }
        const label = moved.dataset['reorderLabel'] || moved.getAttribute('aria-label') || moved.textContent?.trim() || move.id;
        this.announce(fill(this.resolved().moved, { label, position: move.toIndex + 1, count: this.oxReorderList().length }));
      },
      { injector: this.injector },
    );
  }

  /** The text from Optimus's translation, English where a key is missing. */
  private configTexts(): ReorderListTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { moved: aria[REORDER_LIST_TRANSLATION_KEYS.moved] ?? DEFAULT_TEXTS.moved };
  }
}
