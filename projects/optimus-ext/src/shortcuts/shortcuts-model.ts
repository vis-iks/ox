const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** One shortcut: the keys pressed together (`['Mod', 'S']`) and what they do (already translated). */
export interface Shortcut {
  readonly keys: readonly string[];
  readonly label: string;
  /**
   * The heading it is listed under (already translated: *Tools*, *Edit*). Consecutive shortcuts with
   * the same group form one section; a long list reads as columns of sections.
   */
  readonly group?: string;
}

/** A help entry listed above the keys (a walkthrough, a guide). */
export interface ShortcutsAction {
  readonly id: string;
  /** Already translated. */
  readonly label: string;
  /** An icon class, `pi pi-compass`; a bare PrimeIcons name (`pi-compass`) works too. */
  readonly icon?: string;
}

/** Consecutive shortcuts of one group, as a list shows them. */
export interface ShortcutSection {
  /** The group's heading; `null` for shortcuts without a group. */
  readonly title: string | null;
  readonly rows: readonly Shortcut[];
}

/** Past this many shortcuts a list gets a search field and flows into columns. */
export const SHORTCUTS_LONG = 12;

/**
 * How one key of a shortcut reads: `Mod` is ⌘ on a Mac and Ctrl elsewhere, Alt is ⌥ on a Mac, Shift
 * is ⇧, and Enter and the arrows read as symbols. Any other key is shown as it is.
 */
export function shortcutKeyLabel(key: string): string {
  switch (key) {
    case 'Mod':
      return IS_MAC ? '⌘' : 'Ctrl';
    case 'Alt':
      return IS_MAC ? '⌥' : 'Alt';
    case 'Shift':
      return '⇧';
    case 'Enter':
      return '↵';
    case 'Left':
      return '←';
    case 'Right':
      return '→';
    case 'Up':
      return '↑';
    case 'Down':
      return '↓';
    default:
      return key;
  }
}

/**
 * A whole shortcut as one short text, spelled the way each platform's own menus spell it:
 * `Ctrl+Shift+G`, or `⌘⇧G` on a Mac.
 */
export function shortcutText(keys: readonly string[]): string {
  if (IS_MAC) return keys.map(shortcutKeyLabel).join('');
  return keys.map((key) => (key === 'Shift' ? 'Shift' : shortcutKeyLabel(key))).join('+');
}

/** Whether a list is long enough to get a search field and columns. */
export function isLongList(shortcuts: readonly unknown[]): boolean {
  return shortcuts.length > SHORTCUTS_LONG;
}

/**
 * Consecutive shortcuts of one group, as sections, keeping those whose label, group or keys
 * contain `query` (case-insensitive; an empty query keeps all).
 */
export function shortcutSections(shortcuts: readonly Shortcut[], query = ''): readonly ShortcutSection[] {
  const needle = query.trim().toLowerCase();
  const sections: { title: string | null; rows: Shortcut[] }[] = [];
  for (const shortcut of shortcuts) {
    const hit =
      !needle ||
      shortcut.label.toLowerCase().includes(needle) ||
      (shortcut.group ?? '').toLowerCase().includes(needle) ||
      shortcutText(shortcut.keys).toLowerCase().includes(needle);
    if (!hit) continue;
    const title = shortcut.group ?? null;
    const last = sections[sections.length - 1];
    if (last && last.title === title) last.rows.push(shortcut);
    else sections.push({ title, rows: [shortcut] });
  }
  return sections;
}

/** Whether a key press happened while the viewer was typing: in a field, a select or editable text. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  return !!element && (element.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName));
}
