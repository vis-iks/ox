import type { Board, Options, Panel, PanelKind, Query, Section, Spot } from './model';

/** Short ways to write a dashboard down, with the usual for all that is not said. */
export const OPTIONS: Options = { unit: 'short', decimals: null, min: null, max: null, base: 'none', thresholds: [], limits: 'off', draw: 'line', stack: false, legend: 'list', legendShows: [], reduce: 'last', trend: true, compare: null, words: [], overrides: [] };
export const query = (text: string, name = '', id = 'A'): Query => ({ id, text, name });
/** A, B, C… for one query after the other. */
export const queries = (...all: readonly (readonly [text: string, name?: string])[]): readonly Query[] => all.map(([text, name], at) => query(text, name, String.fromCharCode(65 + at)));
export const spot = (x: number, y: number, w: number, h: number): Spot => ({ x, y, w, h });
export type Extra = Partial<Omit<Panel, 'id' | 'kind' | 'title' | 'spot' | 'queries' | 'options'>> & { readonly options?: Partial<Options> };
export const panel = (id: string, kind: PanelKind, title: string, place: Spot, asked: readonly Query[], { options, ...more }: Extra = {}): Panel => ({
  id, kind, title, spot: place, queries: asked, note: '', source: kind === 'logs' ? 'logs' : 'metrics', repeat: null, html: '', ...more, options: { ...OPTIONS, ...options },
});
export const section = (id: string, title: string, panels: readonly Panel[], folded = false): Section => ({ id, title, folded, panels });
export const board = (id: string, title: string, folder: string, tags: readonly string[], sections: readonly Section[], more: Partial<Board> = {}): Board => ({ id, title, folder, tags, sections, note: '', variables: [], marks: ['deploy', 'incident', 'note'], from: 'now-6h', to: 'now', refresh: 10, ...more });
export const panelsOf = ({ sections }: Board): readonly Panel[] => sections.flatMap(({ panels }) => panels);
