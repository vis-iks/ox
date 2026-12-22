/** The model of `ox-dock-layout`: the docks' sizes, which are shown, and how a workspace preset is reached. Pure, no Angular. */
import type { DockSplitterChange } from 'optimus-ext/dock-splitter';

/** A dock's size in pixels and the bounds its splitter keeps it in. */
export interface DockSize {
  readonly size: number;
  readonly min: number;
  readonly max: number;
}

/** The three sides a dock sits on. */
export type DockSide = 'left' | 'right' | 'bottom';

/** The sides in order. */
export const DOCK_SIDES: readonly DockSide[] = ['left', 'right', 'bottom'];

/** Which docks are folded away. */
export interface DockCollapsed {
  readonly left: boolean;
  readonly right: boolean;
  readonly bottom: boolean;
}

/** The size of each dock, px: a width for the sides, a height for the bottom. */
export type DockSizes = Readonly<Record<DockSide, number>>;

/** The bounds of each dock. */
export type DockBounds = Readonly<Record<DockSide, DockSize>>;

/** A named arrangement of the docks (a workspace): the sizes and folded docks it asks for; what it leaves out stays. */
export interface DockPreset {
  readonly sizes?: Partial<DockSizes>;
  readonly collapsed?: Partial<DockCollapsed>;
}

/** How long the docks take to glide into a preset's arrangement, ms. */
export const DOCK_PRESET_MS = 220;

/** No dock is folded. */
export const DOCK_NONE_COLLAPSED: DockCollapsed = { left: false, right: false, bottom: false };

/** `value` kept inside a dock's bounds. */
export function clampDock(value: number, bounds: DockSize): number {
  return Math.min(Math.max(value, bounds.min), bounds.max);
}

/** The sizes the docks have: those given (`overrides`, a stored arrangement) or else the bounds' own, each kept in its bounds. */
export function dockSizes(bounds: DockBounds, overrides: Partial<DockSizes> = {}): DockSizes {
  return { left: clampDock(overrides.left ?? bounds.left.size, bounds.left), right: clampDock(overrides.right ?? bounds.right.size, bounds.right), bottom: clampDock(overrides.bottom ?? bounds.bottom.size, bounds.bottom) };
}

/** The docks that show: one with content, not folded, and not while the layout is `bare` (only the stage). */
export function shownDocks(present: Readonly<Record<DockSide, boolean>>, collapsed: DockCollapsed, bare: boolean): Readonly<Record<DockSide, boolean>> {
  return { left: present.left && !bare && !collapsed.left, right: present.right && !bare && !collapsed.right, bottom: present.bottom && !bare && !collapsed.bottom };
}

/** What a preset asks for, reached from where the docks are: the final sizes (kept in bounds) and folded docks. */
export function presetTarget(preset: DockPreset, from: DockSizes, collapsed: DockCollapsed, bounds: DockBounds): { readonly sizes: DockSizes; readonly collapsed: DockCollapsed } {
  return {
    sizes: { left: clampDock(preset.sizes?.left ?? from.left, bounds.left), right: clampDock(preset.sizes?.right ?? from.right, bounds.right), bottom: clampDock(preset.sizes?.bottom ?? from.bottom, bounds.bottom) },
    collapsed: { ...collapsed, ...preset.collapsed },
  };
}

/**
 * Where a glide to a preset starts: docks that open start flat (0 px) and show, docks that fold
 * stay as they are until the glide ends, the others keep their size.
 */
export function glideStart(from: DockSizes, was: DockCollapsed, next: DockCollapsed): { readonly sizes: DockSizes; readonly collapsed: DockCollapsed } {
  const open = (side: DockSide): boolean => was[side] && !next[side];
  return {
    sizes: { left: open('left') ? 0 : from.left, right: open('right') ? 0 : from.right, bottom: open('bottom') ? 0 : from.bottom },
    collapsed: { left: was.left && next.left, right: was.right && next.right, bottom: was.bottom && next.bottom },
  };
}

/** The sizes a glide moves to: a dock that folds goes to 0 px, the others to their target. */
export function glideEnd(target: DockSizes, next: DockCollapsed): DockSizes {
  return { left: next.left ? 0 : target.left, right: next.right ? 0 : target.right, bottom: next.bottom ? 0 : target.bottom };
}

/** The layout after a splitter reported `change` for `side`: folded or opened, or resized. */
export function applySplit(state: { readonly sizes: DockSizes; readonly collapsed: DockCollapsed }, side: DockSide, change: DockSplitterChange): { readonly sizes: DockSizes; readonly collapsed: DockCollapsed } {
  return {
    collapsed: change.collapsed === state.collapsed[side] ? state.collapsed : { ...state.collapsed, [side]: change.collapsed },
    sizes: !change.collapsed && change.size !== state.sizes[side] ? { ...state.sizes, [side]: change.size } : state.sizes,
  };
}
