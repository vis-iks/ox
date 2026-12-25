import { FUNCTIONS } from './language';
import { OPTIONS, panelsOf } from './make';
import type { Board, Panel, PanelKind, Section, Variable } from './model';
import { bounded, settle } from './grid';

/** A dashboard as a file, to keep it somewhere else or to bring it along. */
const FILE_KIND = 'row-seven-dashboard';
export const toFile = (board: Board): string => JSON.stringify({ kind: FILE_KIND, version: 1, dashboard: board }, null, 2);

const KINDS: readonly PanelKind[] = ['lines', 'number', 'gauge', 'bars', 'table', 'heat', 'states', 'logs', 'text', 'alerts'];
type Loose = Readonly<Record<string, unknown>>;
const isObject = (own: unknown): own is Loose => typeof own === 'object' && own !== null && !Array.isArray(own);
const text = (own: unknown, other = ''): string => (typeof own === 'string' ? own : other);
const list = (own: unknown): readonly unknown[] => (Array.isArray(own) ? own : []);
const number = (own: unknown, other: number): number => (typeof own === 'number' && Number.isFinite(own) ? own : other);

function readPanel(own: unknown, where: string, known: Set<string>): Panel | string {
  if (!isObject(own)) return `${where} is not a panel`;
  const kind = own['kind'] as PanelKind;
  if (!KINDS.includes(kind)) return `${where}: “${text(own['kind'], 'nothing')}” is not a kind of panel`;
  const spot = isObject(own['spot']) ? own['spot'] : {};
  let id = text(own['id'], where);
  while (known.has(id)) id += '-2';
  known.add(id);
  return {
    id, kind, title: text(own['title']), note: text(own['note']), source: text(own['source'], kind === 'logs' ? 'logs' : 'metrics'), html: text(own['html']), repeat: text(own['repeat']) || null,
    queries: list(own['queries']).filter(isObject).map((query, at) => ({ id: text(query['id'], String.fromCharCode(65 + at)), text: text(query['text']), name: text(query['name']), ...(query['hidden'] ? { hidden: true } : {}) })),
    options: { ...OPTIONS, ...(isObject(own['options']) ? own['options'] : {}) },
    spot: bounded({ x: number(spot['x'], 0), y: number(spot['y'], 0), w: number(spot['w'], 12), h: number(spot['h'], 8) }),
  };
}
/** Reads such a file. Gives back what is wrong with it when it is not one. */
export function fromFile(json: string): Board | string {
  let all: unknown;
  try {
    all = JSON.parse(json);
  } catch (error) {
    const at = /position (\d+)/.exec((error as Error).message)?.[1];
    return at ? `This is not JSON: it goes wrong in line ${json.slice(0, Number(at)).split('\n').length}` : 'This is not JSON';
  }
  if (!isObject(all) || all['kind'] !== FILE_KIND || !isObject(all['dashboard'])) return 'This is JSON, but not a dashboard';
  const own = all['dashboard'];
  if (!text(own['title']).trim()) return 'The dashboard has no title';
  const known = new Set<string>();
  const sections: Section[] = [];
  for (const [at, row] of list(own['sections']).entries()) {
    if (!isObject(row)) return `Row ${at + 1} is not a row`;
    const panels: Panel[] = [];
    for (const [n, one] of list(row['panels']).entries()) {
      const panel = readPanel(one, `Panel ${n + 1} of row ${at + 1}`, known);
      if (typeof panel === 'string') return panel;
      panels.push(panel);
    }
    sections.push({ id: text(row['id'], `row-${at}`), title: text(row['title']), folded: !!row['folded'], panels: settle(panels) });
  }
  const variables = list(own['variables']).filter(isObject).map((one): Variable => ({ name: text(one['name']), label: text(one['label'], text(one['name'])), kind: ['label', 'list', 'text'].includes(text(one['kind'])) ? (one['kind'] as Variable['kind']) : 'text', metric: text(one['metric']), from: text(one['from']), list: list(one['list']).map(String), many: !!one['many'], all: !!one['all'], value: list(one['value']).map(String) }));
  return {
    id: text(own['id'], 'from-file'), title: text(own['title']).trim(), note: text(own['note']), folder: text(own['folder']), tags: list(own['tags']).map(String), variables, sections,
    marks: list(own['marks']).filter((kind) => kind === 'deploy' || kind === 'incident' || kind === 'note'), from: text(own['from'], 'now-6h'), to: text(own['to'], 'now'), refresh: number(own['refresh'], 10),
  };
}
/** Variables that are asked for and are not there. */
export function missingVariables(board: Board): readonly string[] {
  const known = new Set(board.variables.map(({ name }) => name));
  const asked = panelsOf(board).flatMap(({ queries, title, repeat }) => [title, ...queries.map((own) => own.text), repeat ? `$${repeat}` : ''].flatMap((own) => [...own.matchAll(/\$\{?([a-z]\w*)/gi)].map(([, name]) => name)));
  return [...new Set(asked)].filter((name) => !known.has(name) && !Object.hasOwn(FUNCTIONS, name));
}
/** Hands a file to the browser. */
export function download(name: string, content: string, type = 'application/json'): void {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export const fileName = (title: string, end: string): string => `${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'dashboard'}.${end}`;
