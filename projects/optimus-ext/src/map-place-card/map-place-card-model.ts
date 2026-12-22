import type { LngLat } from 'optimus-ext/geo';

/** One more line of a card: an icon class, its text, and a page it opens (a real link). */
export interface MapPlaceFact {
  /** An icon class (`pi pi-phone`). */
  readonly icon: string;
  readonly text: string;
  readonly href?: string;
}

/** What can be done with a place. */
export interface MapPlaceAction {
  readonly id: string;
  /** Already translated. */
  readonly label: string;
  /** An icon class (`pi pi-directions`). */
  readonly icon?: string;
  /** Shown as a labelled button; the others wait in the "more" menu. */
  readonly primary?: boolean;
  readonly disabled?: boolean;
  /** Opens as a real link when set (a modified click opens elsewhere); `onAction` is still reported for a plain click. */
  readonly href?: string;
}

/** The actions as the card draws them: the primary ones as buttons, the rest in a menu. At most `max` buttons; further primaries join the menu. */
export function splitActions(actions: readonly MapPlaceAction[], max = 3): { readonly primary: readonly MapPlaceAction[]; readonly more: readonly MapPlaceAction[] } {
  const primary = actions.filter((action) => action.primary).slice(0, max);
  return { primary, more: actions.filter((action) => !primary.includes(action)) };
}

/** `52.37310, 4.89320`: latitude, longitude to five decimals (about a metre), what people paste into another map. */
export function coordinateText(position: LngLat): string {
  return `${position[1].toFixed(5)}, ${position[0].toFixed(5)}`;
}
