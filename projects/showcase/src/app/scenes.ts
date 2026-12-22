import type { Type } from '@angular/core';
import { loadDemos } from './data/demos';
import { BASICS } from './basics';
import { RECIPES } from './recipes';
import { TILES } from './tiles';

/** A component posed in the kind of place it is made for, with content that could be real. */
export interface Scene {
  /** The width it is shown at in the catalogue, in px. */
  readonly width: number;
  /** About how high it is, so the page does not jump when it loads. */
  readonly height: number;
  /** The height its stage needs for what opens from it: a list, a dialog. */
  readonly room?: number;
  /** It is a whole page: it gets its frame from edge to edge. */
  readonly page?: boolean;
  load(): Promise<Type<unknown> | undefined>;
}

/** The posed components by name. A file in `scenes/` holds each one and is also the code shown for it. */
export const SCENES: Readonly<Record<string, Scene>> = {
  ...BASICS,
  sparkline: { width: 440, height: 172, load: async () => (await import('./scenes/sparkline')).SparklineScene },
  'progress-ring': { width: 300, height: 172, load: async () => (await import('./scenes/progress-ring')).ProgressRingScene },
  'level-meter': { width: 240, height: 120, load: async () => (await import('./scenes/level-meter')).LevelMeterScene },
  'bullet-meter': { width: 300, height: 140, load: async () => (await import('./scenes/bullet-meter')).BulletMeterScene },
  'name-color': { width: 240, height: 160, load: async () => (await import('./scenes/name-color')).NameColorScene },
  'qr-code': { width: 330, height: 130, load: async () => (await import('./scenes/qr-code')).QrCodeScene },
  kpi: { width: 520, height: 160, load: async () => (await import('./scenes/kpi')).KpiScene },
  'threshold-bars': { width: 460, height: 110, load: async () => (await import('./scenes/threshold-bars')).ThresholdBarsScene },
  'score-breakdown': { width: 480, height: 110, load: async () => (await import('./scenes/score-breakdown')).ScoreBreakdownScene },
  'stop-list': { width: 260, height: 160, load: async () => (await import('./scenes/stop-list')).StopListScene },
  'stage-progress': { width: 560, height: 120, load: async () => (await import('./scenes/stage-progress')).StageProgressScene },
  'status-matrix': { width: 640, height: 250, load: async () => (await import('./scenes/status-matrix')).StatusMatrixScene },
  'activity-calendar': { width: 320, height: 270, load: async () => (await import('./scenes/activity-calendar')).ActivityCalendarScene },
  'property-list': { width: 380, height: 300, load: async () => (await import('./scenes/property-list')).PropertyListScene },
  'depth-ladder': { width: 360, height: 280, load: async () => (await import('./scenes/depth-ladder')).DepthLadderScene },
  'milestone-rail': { width: 760, height: 330, load: async () => (await import('./scenes/milestone-rail')).MilestoneRailScene },
  pivot: { width: 600, height: 230, load: async () => (await import('./scenes/pivot')).PivotScene },
  tree: { width: 300, height: 300, load: async () => (await import('./scenes/tree')).TreeScene },
  'json-tree': { width: 440, height: 300, load: async () => (await import('./scenes/json-tree')).JsonTreeScene },
  diff: { width: 820, height: 270, load: async () => (await import('./scenes/diff')).DiffScene },
  'hex-view': { width: 620, height: 200, load: async () => (await import('./scenes/hex-view')).HexViewScene },
  'force-graph': { width: 900, height: 400, load: async () => (await import('./scenes/force-graph')).ForceGraphScene },
  'log-viewer': { width: 1080, height: 460, load: async () => (await import('./scenes/log-viewer')).LogViewerScene },
  calendar: { width: 1160, height: 640, load: async () => (await import('./scenes/calendar')).CalendarScene },
};

/** What the catalogue shows of a component: its scene, or else the first example of its docs. */
export const sceneOf = (name: string): Scene => SCENES[name] ?? recipeScene(name) ?? { width: TILES[name]?.[0] ?? 480, height: TILES[name]?.[1] ?? 200, load: () => firstDemo(name) };

/** A recipe is a whole page, so it fills its frame. */
function recipeScene(name: string): Scene | undefined {
  const recipe = RECIPES.find(({ id }) => `recipe-${id}` === name);
  return recipe && { width: 1200, height: 640, page: true, load: recipe.load };
}

async function firstDemo(name: string): Promise<Type<unknown>> {
  const [demo] = (await loadDemos(name)).values();
  if (!demo) throw new Error(`No example of ${name}`);
  return demo;
}
