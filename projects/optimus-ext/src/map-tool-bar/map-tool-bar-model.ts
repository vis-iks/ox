/** Where a bar floats when it is not placed by its parent: `none`, or 0.5rem inside the top or bottom edge of the map. */
export type MapToolBarPosition = 'none' | 'top-center' | 'bottom-center';

/** What a key asks of the bar. */
export type MapToolBarAction = 'done' | 'cancel' | 'undo' | 'redo';

/** What decides which keys the bar answers. */
export interface MapToolBarKeyState {
  /** Something is being drawn: Esc cancels it and Enter finishes it. Otherwise Esc is "done". */
  readonly cancelable: boolean;
  /** The undo and redo buttons are shown. */
  readonly history: boolean;
  readonly canUndo: boolean;
  readonly canRedo: boolean;
}

/** The target is somewhere the viewer types: a field, a select, an editable element. */
export function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element.tagName !== 'string') return false;
  return element.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element.tagName) || element.getAttribute('role') === 'textbox';
}

/** The target is something Enter or Space already presses (a button, a link). */
export function isPressable(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null;
  if (!element || typeof element.tagName !== 'string') return false;
  return /^(BUTTON|A|SUMMARY)$/.test(element.tagName) || ['button', 'link', 'menuitem', 'tab'].includes(element.getAttribute('role') ?? '');
}

/** A modal dialog is open: keys belong to it, not to a tool behind it. */
export function dialogOpen(doc: Document): boolean {
  return !!doc.querySelector('dialog[open], [aria-modal="true"]');
}

/**
 * What a key asks of the bar, `null` when it is not for the bar: Esc (cancel what is drawn, else done),
 * Enter (done, only while something is being drawn), Ctrl or Cmd+Z (undo) and Ctrl or Cmd+Shift+Z or
 * Ctrl+Y (redo). Typing, a key already handled, and a modal dialog are never the bar's.
 */
export function toolBarKeyAction(event: KeyboardEvent, state: MapToolBarKeyState, doc: Document = document): MapToolBarAction | null {
  if (event.defaultPrevented || event.isComposing || isTyping(event.target) || dialogOpen(doc)) return null;
  const command = event.ctrlKey || event.metaKey;
  const key = event.key.toLowerCase();
  if (command && !event.altKey && state.history) {
    if (key === 'z') return event.shiftKey ? (state.canRedo ? 'redo' : null) : state.canUndo ? 'undo' : null;
    if (key === 'y' && !event.shiftKey) return state.canRedo ? 'redo' : null;
  }
  if (command || event.altKey || event.shiftKey) return null;
  if (key === 'escape') return state.cancelable ? 'cancel' : 'done';
  if (key === 'enter' && state.cancelable && !isPressable(event.target)) return 'done';
  return null;
}
