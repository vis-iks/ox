import { type Injector, type Signal, afterNextRender, effect, signal, untracked } from '@angular/core';

/** The shell's two panels: the side sheet on the left and the inspector on the right. */
export type ShellPanel = 'sidebar' | 'inspector';

/** Where focus goes back to: the element that opened a panel, and its stable key if it had one. */
interface Trigger {
  readonly element: Element | null;
  readonly key: string | null;
}

/** The attribute a control puts on a row so focus finds the same row again after a list is redrawn. */
export const RETURN_FOCUS = 'data-ox-return-focus';

const PANEL_SELECTORS: Readonly<Record<ShellPanel, string>> = { sidebar: '[data-ox-side-sheet="start"]', inspector: '[data-ox-side-sheet="end"]' };
/** Frames to wait for a redrawn list's row before falling back to the panel's title. */
const ROW_FRAMES = 10;

const quoted = (value: string): string => `"${value.replace(/["\\]/g, '\\$&')}"`;

function focusable(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && element.isConnected && !element.closest('[inert]');
}

/**
 * Keyboard focus for the shell's panels. A panel opened after the page has loaded gets the focus on
 * its title (never on load: a link that opens a panel leaves the page's focus alone). Closing one,
 * with Close or Escape, puts focus back on what opened it; when that is gone (a list was redrawn)
 * on the control with the same `data-ox-return-focus` key, else on the title of the panel now shown.
 * Escape in a rail panel (they have no Close) goes back to its rail icon and leaves it open.
 *
 * DOM work, so `ox-map-shell` owns it; construct it in an injection context.
 */
export class ShellFocus {
  /** What opened each sidebar view (by key) and the inspector. */
  private readonly triggers = new Map<string, Trigger>();
  /** A close asked for focus to go back to this, once the panels have changed. */
  private readonly returning = signal<Trigger | null>(null);

  constructor(
    private readonly host: HTMLElement,
    private readonly injector: Injector,
    /** The key of what the side panel shows now (a rail panel's id, a detail's). */
    sidebar: Signal<string | null>,
    /** The key of what the inspector shows, `null` while closed. */
    inspector: Signal<string | null>,
  ) {
    let shown: string | null | undefined;
    effect(() => {
      const view = sidebar();
      untracked(() => {
        const first = shown === undefined;
        const changed = shown !== view;
        shown = view;
        if (first || !changed) return;
        const back = this.returning();
        this.returning.set(null);
        if (back) return this.after(() => this.restore(back, 'sidebar'));
        if (view === null) return;
        this.triggers.set(view, this.capture());
        // A search box in the panel keeps the focus while its results follow the typing.
        if (this.active()?.closest('[role="search"]')) return;
        this.after(() => this.focusTitle('sidebar'));
      });
    });
    let open: string | null | undefined;
    effect(() => {
      const id = inspector();
      untracked(() => {
        const first = open === undefined;
        const was = open;
        open = id;
        if (first || was === id) return;
        if (id) {
          this.triggers.set(`inspector:${id}`, this.capture());
          this.after(() => this.focusTitle('inspector'));
          return;
        }
        // Closed, with Close, Escape or from inside (Cancel, Save): back to what opened it when
        // focus was in it, so it does not drop to the page.
        const trigger = was ? this.triggers.get(`inspector:${was}`) : undefined;
        const active = this.active();
        if (trigger && (!active || active === this.doc().body || this.panelOf(active) === 'inspector')) this.after(() => this.restore(trigger, 'sidebar'));
      });
    });
  }

  /** The panel `target` is in, or `null`. */
  panelOf(target: EventTarget | null): ShellPanel | null {
    if (!(target instanceof Element)) return null;
    if (target.closest(PANEL_SELECTORS.inspector)) return 'inspector';
    if (target.closest(PANEL_SELECTORS.sidebar)) return 'sidebar';
    return null;
  }

  /** The sidebar's view `key` is about to close: focus goes back to what opened it. */
  closing(key: string | null): void {
    this.returning.set((key !== null ? this.triggers.get(key) : undefined) ?? { element: null, key: null });
  }

  /** Escape in a rail panel: focus to its rail icon; the panel stays open. */
  toRail(item: string): void {
    const button = this.host.querySelector(`[data-ox-rail=${quoted(item)}] button`);
    if (focusable(button)) button.focus();
  }

  private doc(): Document {
    return this.host.ownerDocument;
  }

  private active(): Element | null {
    return this.doc().activeElement;
  }

  private capture(): Trigger {
    const element = this.active();
    if (!element || element === this.doc().body) return { element: null, key: null };
    return { element, key: element.closest(`[${RETURN_FOCUS}]`)?.getAttribute(RETURN_FOCUS) ?? null };
  }

  private after(run: () => void): void {
    afterNextRender(run, { injector: this.injector });
  }

  private focusTitle(panel: ShellPanel): void {
    // A head of your own has no title: then the panel itself, so that the next Tab is in it.
    const title = this.host.querySelector(`${PANEL_SELECTORS[panel]} .ox-side-sheet-title`) ?? this.host.querySelector(PANEL_SELECTORS[panel]);
    if (focusable(title)) title.focus();
  }

  /** Back to `trigger`, its row by key in a redrawn list (waiting a few frames for it), else `fallback`'s title. */
  private restore(trigger: Trigger, fallback: ShellPanel, frames = ROW_FRAMES): void {
    if (focusable(trigger.element)) {
      trigger.element.focus();
      return;
    }
    if (trigger.key) {
      const row = this.host.querySelector(`[${RETURN_FOCUS}=${quoted(trigger.key)}]`);
      if (focusable(row)) {
        row.focus();
        return;
      }
      if (frames > 0) {
        requestAnimationFrame(() => this.restore(trigger, fallback, frames - 1));
        return;
      }
    }
    this.focusTitle(fallback);
  }
}
