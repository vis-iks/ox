/** One section of the settings, a link or a button in the navigation. */
export interface OxSettingsItem {
  /** What the section is called in `active`. */
  readonly id: string;
  /** Already translated. */
  readonly label: string;
  /** An icon class (`pi pi-user`). */
  readonly icon?: string;
  /** The section's address: the item is a real link (it opens in a new tab); without one it is a button. */
  readonly href?: string | null;
}

/** A labelled group of sections. */
export interface OxSettingsGroup {
  /** The group's heading, already translated; none leaves the group unlabelled. */
  readonly label?: string;
  readonly items: readonly OxSettingsItem[];
}

/** The id of the section to show: `active` when it is one of the groups' items, else the first item; `null` with no items. */
export function currentSettingsSection(groups: readonly OxSettingsGroup[], active: string | null | undefined): string | null {
  const ids = groups.flatMap((group) => group.items.map((item) => item.id));
  return active && ids.includes(active) ? active : (ids[0] ?? null);
}

/** Whether a click on a link is the plain one the page may take over: the main button, no modifier (a modified click opens a tab). */
export function isPlainClick(event: Event): boolean {
  if (!(event instanceof MouseEvent)) return true;
  return event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
}
