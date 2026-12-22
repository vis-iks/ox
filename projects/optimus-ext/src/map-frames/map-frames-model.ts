import type { FramePlayerFrame } from 'optimus-ext/frame-player';

/** One picture of the loop: raster tiles for one moment. */
export interface MapFramesFrame {
  /** Tells frames apart, and names the layer on the map. */
  readonly id: string;
  /** The moment, epoch milliseconds (what `ox-frame-player` shows). */
  readonly time: number;
  /** A `{z}/{x}/{y}` URL template, or several servers with the same tiles. */
  readonly tiles: string | readonly string[];
  /** A forecast, not an observation: the player marks it. */
  readonly future?: boolean;
}

/** How opaque the frame on show is by default. */
export const FRAME_OPACITY = 0.7;

/** What the player needs of the frames: no tiles. */
export function playerFrames(frames: readonly MapFramesFrame[]): readonly FramePlayerFrame[] {
  return frames.map(({ id, time, future }) => ({ id, time, future }));
}

/** The index kept inside the frames: `0` when there are none. */
export function clampFrame(index: number, count: number): number {
  return count <= 0 ? 0 : Math.min(Math.max(Math.trunc(index) || 0, 0), count - 1);
}

/** The frame that is the latest observation (not a forecast): where a loop starts standing still. `0` for none. */
export function latestFrame(frames: readonly MapFramesFrame[]): number {
  for (let index = frames.length - 1; index >= 0; index -= 1) if (!frames[index].future) return index;
  return 0;
}

/** The id of a frame's source and layer on the map. */
export function frameLayerId(layerId: string, frameId: string): string {
  return `${layerId}-${frameId}`;
}

/** The ids drawn before that the frames no longer have: they leave the map. */
export function goneFrames(drawn: ReadonlySet<string>, frames: readonly MapFramesFrame[]): readonly string[] {
  const wanted = new Set(frames.map((frame) => frame.id));
  return [...drawn].filter((id) => !wanted.has(id));
}

/** The opacity of each frame: only the one on show is visible, the others are loaded and wait at 0. */
export function frameOpacities(frames: readonly MapFramesFrame[], index: number, opacity: number): ReadonlyMap<string, number> {
  const shown = frames[clampFrame(index, frames.length)]?.id;
  return new Map(frames.map((frame) => [frame.id, frame.id === shown ? opacity : 0]));
}
