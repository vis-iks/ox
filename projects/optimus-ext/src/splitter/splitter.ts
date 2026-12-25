import { DestroyRef, Directive, afterNextRender, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Optimus } from '@openng/optimus-ui/config';
import { Splitter } from '@openng/optimus-ui/splitter';
import { map } from 'rxjs';
import { foldPane, foldReceiver, gutterPane, unfoldPane, withinMax } from './splitter-sizes';

/**
 * The text it speaks, a key of Optimus's `translation.aria`. `{pane}` is the 1-based pane number.
 */
export const SPLITTER_TRANSLATION_KEYS = {
  collapsed: 'oxSplitterCollapsed',
} as const;

export type SplitterTexts = { [K in keyof typeof SPLITTER_TRANSLATION_KEYS]: string };

const DEFAULT_TEXTS: SplitterTexts = {
  collapsed: 'Pane {pane} folded away. Press Enter to bring it back.',
};

export interface SplitterCollapseEvent {
  readonly originalEvent?: Event;
  /** The pane that folded or came back (0-based). */
  readonly index: number;
  readonly collapsed: boolean;
  /** The sizes after the change, in percent; a folded pane is 0. */
  readonly sizes: readonly number[];
}

/** Marks "every pane" in `oxCollapsible`: an array the transform hands out only for `true` or the bare attribute. */
const ALL: readonly number[] = Object.freeze([]);

function fill(text: string, params: Readonly<Record<string, string | number>>): string {
  return text.replace(/\{(\w+)\}/g, (whole, key: string) => (key in params ? String(params[key]) : whole));
}

/**
 * Three additions to `p-splitter`, each switched on by its own attribute:
 *
 * - `oxCollapsible`: a pane folds away (hidden, its size handed to a neighbour) and comes back at
 *   its last size. Double-click the gutter or press Enter on its handle, or call `toggle(index)`
 *   from a button of your own. Dragging a gutter next to a folded pane brings it back first.
 *   `oxCollapsible` alone makes every pane foldable; give pane numbers (`[0]`) for some.
 * - `oxMaxSizes`: a largest size per pane, in percent, as `minSizes` is a smallest (a drag stops
 *   at the limit; `0` or a missing entry is no limit).
 * - `oxStackBelow`: below that many pixels of width a horizontal splitter shows its panes one
 *   above the other with no gutters (a phone); `0` is never.
 *
 * It drives only what `p-splitter` already exposes: the panels' `flex-basis`, `_panelSizes`,
 * `validateResize` and the gutters' DOM. See `FEATURE-REQUEST.md` for what Optimus would do better inside.
 *
 * ```html
 * <p-splitter oxCollapsible [oxMaxSizes]="[40, 0]" [oxStackBelow]="640" [panelSizes]="[25, 75]">
 *   <ng-template #panel>…</ng-template><ng-template #panel>…</ng-template>
 * </p-splitter>
 * ```
 */
@Directive({
  selector: 'p-splitter[oxCollapsible], p-splitter[oxMaxSizes], p-splitter[oxStackBelow]',
  exportAs: 'oxSplitter',
  host: {
    '(dblclick)': 'onDoubleClick($event)',
    '(keydown.enter)': 'onEnter($event)',
  },
})
export class OxSplitter {
  /** Which panes can fold: `true` or the bare attribute for all, or their 0-based numbers. */
  readonly oxCollapsible = input<readonly number[], boolean | '' | readonly number[] | null | undefined>(new Array<number>(), {
    transform: (value) => (Array.isArray(value) ? value : value === false || value == null ? [] : ALL),
  });
  /** The largest size of each pane in percent; `0` or a missing entry is no limit. */
  readonly oxMaxSizes = input<readonly number[]>([]);
  /** Below this many pixels of width the panes stack; `0` never. */
  readonly oxStackBelow = input(0);
  /** Any text, already translated; falls back to Optimus's translation, then to English. */
  readonly texts = input<Partial<SplitterTexts>>({});

  /** A pane folded away or came back. */
  readonly onCollapse = output<SplitterCollapseEvent>();

  private readonly splitter = inject(Splitter);
  private readonly config = inject(Optimus);
  private readonly el = this.splitter.el.nativeElement as HTMLElement;

  private readonly foldedPanes = signal<readonly number[]>([]);
  /** Which panes are folded (0-based), in the order they were folded. */
  readonly collapsed = this.foldedPanes.asReadonly();
  private readonly stackedNow = signal(false);
  /** Whether the panes are stacked at this width. */
  readonly stacked = this.stackedNow.asReadonly();
  private readonly ready = signal(false);

  /** For each folded pane: its size before and the pane that received it. */
  private readonly memory = new Map<number, { size: number; receiver: number }>();

  private readonly translated = toSignal(this.config.translationObserver.pipe(map(() => this.configTexts())), {
    initialValue: this.configTexts(),
  });
  private readonly resolved = computed<SplitterTexts>(() => ({ ...this.translated(), ...this.texts() }));

  constructor() {
    const destroyRef = inject(DestroyRef);
    // `validateResize` is the one hook Optimus calls with a drag's or a key's proposed sizes.
    const validate = this.splitter.validateResize.bind(this.splitter);
    this.splitter.validateResize = (prev: number, next: number): boolean => {
      const at = this.splitter.prevPanelIndex ?? 0;
      const max = this.oxMaxSizes();
      return validate(prev, next) && withinMax(max, at, prev) && withinMax(max, at + 1, next);
    };

    // Open a gutter's folded neighbour before Optimus measures it for a drag.
    const open = (event: Event): void => {
      const gutter = this.gutterIndex(event.target);
      if (gutter < 0) return;
      for (const pane of [gutter, gutter + 1]) if (this.foldedPanes().includes(pane)) this.expand(pane, event);
    };
    afterNextRender(() => {
      this.el.addEventListener('mousedown', open, true);
      this.el.addEventListener('touchstart', open, { capture: true, passive: true });
      this.ready.set(true);
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.stackedNow.set(this.shouldStack()));
      observer.observe(this.el);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => {
      this.el.removeEventListener('mousedown', open, true);
      this.el.removeEventListener('touchstart', open, true);
    });

    effect(() => {
      this.oxStackBelow();
      if (this.ready()) this.stackedNow.set(this.shouldStack());
    });
    effect(() => {
      const stacked = this.stackedNow();
      const folded = this.foldedPanes();
      const text = this.resolved().collapsed;
      if (this.ready()) this.render(stacked, folded, text);
    });
  }

  /** Folds pane `index` away; nothing when it cannot fold or is the last one showing. */
  collapse(index: number, originalEvent?: Event): void {
    const folded = this.foldedPanes();
    const sizes = this.splitter._panelSizes;
    const receiver = foldReceiver(sizes.length, index, new Set(folded));
    if (!this.canFold(index) || folded.includes(index) || receiver < 0) return;
    const result = foldPane(sizes, index, receiver);
    this.memory.set(index, { size: result.received, receiver });
    this.splitter._panelSizes = result.sizes;
    this.foldedPanes.set([...folded, index]);
    this.done(index, true, originalEvent);
  }

  /** Brings pane `index` back at the size it had. */
  expand(index: number, originalEvent?: Event): void {
    const folded = this.foldedPanes();
    const was = this.memory.get(index);
    if (!folded.includes(index) || !was) return;
    const giver = folded.includes(was.receiver) ? foldReceiver(this.splitter._panelSizes.length, index, new Set(folded)) : was.receiver;
    this.splitter._panelSizes = unfoldPane(this.splitter._panelSizes, index, giver, was.size);
    this.memory.delete(index);
    this.foldedPanes.set(folded.filter((i) => i !== index));
    this.done(index, false, originalEvent);
  }

  /** Folds pane `index` or brings it back. */
  toggle(index: number, originalEvent?: Event): void {
    if (this.foldedPanes().includes(index)) this.expand(index, originalEvent);
    else this.collapse(index, originalEvent);
  }

  protected onDoubleClick(event: MouseEvent): void {
    this.toggleAt(this.gutterIndex(event.target), event);
  }

  protected onEnter(event: Event): void {
    const gutter = this.gutterIndex(event.target);
    if (gutter < 0) return;
    if (this.toggleAt(gutter, event)) event.preventDefault();
  }

  private toggleAt(gutter: number, event: Event): boolean {
    if (gutter < 0) return false;
    const pane = gutterPane(gutter, this.panels().length, this.collapsibleSet(), new Set(this.foldedPanes()));
    if (pane < 0) return false;
    this.toggle(pane, event);
    return true;
  }

  private done(index: number, collapsed: boolean, originalEvent?: Event): void {
    this.onCollapse.emit({ originalEvent, index, collapsed, sizes: [...this.splitter._panelSizes] });
  }

  private canFold(index: number): boolean {
    return index >= 0 && index < this.panels().length && this.collapsibleSet().has(index);
  }

  private readonly collapsibleSet = computed<Set<number>>(() => {
    const value = this.oxCollapsible();
    return value === ALL ? new Set(this.panels().map((_, i) => i)) : new Set(value);
  });

  private shouldStack(): boolean {
    const below = this.oxStackBelow();
    return below > 0 && this.splitter.layout !== 'vertical' && this.el.clientWidth < below;
  }

  private panels(): HTMLElement[] {
    return [...this.el.children].filter((child): child is HTMLElement => (child as HTMLElement).dataset?.['pcSection'] === 'panel');
  }

  private gutters(): HTMLElement[] {
    return [...this.el.children].filter((child): child is HTMLElement => (child as HTMLElement).dataset?.['pcSection'] === 'gutter');
  }

  /** The number of the gutter that holds `target`, `-1` outside of one. */
  private gutterIndex(target: EventTarget | null): number {
    const gutter = (target as Element | null)?.closest?.('[data-pc-section="gutter"]');
    return gutter ? this.gutters().indexOf(gutter as HTMLElement) : -1;
  }

  /** Writes Optimus's `flex-basis` for the sizes it holds, then what is ours on top: folded panes, the stack, the handles' text. */
  private render(stacked: boolean, folded: readonly number[], foldedText: string): void {
    const panels = this.panels();
    const sizes = this.splitter._panelSizes;
    const gap = (panels.length - 1) * this.splitter.gutterSize;
    this.el.style.flexDirection = stacked ? 'column' : '';
    this.el.style.overflow = stacked ? 'auto' : '';
    panels.forEach((panel, i) => {
      const size = sizes[i];
      if (size !== undefined) panel.style.flexBasis = `calc(${size}% - ${gap}px)`;
      panel.style.flexGrow = stacked ? '0' : '';
      panel.style.flexShrink = stacked ? '0' : '';
      panel.style.display = folded.includes(i) && !stacked ? 'none' : '';
    });
    this.gutters().forEach((gutter, i) => {
      gutter.style.display = stacked ? 'none' : '';
      const handle = gutter.querySelector<HTMLElement>('[data-pc-section="gutterhandle"]');
      const pane = [i, i + 1].find((p) => folded.includes(p));
      if (pane === undefined) handle?.removeAttribute('aria-valuetext');
      else handle?.setAttribute('aria-valuetext', fill(foldedText, { pane: pane + 1 }));
    });
  }

  /** The text from Optimus's translation, English where a key is missing. */
  private configTexts(): SplitterTexts {
    const aria = (this.config.translation?.aria ?? {}) as Readonly<Record<string, string | undefined>>;
    return { collapsed: aria[SPLITTER_TRANSLATION_KEYS.collapsed] ?? DEFAULT_TEXTS.collapsed };
  }
}
