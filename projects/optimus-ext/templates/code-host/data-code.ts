import { filesAt, shaOf } from './git';
import type { Branch, Commit, Release } from './model';

/** A change to a file: all of its text, a few replacements, or `null` to take it away. */
type Edit = string | null | readonly (readonly [string, string])[];
export const hoursAgo = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString();

const log = new Map<string, Commit>();
const heads = new Map<string, string>();

function commit(branch: string, author: string, hours: number, message: string, edits: Readonly<Record<string, Edit>>, more: { readonly body?: string; readonly from?: string; readonly merges?: string } = {}): string {
  const parent = heads.get(branch) ?? heads.get(more.from ?? '');
  const files = parent ? filesAt(log, parent) : new Map<string, string>();
  const changes: Record<string, string | null> = {};
  for (const [path, edit] of Object.entries(edits)) changes[path] = edit === null || typeof edit === 'string' ? edit : edit.reduce((text, [from, to]) => text.replace(from, to), files.get(path) ?? '');
  if (more.merges) for (const [path, text] of filesAt(log, heads.get(more.merges)!)) if (files.get(path) !== text) changes[path] = text;
  const parents = [parent, more.merges && heads.get(more.merges)].filter((sha): sha is string => !!sha);
  const sha = shaOf(`${branch}${author}${hours}${message}`);
  log.set(sha, { sha, parents, author, at: hoursAgo(hours), message, body: more.body, changes });
  heads.set(branch, sha);
  return sha;
}

const readme = `# Town map

A map of your town with places, routes and a search box, in one small package.

## Start

\`\`\`
npm install town-map
\`\`\`

Put a map on the page, pass it your places, and it does the rest:

\`\`\`
import { TownMap } from 'town-map';

const map = new TownMap('#map', { center: [4.9, 52.37], zoom: 13 });
map.add({ name: 'City museum', at: [4.89, 52.36], color: 'teal' });
\`\`\`

It works by keyboard, on a phone and in the dark.

## What is in it

- **Places** with a colour, an icon and a text
- **Search** that forgives a typo
- **Routes** with every step in words
- A **panel** at the side that folds away

## Help

Read [Start here](docs/start.md) first, and [Your own tiles](docs/tiles.md) for another background.
Want to add something? [Helping out](CONTRIBUTING.md) says how.
`;

commit('main', 'robin', 2600, 'A map on the page', {
  'README.md': '# Town map\n\nA map of your town.\n',
  LICENSE: 'MIT License\n\nCopyright (c) the people who made Town map\n\nPermission is hereby granted, free of charge, to any person obtaining a copy\nof this software, to deal in it without restriction.\n',
  'package.json': '{\n  "name": "town-map",\n  "version": "1.0.0",\n  "license": "MIT",\n  "type": "module",\n  "main": "dist/index.js",\n  "scripts": {\n    "build": "tsc",\n    "test": "vitest run"\n  }\n}\n',
  'src/index.ts': "export { TownMap } from './map';\nexport type { MapOptions, Place } from './map';\n",
  'src/map.ts': `import { Camera } from './camera';

export interface Place {
  readonly name: string;
  readonly at: [number, number];
  readonly color: string;
}

export interface MapOptions {
  readonly center: [number, number];
  readonly zoom: number;
}

export class TownMap {
  readonly camera: Camera;
  private readonly places: Place[] = [];

  constructor(target: string, options: MapOptions) {
    this.camera = new Camera(options);
    document.querySelector(target)!.append(this.camera.element);
  }

  add(place: Place): void {
    this.places.push(place);
    this.draw();
  }

  private draw(): void {
    this.camera.paint(this.places);
  }
}
`,
  'src/camera.ts': `import type { MapOptions, Place } from './map';

/** Where you look, and how close. */
export class Camera {
  readonly element = document.createElement('canvas');
  private center: [number, number];
  private zoom: number;

  constructor(options: MapOptions) {
    this.center = options.center;
    this.zoom = options.zoom;
  }

  /** Moves there, without a jump. */
  flyTo(center: [number, number], zoom = this.zoom): void {
    this.center = center;
    this.zoom = zoom;
    this.paint([]);
  }

  paint(places: readonly Place[]): void {
    const context = this.element.getContext('2d')!;
    context.clearRect(0, 0, this.element.width, this.element.height);
    for (const place of places) context.fillText(place.name, ...this.toScreen(place.at));
  }

  private toScreen([lon, lat]: [number, number]): [number, number] {
    const scale = 2 ** this.zoom;
    return [(lon - this.center[0]) * scale, (this.center[1] - lat) * scale];
  }
}
`,
});
commit('main', 'bo', 2450, 'Run the tests on every change', {
  'ci/checks.yml': 'name: Checks\n\non: [push, pull request]\n\njobs:\n  build:\n    steps:\n      - run: npm ci\n      - run: npm run build\n  unit:\n    steps:\n      - run: npm ci\n      - run: npm test\n',
  'tests/map.test.ts': "import { TownMap } from '../src';\n\ndescribe('TownMap', () => {\n  it('puts a canvas on the page', () => {\n    document.body.innerHTML = '<div id=\"map\"></div>';\n    new TownMap('#map', { center: [4.9, 52.37], zoom: 13 });\n    expect(document.querySelector('canvas')).not.toBeNull();\n  });\n});\n",
});
commit('main', 'mei', 2100, 'Search for a place by its name', {
  'src/search/index.ts': `import type { Place } from '../map';
import { matches } from './match';

/** The places that fit what was typed, the best first. */
export function search(places: readonly Place[], query: string): readonly Place[] {
  const words = query.trim().toLowerCase();
  if (!words) return places;
  return places.filter((place) => matches(place.name.toLowerCase(), words));
}
`,
  'src/search/match.ts': "/** Whether a name has every word that was typed. */\nexport function matches(name: string, query: string): boolean {\n  return query.split(' ').every((word) => name.includes(word));\n}\n",
  'tests/search.test.ts': "import { search } from '../src/search';\n\nconst places = [{ name: 'City museum', at: [0, 0], color: 'teal' }];\n\nit('finds a place by a part of its name', () => {\n  expect(search(places, 'mus')).toHaveLength(1);\n});\n",
});
commit('main', 'mei', 2010, 'Test the search with two words', { 'tests/search.test.ts': [["  expect(search(places, 'mus')).toHaveLength(1);\n", "  expect(search(places, 'mus')).toHaveLength(1);\n  expect(search(places, 'mus city')).toHaveLength(1);\n"]] });
commit('main', 'ada', 1900, 'A panel at the side for the list', {
  'src/panel.ts': `import { search } from './search';
import type { Place } from './map';

/** The panel beside the map: a search box and the places it finds. */
export class Panel {
  readonly element = document.createElement('aside');
  private query = '';

  constructor(private readonly places: () => readonly Place[]) {
    this.element.className = 'panel';
    this.render();
  }

  find(query: string): void {
    this.query = query;
    this.render();
  }

  render(): void {
    this.element.replaceChildren(box(this.query), list(search(this.places(), this.query)));
  }
}

function box(value: string): HTMLElement {
  const input = document.createElement('input');
  input.type = 'search';
  input.value = value;
  return input;
}

function list(places: readonly Place[]): HTMLElement {
  const element = document.createElement('ul');
  element.append(...places.map((place) => Object.assign(document.createElement('li'), { textContent: place.name })));
  return element;
}
`,
  'src/panel.css': '.panel {\n  overflow: auto;\n  width: 20rem;\n  padding: 1rem;\n}\n\n.panel input {\n  width: 100%;\n}\n\n.panel li {\n  padding: 0.5rem 0;\n}\n',
  'src/map.ts': [["import { Camera } from './camera';\n", "import { Camera } from './camera';\nimport { Panel } from './panel';\n"], ['  readonly camera: Camera;\n', '  readonly camera: Camera;\n  readonly panel = new Panel(() => this.places);\n'], ['    this.draw();\n', '    this.draw();\n    this.panel.render();\n']],
});
commit('main', 'robin', 1620, 'Zoom with the wheel', { 'src/camera.ts': [["    this.zoom = options.zoom;\n", "    this.zoom = options.zoom;\n    this.element.addEventListener('wheel', (event) => this.flyTo(this.center, this.zoom - event.deltaY / 200));\n"]] });
commit('main', 'robin', 1500, 'Release 1.0.0', { 'CHANGELOG.md': '# Changes\n\n## 1.0.0\n\n- A map with places, a panel and a search box\n' });
const v1 = heads.get('main')!;
commit('main', 'noor', 1300, 'Draw markers on a canvas', {
  'src/markers.ts': `/** A round marker in a colour, as a picture the camera can put down. */
export function marker(color: string): ImageData {
  return draw(color);
}

function draw(color: string): ImageData {
  const canvas = new OffscreenCanvas(24, 24);
  const context = canvas.getContext('2d')!;
  context.fillStyle = color;
  context.arc(12, 12, 10, 0, Math.PI * 2);
  context.fill();
  return context.getImageData(0, 0, 24, 24);
}
`,
  'src/camera.ts': [["import type { MapOptions, Place } from './map';\n", "import type { MapOptions, Place } from './map';\nimport { marker } from './markers';\n"], ['    for (const place of places) context.fillText(place.name, ...this.toScreen(place.at));', '    for (const place of places) context.putImageData(marker(place.color), ...this.toScreen(place.at));']],
});
commit('main', 'jules', 1180, 'A page to start with', { 'docs/start.md': '# Start here\n\nInstall the package and put a map on the page.\n\n1. Run `npm install town-map`\n2. Make an element with a height\n3. Pass its selector to `TownMap`\n\n> The map takes the size of the element, so an element without a height shows nothing.\n', 'examples/basic.html': '<!doctype html>\n<div id="map" style="height: 30rem"></div>\n<script type="module">\n  import { TownMap } from "town-map";\n  // Amsterdam, close enough to read the streets.\n  new TownMap("#map", { center: [4.9, 52.37], zoom: 13 });\n</script>\n' });
commit('main', 'bo', 1050, 'Say in the log which test failed', { 'ci/checks.yml': [['      - run: npm test\n', '      - run: npm test -- --reporter=verbose\n']] });
commit('zoom-buttons', 'noor', 1010, 'Two buttons to zoom', { 'src/buttons.ts': "/** Plus and minus, for people without a wheel. */\nexport function buttons(zoom: (step: number) => void): HTMLElement {\n  const element = document.createElement('div');\n  for (const step of [1, -1]) {\n    const button = document.createElement('button');\n    button.textContent = step > 0 ? '+' : '-';\n    button.onclick = () => zoom(step);\n    element.append(button);\n  }\n  return element;\n}\n" }, { from: 'main' });
commit('main', 'mei', 900, 'Forgive one wrong letter in the search', {
  'src/search/match.ts': `/** Whether a name has every word that was typed, give or take one letter. */
export function matches(name: string, query: string): boolean {
  return query.split(' ').every((word) => name.includes(word) || name.split(' ').some((own) => distance(own, word) < 2));
}

/** How many letters to change to make one word of the other. */
export function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
`,
  'tests/search.test.ts': [['  expect(search(places, \'mus\')).toHaveLength(1);\n});\n', "  expect(search(places, 'mus')).toHaveLength(1);\n});\n\nit('forgives one wrong letter', () => {\n  expect(search(places, 'musuem')).toHaveLength(0);\n  expect(search(places, 'musem')).toHaveLength(1);\n});\n"]],
});
commit('main', 'iris', 820, 'Say how many places there are, for a screen reader', { 'src/panel.ts': [["  element.append(...places.map(", "  element.setAttribute('aria-label', `${places.length} places`);\n  element.append(...places.map("]] });
commit('try-3d', 'noor', 700, 'Try buildings with a height', { 'src/buildings.ts': "/** A first try: the outline of a building, pulled up. */\nexport function raise(outline: readonly [number, number][], height: number): number {\n  return outline.length * height;\n}\n" }, { from: 'main' });
commit('main', 'mei', 640, 'Routes with a line and steps', {
  'src/route/line.ts': "export interface Route {\n  readonly path: readonly [number, number][];\n  readonly meters: number;\n}\n\n/** Draws a route over the map, with a light edge so it stands out. */\nexport function paintRoute(context: CanvasRenderingContext2D, route: Route, color = '#0ea5e9'): void {\n  for (const [style, width] of [['#ffffff', 8], [color, 5]] as const) {\n    context.strokeStyle = style;\n    context.lineWidth = width;\n    context.beginPath();\n    route.path.forEach(([x, y]) => context.lineTo(x, y));\n    context.stroke();\n  }\n}\n",
  'src/route/steps.ts': "export interface Step {\n  readonly turn: 'left' | 'right' | 'straight';\n  readonly street: string;\n  readonly meters: number;\n}\n\n/** A step in words: `Left into Canal Street, 200 m`. */\nexport function inWords({ turn, street, meters }: Step): string {\n  const way = { left: 'Left into', right: 'Right into', straight: 'Go on along' }[turn];\n  return `${way} ${street}, ${meters} m`;\n}\n",
  'tests/route.test.ts': "import { inWords } from '../src/route/steps';\n\nit('says a step in words', () => {\n  expect(inWords({ turn: 'left', street: 'Canal Street', meters: 200 })).toBe('Left into Canal Street, 200 m');\n});\n",
  'src/index.ts': [["export { TownMap } from './map';\n", "export { TownMap } from './map';\nexport { inWords } from './route/steps';\n"]],
});
commit('main', 'jules', 560, 'An example with a route', { 'examples/route.html': '<!doctype html>\n<div id="map" style="height: 30rem"></div>\n<script type="module">\n  import { TownMap } from "town-map";\n  const map = new TownMap("#map", { center: [4.9, 52.37], zoom: 14 });\n  map.add({ name: "City museum", at: [4.89, 52.36], color: "teal" });\n  map.add({ name: "Canal garden", at: [4.9, 52.37], color: "green" });\n</script>\n' });
commit('main', 'ada', 470, 'Colours for light and dark (#38)', { 'src/theme.ts': "/** The colours the map draws with; the page says whether it is dark. */\nexport const THEMES = {\n  light: { ground: '#f8fafc', water: '#bae6fd', street: '#ffffff', text: '#334155' },\n  dark: { ground: '#18181b', water: '#0c4a6e', street: '#3f3f46', text: '#e4e4e7' },\n} as const;\n\nexport function themeOf(element: Element): keyof typeof THEMES {\n  return getComputedStyle(element).colorScheme.includes('dark') ? 'dark' : 'light';\n}\n" });
commit('main', 'noor', 430, 'Measure how long a drawing takes', { 'tests/speed.test.ts': "import { marker } from '../src/markers';\n\nit('draws a thousand markers in a blink', () => {\n  const start = performance.now();\n  for (let i = 0; i < 1000; i++) marker('teal');\n  expect(performance.now() - start).toBeLessThan(200);\n});\n" });
commit('main', 'jules', 380, 'Say what it is in the first line', { 'README.md': readme });
commit('main', 'iris', 320, 'Give the panel a name (#41)', { 'src/panel.ts': [["    this.element.className = 'panel';\n", "    this.element.className = 'panel';\n    this.element.setAttribute('aria-label', 'Places');\n"]] });
commit('main', 'mei', 250, 'Draw the focus ring outside the search box (#43)', { 'src/panel.css': [['.panel input {\n  width: 100%;\n}\n', '.panel input {\n  width: 100%;\n}\n\n.panel input:focus {\n  outline: 2px solid var(--focus);\n  outline-offset: 1px;\n}\n']] });
commit('main', 'bo', 210, 'Check the types too', { 'ci/checks.yml': [['  unit:\n', '  types:\n    steps:\n      - run: npm ci\n      - run: npx tsc --noEmit\n  unit:\n']] });
commit('main', 'ada', 175, 'Fold the panel with a key (#46)', {
  'src/panel.ts': [["  private query = '';\n", "  private query = '';\n  private open = true;\n"], ['  render(): void {', "  /** Folds the panel away, or brings it back. */\n  toggle(): void {\n    this.open = !this.open;\n    this.element.hidden = !this.open;\n  }\n\n  render(): void {"]],
  'src/map.ts': [['    document.querySelector(target)!.append(this.camera.element);\n', "    document.querySelector(target)!.append(this.camera.element, this.panel.element);\n    addEventListener('keydown', (event) => event.key === '[' && this.panel.toggle());\n"]],
});
commit('main', 'bo', 150, 'Release 1.4.0', { 'package.json': [['"version": "1.0.0"', '"version": "1.4.0"']], 'CHANGELOG.md': [['# Changes\n', '# Changes\n\n## 1.4.0\n\n- Routes with every step in words\n- Fold the panel with [\n- Colours for light and dark\n']] });
const v14 = heads.get('main')!;
commit('main', 'bo', 149, 'Publish when there is a tag', { 'ci/release.yml': 'name: Release\n\non:\n  push:\n    tags: ["v*"]\n\njobs:\n  publish:\n    steps:\n      - run: npm ci\n      - run: npm run build\n      - run: npm publish\n' });
commit('main', 'jules', 120, 'Write down how to help', { 'CONTRIBUTING.md': '# Helping out\n\nThank you for wanting to help.\n\n1. Pick an issue, or open one to talk about your idea\n2. Make a branch and keep it small\n3. Run `npm test` before you open a pull request\n\n- [x] A test for what you fixed\n- [ ] A line in `CHANGELOG.md`\n\n> Not sure about something? Ask in the issue. Nobody minds.\n' });
commit('main', 'noor', 96, 'Only draw what is in view (#49)', { 'src/camera.ts': [['    for (const place of places) context.putImageData(marker(place.color), ...this.toScreen(place.at));', '    for (const place of places) {\n      const [x, y] = this.toScreen(place.at);\n      if (x < 0 || y < 0 || x > this.element.width || y > this.element.height) continue;\n      context.putImageData(marker(place.color), x, y);\n    }']] });
commit('main', 'jules', 60, 'Start of a page about tiles', { 'docs/tiles.md': '# Your own tiles\n\nPass the address of your tiles to `basemap`.\n' });

// What people work on: each branch starts from the main branch of that moment.
commit('marker-cache', 'noor', 52, 'Keep a marker once it is drawn', { 'src/markers.ts': [['/** A round marker in a colour, as a picture the camera can put down. */\nexport function marker(color: string): ImageData {\n  return draw(color);\n}\n', 'const drawn = new Map<string, ImageData>();\n\n/** A round marker in a colour, as a picture the camera can put down. Drawn once per colour. */\nexport function marker(color: string): ImageData {\n  if (!drawn.has(color)) drawn.set(color, draw(color));\n  return drawn.get(color)!;\n}\n']] }, { from: 'main' });
commit('marker-cache', 'noor', 28, 'Test that a colour is drawn once', { 'tests/markers.test.ts': "import { marker } from '../src/markers';\n\nit('draws a colour once', () => {\n  expect(marker('teal')).toBe(marker('teal'));\n  expect(marker('teal')).not.toBe(marker('red'));\n});\n" });
commit('panel-on-a-phone', 'ada', 54, 'The panel as a sheet at the bottom', { 'src/panel.css': [['.panel {\n  overflow: auto;\n  width: 20rem;\n  padding: 1rem;\n}\n', '.panel {\n  overflow: auto;\n  width: 20rem;\n  max-height: 100%;\n  padding: 1rem;\n}\n\n@media (max-width: 40rem) {\n  .panel {\n    inset: auto 0 0;\n    width: auto;\n    max-height: 60%;\n  }\n}\n']] }, { from: 'main' });
commit('main', 'robin', 30, 'Keep the camera when the colours change', {
  'src/camera.ts': [["  paint(places: readonly Place[]): void {", "  /** What to keep when the map is made again, after a change of colours. */\n  get state(): MapOptions {\n    return { center: this.center, zoom: this.zoom };\n  }\n\n  paint(places: readonly Place[]): void {"]],
  'src/panel.css': [['  width: 20rem;\n  padding: 1rem;\n', '  width: 22rem;\n  padding: 1rem;\n  background: var(--ground);\n']],
}, { body: 'The map was made again with the options it started with, so it jumped back.\nNow it takes the center and zoom of the moment.\n\nFixes #48' });
commit('sticky-search', 'mei', 6, 'Give the panel a head that stays', {
  'src/panel.ts': [['    this.element.replaceChildren(box(this.query), list(search(this.places(), this.query)));', '    this.element.replaceChildren(head(box(this.query)), list(search(this.places(), this.query)));'], ['function box(value: string): HTMLElement {', "/** The part that stays while the list scrolls. */\nfunction head(...parts: HTMLElement[]): HTMLElement {\n  const element = document.createElement('header');\n  element.append(...parts);\n  return element;\n}\n\nfunction box(value: string): HTMLElement {"]],
}, { from: 'main' });
commit('sticky-search', 'mei', 3, 'Let only the list scroll', { 'src/panel.css': [['.panel {\n  overflow: auto;\n', '.panel {\n  display: flex;\n  flex-direction: column;\n'], ['.panel li {', '.panel ul {\n  flex: 1;\n  overflow: auto;\n}\n\n.panel li {']], 'tests/panel.test.ts': "import { Panel } from '../src/panel';\n\nconst places = [{ name: 'City museum', at: [0, 0], color: 'teal' }];\n\nit('keeps the search in view', () => {\n  const panel = new Panel(() => places);\n  expect(panel.element.firstElementChild?.tagName).toBe('HEADER');\n});\n" });
commit('docs-tiles', 'jules', 20, 'Two examples with your own tiles', { 'docs/tiles.md': '# Your own tiles\n\nPass the address of your tiles to `basemap`:\n\n```\nnew TownMap(\'#map\', {\n  center: [4.9, 52.37],\n  zoom: 13,\n  basemap: \'https://tiles.example.org/{z}/{x}/{y}.png\',\n});\n```\n\nThe three letters are filled in for every tile: how close, and which one.\n\n## A drawing as background\n\nA museum or a park often has a drawing of its own. Cut it into tiles first.\n', 'examples/own-tiles.html': '<!doctype html>\n<div id="map" style="height: 30rem"></div>\n<script type="module">\n  import { TownMap } from "town-map";\n  new TownMap("#map", { center: [4.9, 52.37], zoom: 13, basemap: "/tiles/{z}/{x}/{y}.png" });\n</script>\n' }, { from: 'main' });
commit('route-color', 'robin', 18, 'Take the colour of the route from the theme', { 'src/route/line.ts': [["export function paintRoute(context: CanvasRenderingContext2D, route: Route, color = '#0ea5e9'): void {\n  for (const [style, width] of [['#ffffff', 8], [color, 5]] as const) {", "export function paintRoute(context: CanvasRenderingContext2D, route: Route, theme: 'light' | 'dark' = 'light'): void {\n  const colors = { light: ['#ffffff', '#0284c7'], dark: ['#18181b', '#38bdf8'] }[theme];\n  for (const [style, width] of [[colors[0], 8], [colors[1], 5]] as const) {"]] }, { from: 'main' });

export const LOG: ReadonlyMap<string, Commit> = log;
const all: readonly Branch[] = [...heads].map(([name, head]) => ({ name, head }));
export const BRANCHES = all.filter(({ name }) => name !== 'zoom-buttons');
/** Deleted, and still there to bring back. */
export const GONE = all.filter(({ name }) => name === 'zoom-buttons');
export const RELEASES: readonly Release[] = [
  { tag: 'v1.4.0', title: 'Routes and a panel that folds', sha: v14, author: 'bo', at: hoursAgo(149.5), html: '<h3>New</h3><ul><li><p>Routes with every step in words</p></li><li><p>Fold the panel with <code>[</code> (#46)</p></li><li><p>Colours for light and dark (#38)</p></li></ul><h3>Fixed</h3><ul><li><p>The search box no longer jumps when it gets the focus (#43)</p></li></ul>' },
  { tag: 'v1.0.0', title: 'The first one', sha: v1, author: 'robin', at: hoursAgo(1499), html: '<p>A map with places, a panel and a search box. Thank you for trying it all this time.</p>' },
];
/** The commit on the main branch with this message, for what is merged already. */
export const commitNamed = (message: string): Commit => [...log.values()].find((own) => own.message === message)!;
