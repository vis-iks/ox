/** One tool of a rail. */
export interface OxToolRailItem {
  /** What the tool is called in `active`. */
  readonly id: string;
  /** An icon class (`pi pi-arrow-up-left`). */
  readonly icon: string;
  /** Already translated; the button's name. */
  readonly label: string;
  /** A one-key shortcut (`V`) shown in the tooltip, "Select (V)". The rail binds no key itself: see `toolForKey`. */
  readonly shortcut?: string;
  /** Tools of one group sit together; a line divides groups (in the order the tools come). */
  readonly group?: string;
  readonly disabled?: boolean;
}

/** Which way the rail runs. */
export type ToolRailOrientation = 'vertical' | 'horizontal';

/** The tools split into runs of one group, for the dividers between them. */
export function toolRailGroups<T extends { readonly group?: string }>(tools: readonly T[]): readonly (readonly T[])[] {
  const groups: T[][] = [];
  let current: string | undefined | null = null;
  for (const tool of tools) {
    if (groups.length === 0 || tool.group !== current) groups.push([]);
    current = tool.group;
    groups[groups.length - 1].push(tool);
  }
  return groups;
}

/** The button's tooltip and name: "Select (V)" with a shortcut, the label alone without. */
export function toolRailName(tool: { readonly label: string; readonly shortcut?: string }): string {
  return tool.shortcut ? `${tool.label} (${tool.shortcut.toUpperCase()})` : tool.label;
}

/** Typing in a field, where a one-key shortcut must not fire. */
export function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
}

/**
 * The tool a key press picks, or `null`: for the page's own key handler, since the rail binds no keys
 * itself (the page decides when its tools listen, not while a dialog is open). Ignores presses while
 * typing and with Ctrl, Command, Alt or Shift held; matches the key without regard to case (`V`, `v`).
 */
export function toolForKey<T extends { readonly shortcut?: string; readonly disabled?: boolean }>(tools: readonly T[], event: KeyboardEvent): T | null {
  if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || isTypingTarget(event.target)) return null;
  const key = event.key.toLowerCase();
  return tools.find((tool) => !tool.disabled && tool.shortcut?.toLowerCase() === key) ?? null;
}

/**
 * Where an arrow key moves focus among the enabled buttons: the next or previous (wrapping) for the
 * orientation's two arrows, the first for Home and the last for End; `null` for any other key.
 * `index` is the focused button's place among `count`, `-1` when none is.
 */
export function toolRailKeyTarget(key: string, orientation: ToolRailOrientation, index: number, count: number): number | null {
  if (count === 0) return null;
  const [next, previous] = orientation === 'vertical' ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft'];
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  if (key === next) return (index + 1) % count;
  if (key === previous) return (index - 1 + count) % count;
  return null;
}
