import type { MapInset } from 'optimus-ext/geo';
import { type MapCover, coverInsetOf } from 'optimus-ext/geo';

/** One icon of the rail: a panel of the side sheet, or a command. */
export interface ShellRailItem {
  /** Names the panel it opens (`panel` is this id) and the item in `onItemPress`. */
  readonly id: string;
  /** Already translated: the button's name and tooltip. */
  readonly label: string;
  /** Icon classes, `pi pi-search`. */
  readonly icon: string;
  /** A count or short text on the icon (filters on); nothing for `null`, `undefined` and `0`. */
  readonly badge?: number | string | null;
  readonly disabled?: boolean;
  /** At the foot of the rail instead of the top. */
  readonly foot?: boolean;
  /** `false` for a command: pressing it only reports `onItemPress`, it opens no panel. Default `true`. */
  readonly panel?: boolean;
}

/** Below this width the side sheet is a bottom sheet. */
export const SHELL_PHONE_QUERY = '(max-width: 47.99rem)';

/** The edge of the map something is pinned to. */
export type ShellCoverEdge = MapCover['edge'];
const EDGES: readonly ShellCoverEdge[] = ['top', 'right', 'bottom', 'left'];

/** The room kept between a framed area and whatever covers the map, in px. */
export const COVER_MARGIN = 48;

/** Whether a badge is worth drawing. */
export function hasBadge(badge: ShellRailItem['badge']): boolean {
  return badge !== null && badge !== undefined && badge !== 0 && badge !== '';
}

/** What pressing a rail icon does to the sheet: the open panel again folds or unfolds it, another opens it unfolded. */
export function railPress(panel: string | null, folded: boolean, id: string): { readonly panel: string; readonly folded: boolean } {
  return panel === id ? { panel, folded: !folded } : { panel: id, folded: false };
}

/** A key pressed while typing (an input, a text area, an editable element) is not the page's. */
export function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || element.isContentEditable);
}

/** A key pressed in an open pop-up menu: the menu closes itself on Escape and the page must not also act. */
export function inMenu(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest('[role="menu"], [role="menubar"], [role="listbox"], [role="dialog"], .p-menu, .p-contextmenu, .p-tieredmenu, .p-select-overlay');
}

/** What a key press means to the shell: `[` folds the side panel, Escape leaves a panel. Typing, modifiers and open menus mean nothing. */
export function shellKey(event: Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'target' | 'ctrlKey' | 'metaKey' | 'altKey'>): 'fold' | 'escape' | null {
  if (event.defaultPrevented || isTyping(event.target) || inMenu(event.target)) return null;
  if (event.key === 'Escape') return 'escape';
  if (event.key === '[' && !event.ctrlKey && !event.metaKey && !event.altKey) return 'fold';
  return null;
}

/**
 * What covers the map, as an inset to frame a camera clear of it: every element in `scope` marked
 * `oxMapCover` counts on the edge it names, as deep as it reaches into `map`, plus `margin`. One
 * that does not overlap the map (the desktop side panel, beside it) or is not drawn counts for nothing.
 */
export function mapCoverInset(map: Element, scope: ParentNode = map.ownerDocument, margin = COVER_MARGIN): MapInset {
  const box = map.getBoundingClientRect();
  if (!box.width || !box.height) return { top: margin, right: margin, bottom: margin, left: margin };
  const covers = [...scope.querySelectorAll<HTMLElement>('[data-ox-map-cover]')].flatMap((element) => {
    const edge = EDGES.find((one) => one === element.dataset['oxMapCover']);
    return edge ? [{ edge, box: element.getBoundingClientRect() }] : [];
  });
  return coverInsetOf(box, covers, margin);
}
