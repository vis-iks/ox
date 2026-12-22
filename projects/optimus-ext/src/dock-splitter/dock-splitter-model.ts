/** The model of `ox-dock-splitter`: what a handle between two panels reports, and how a key or a drag moves it. Pure, no Angular. */

/** What a splitter reports while it is moved: the new size, or that its panel folds away. */
export interface DockSplitterChange {
  readonly size: number;
  readonly collapsed: boolean;
}

/** The key's step (px), and with Shift. */
export const DOCK_KEY_STEP = 8;
export const DOCK_KEY_STEP_LARGE = 40;

/** What one splitter needs to turn a drag or a key into a change. */
export interface DockSplitterState {
  readonly axis: 'x' | 'y';
  readonly grow: 'start' | 'end';
  readonly size: number;
  readonly min: number;
  readonly max: number;
  readonly collapsible: boolean;
}

const bound = (value: number, state: Pick<DockSplitterState, 'min' | 'max'>): number => Math.min(Math.max(value, state.min), state.max);

/**
 * The change a drag makes: `startSize` plus how far the pointer moved (`delta`, px along the axis),
 * the right way round for `grow`. A collapsible panel dragged to under half of its minimum folds.
 */
export function dragChange(state: DockSplitterState, startSize: number, delta: number): DockSplitterChange {
  const raw = startSize + delta * (state.grow === 'end' ? 1 : -1);
  if (state.collapsible && raw < state.min / 2) return { size: state.size, collapsed: true };
  return { size: Math.round(bound(raw, state)), collapsed: false };
}

/**
 * The change a key makes: arrows grow or shrink by a step (`shiftKey`: a larger one) the way
 * `grow` says, Home and End go to the minimum and maximum; `null` for any other key.
 */
export function keyChange(state: DockSplitterState, key: string, shiftKey: boolean): DockSplitterChange | null {
  const step = shiftKey ? DOCK_KEY_STEP_LARGE : DOCK_KEY_STEP;
  const forward = state.grow === 'end';
  const grows = state.axis === 'x' ? (forward ? 'ArrowRight' : 'ArrowLeft') : forward ? 'ArrowDown' : 'ArrowUp';
  const shrinks = state.axis === 'x' ? (forward ? 'ArrowLeft' : 'ArrowRight') : forward ? 'ArrowUp' : 'ArrowDown';
  let next: number | null = null;
  if (key === grows) next = state.size + step;
  else if (key === shrinks) next = state.size - step;
  else if (key === 'Home') next = state.min;
  else if (key === 'End') next = state.max;
  return next === null ? null : { size: bound(next, state), collapsed: false };
}
