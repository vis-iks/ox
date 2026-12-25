import { booleanAttribute, ChangeDetectorRef, Directive, ElementRef, InjectionToken, afterNextRender, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Galleria, GalleriaModule } from '@openng/optimus-ui/galleria';
import { map } from 'rxjs';
import { StoryPagingStyle } from './story-paging-style';

/** The one text it speaks, as a key of Optimus's `translation.aria`; `{n}` and `{count}` are filled in. */
export const STORY_PAGING_TRANSLATION_KEYS = { position: 'oxStoryPagingPosition' } as const;

const DEFAULT_TEXTS = { position: '{n} / {count}' };

/**
 * The `pt` to give the galleria: the page bars only show where you are, so they leave the tab
 * order and the accessibility tree (the position is announced in words instead).
 */
export const STORY_PAGING_PT = {
  indicatorList: { 'aria-hidden': 'true' },
  indicator: { tabindex: '-1' },
} as const;

const STORY_PAGING_INSTANCE = new InjectionToken<OxStoryPaging>('STORY_PAGING_INSTANCE');

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/** Where the pointer went down, to tell a tap from a drag of whatever holds the gallery. */
interface Down {
  readonly x: number;
  readonly y: number;
}

/**
 * Story-style paging on a Galleria, as phone apps page pictures: a tap on the right half goes to
 * the next item, on the left half back; page bars along the top say where you are (filled up to the
 * current item); left and right arrow keys do the same while the gallery has focus; and the new
 * position is announced. The items stay the app's (`#item` template).
 * A component that may not import Optimus itself imports `STORY_PAGING_IMPORTS` (the galleria and this).
 *
 * It turns the gallery into a plain pager: thumbnails and item arrows off, the indicators on as the
 * page bars. A tap on a link, a button or a field inside an item is the item's, not a page turn.
 *
 * ```html
 * <p-galleria oxStoryPaging [pt]="storyPagingPt" [value]="photos" [(activeIndex)]="index" [containerStyle]="{ width: '100%' }">
 *   <ng-template #item let-photo><img [src]="photo.src" [alt]="photo.alt" /></ng-template>
 * </p-galleria>
 * ```
 */
@Directive({
  selector: 'p-galleria[oxStoryPaging]',
  exportAs: 'oxStoryPaging',
  providers: [StoryPagingStyle, { provide: STORY_PAGING_INSTANCE, useExisting: OxStoryPaging }, { provide: PARENT_INSTANCE, useExisting: OxStoryPaging }],
  host: {
    '[class]': "cx('root')",
    '[attr.tabindex]': 'oxStoryPagingKeyboard() ? 0 : null',
    '(keydown)': 'onKey($event)',
    '(pointerdown)': 'onDown($event)',
    '(pointerup)': 'onUp($event)',
  },
})
export class OxStoryPaging extends BaseComponent {
  componentName = 'OxStoryPaging';
  _componentStyle = inject(StoryPagingStyle);
  /** The Optimus galleria this decorates; only its public fields and `onActiveItemChange` are used. */
  readonly galleria = inject(Galleria, { self: true });

  /** Arrow keys page (and the gallery takes focus); off where the arrows mean something else (a swipe card). */
  readonly oxStoryPagingKeyboard = input(true, { transform: booleanAttribute });
  /** The announced position text, already translated, with `{n}` and `{count}`; `null` takes it from Optimus's `translation.aria`. */
  readonly oxStoryPagingText = input<string | null>(null);
  /** A tap only pages when the pointer moved less than this many pixels. */
  readonly oxStoryPagingSlop = input(8);

  private readonly cdr = inject(ChangeDetectorRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly down = signal<Down | null>(null);
  private readonly live = signal<HTMLElement | null>(null);

  private readonly aria = toSignal(this.config.translationObserver.pipe(map(() => this.ariaTexts())), {
    initialValue: this.ariaTexts(),
  });

  constructor() {
    super();
    // The pager's shape. Set before the first render; a template binding of the same field wins.
    const galleria = this.galleria;
    galleria.showIndicators = true;
    galleria.showIndicatorsOnItem = true;
    galleria.indicatorsPosition = 'top';
    galleria.changeItemOnIndicatorHover = false;
    galleria.showThumbnails = false;
    galleria.showItemNavigators = false;
    // Every page turn, by tap, key or Galleria's own controls, is said.
    this.galleria.activeIndexChange.pipe(takeUntilDestroyed()).subscribe(() => this.announce());
    afterNextRender(() => this.ensureLive());
  }

  /** The current position, 1-based, and the number of items. */
  position(): { n: number; count: number } {
    return { n: this.galleria.activeIndex + 1, count: this.galleria.value?.length ?? 0 };
  }

  /** Goes `step` items on (1) or back (-1), stopping at the ends. */
  go(step: 1 | -1): void {
    const count = this.galleria.value?.length ?? 0;
    const next = Math.min(count - 1, Math.max(0, this.galleria.activeIndex + step));
    if (count === 0 || next === this.galleria.activeIndex) return;
    this.galleria.onActiveItemChange(next);
    this.cdr.markForCheck();
  }

  protected onKey(event: KeyboardEvent): void {
    if (!this.oxStoryPagingKeyboard() || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || this.isEditable(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    this.go(event.key === 'ArrowRight' ? 1 : -1);
  }

  protected onDown(event: PointerEvent): void {
    this.down.set({ x: event.clientX, y: event.clientY });
  }

  protected onUp(event: PointerEvent): void {
    const down = this.down();
    this.down.set(null);
    if (this.galleria.fullScreen || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > this.oxStoryPagingSlop()) return;
    if (this.isInteractive(event.target)) return;
    const rect = this.host.getBoundingClientRect();
    this.go(event.clientX - rect.left > rect.width / 2 ? 1 : -1);
  }

  private isInteractive(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('a[href], button, input, select, textarea, [role="button"], [contenteditable="true"]');
  }

  private isEditable(target: EventTarget | null): boolean {
    return target instanceof Element && !!target.closest('input, select, textarea, [contenteditable="true"]');
  }

  /** The polite live region that says "2 / 5"; created once, as a child of the gallery's host. */
  private ensureLive(): void {
    if (this.live()) return;
    const live = this.renderer.createElement('span') as HTMLElement;
    this.renderer.addClass(live, this.cx('live') ?? '');
    this.renderer.setAttribute(live, 'aria-live', 'polite');
    this.renderer.appendChild(this.host, live);
    this.live.set(live);
  }

  /** Says the position, "2 / 5". */
  private announce(): void {
    const { n, count } = this.position();
    const live = this.live();
    if (!live || count < 2) return;
    live.textContent = fill(this.oxStoryPagingText() ?? this.aria().position, { n, count });
  }

  private ariaTexts(): { position: string } {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { position: aria[STORY_PAGING_TRANSLATION_KEYS.position] ?? DEFAULT_TEXTS.position };
  }
}

/** The Optimus galleria and this directive, for a component's `imports`. */
export const STORY_PAGING_IMPORTS = [GalleriaModule, OxStoryPaging] as const;
