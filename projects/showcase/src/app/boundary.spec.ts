import { describe, expect, it } from 'vitest';

/**
 * R-ext-boundary: the extension kit (`projects/optimus-ext`, `optimus-ext/<name>`) holds
 * components Optimus UI does not have yet, each one a future Optimus feature request
 * (`docs/research/optimus-extension-kit.md`). It may depend on what Optimus itself depends on —
 * Angular, the CDK, RxJS — and on Optimus UI, nothing else: never the app kit (`@starter/kit`),
 * Transloco, NgRx or the app. A static scan of the sources.
 */

const extSources = import.meta.glob('../../../optimus-ext/{src,demos,templates}/**/*.ts', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>;
const manifest = JSON.parse(
  Object.values(
    import.meta.glob('../../../optimus-ext/src/package.json', { eager: true, query: '?raw', import: 'default' }),
  )[0] as string,
) as { peerDependencies?: Record<string, string>; peerDependenciesMeta?: Record<string, { optional?: boolean }>; dependencies?: Record<string, string> };

/** Where this spec's glob keys are relative to: `projects/showcase/src/app`. */
const HERE = ['projects', 'showcase', 'src', 'app'];
const ROOT = ['projects', 'optimus-ext'];

/** The packages the extension may import: Optimus's own peers, and Optimus. */
const ALLOWED = [
  /^@angular\/(core|common|forms|cdk|platform-browser)(\/|$)/,
  /^@openng\/optimus-ui(-themes)?(\/|$)/,
  /^rxjs(\/|$)/,
  /^tslib$/,
  /^optimus-ext\/[a-z-]+$/,
];
/** The map's library, for the entries that are about a map only: `maplibre` and `map…`, as Optimus's own Chart imports `chart.js`. */
const MAP_LIBRARY = /^(maplibre-gl|geojson)$/;
const MAP_ENTRY = /^projects\/optimus-ext\/(src\/(maplibre|map|map-[a-z-]+)\/|demos\/map[a-z-]*\.ts$)/;
/** The editor's library, for the rich text field, and for example apps with more kinds of blocks or Markdown. */
const EDITOR_LIBRARY = /^@tiptap\//;
const EDITOR_ENTRY = /^projects\/optimus-ext\/(src\/rich-text|templates)\//;
/** A test may also import its runner and Angular's testing helpers. */
const ALLOWED_IN_TESTS = [/^vitest$/, /^@angular\/[a-z-]+\/testing$/];
/** What the package may list as a peer dependency. */
const PEERS = ['@angular/cdk', '@angular/common', '@angular/core', '@angular/forms', '@angular/platform-browser', '@openng/optimus-ui', '@openng/optimus-ui-themes', 'maplibre-gl', 'rxjs'];
const OPTIONAL_PEERS = /^(maplibre-gl|@tiptap\/[a-z-]+|@floating-ui\/dom)$/;

/** The imports and re-exports of a file, and what it loads later with `import()`. */
const SPECIFIERS = /(?:^(?:import|export)\s(?:[^;'"`]*?\bfrom\s+)?|\bimport\s*\(\s*)['"]([^'"]+)['"]/gm;
/** Code in a Markdown text (the example repository's README): shown, never run. */
const FENCED = /(?:\\`){3}[\s\S]*?(?:\\`){3}/g;

function specifiersOf(source: string): readonly string[] {
  return [...source.replace(FENCED, '').matchAll(SPECIFIERS)].map((match) => match[1]);
}

/** `a/b/../c` → `a/c`, as segments from the frontend root. */
function normalize(segments: readonly string[]): readonly string[] {
  const out: string[] = [];
  for (const segment of segments) {
    if (segment === '..') out.pop();
    else if (segment !== '.' && segment !== '') out.push(segment);
  }
  return out;
}

function fromRoot(globKey: string): readonly string[] {
  return normalize([...HERE, ...globKey.split('/')]);
}

function insideExtension(path: readonly string[]): boolean {
  return ROOT.every((segment, i) => path[i] === segment);
}

describe('the extension kit boundary (R-ext-boundary)', () => {
  it('scans the extension kit (sanity check)', () => {
    expect(Object.keys(extSources).some((key) => key.endsWith('/optimus-ext/src/public-api.ts'))).toBe(true);
  });

  it('imports only Angular, the CDK, RxJS and Optimus UI, and a map or editor library where it is about that', () => {
    const offenders: string[] = [];
    for (const [key, source] of Object.entries(extSources)) {
      const file = fromRoot(key);
      const allowed = key.endsWith('.test.ts') ? [...ALLOWED, ...ALLOWED_IN_TESTS] : ALLOWED;
      for (const specifier of specifiersOf(source)) {
        if (specifier.startsWith('.')) {
          const target = normalize([...file.slice(0, -1), ...specifier.split('/')]);
          if (!insideExtension(target)) offenders.push(`${file.join('/')}: ${specifier} (outside the extension kit)`);
        } else if (MAP_LIBRARY.test(specifier) && MAP_ENTRY.test(file.join('/'))) {
          continue;
        } else if (EDITOR_LIBRARY.test(specifier) && EDITOR_ENTRY.test(file.join('/'))) {
          continue;
        } else if (!allowed.some((pattern) => pattern.test(specifier))) {
          offenders.push(`${file.join('/')}: ${specifier}`);
        }
      }
    }
    expect(
      offenders,
      `R-ext-boundary: the extension kit depends only on Angular, the CDK, RxJS and Optimus UI. ` +
        `Strings come from Optimus's translation config, not Transloco; inside a component use Optimus components, not the app kit's app-* wrappers:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });

  it('its package lists only those as peer dependencies', () => {
    const extra = Object.keys(manifest.peerDependencies ?? {}).filter((name) => !PEERS.includes(name) && !OPTIONAL_PEERS.test(name));
    const deps = Object.keys(manifest.dependencies ?? {}).filter((name) => name !== 'tslib');
    expect([...extra, ...deps], 'R-ext-boundary: a dependency Optimus does not have makes the component unfit for a feature request').toEqual([]);
    const forced = Object.keys(manifest.peerDependencies ?? {}).filter((name) => OPTIONAL_PEERS.test(name) && !manifest.peerDependenciesMeta?.[name]?.optional);
    expect(forced, 'R-ext-boundary: only an app with a map installs maplibre-gl, and only one with a rich text field Tiptap').toEqual([]);
  });

  it('a component never imports its optional parts', () => {
    const entryOf = (path: readonly string[]): string | null => (path[2] === 'src' && path.length > 4 ? path[3] : null);
    const entries = new Set(Object.keys(extSources).map((key) => entryOf(fromRoot(key))).filter((name) => name !== null));
    const offenders: string[] = [];
    for (const [key, source] of Object.entries(extSources)) {
      const base = entryOf(fromRoot(key));
      if (!base || key.endsWith('.test.ts')) continue;
      for (const specifier of specifiersOf(source)) {
        const part = /^optimus-ext\/(.+)$/.exec(specifier)?.[1];
        if (part?.startsWith(`${base}-`) && entries.has(part)) offenders.push(`${fromRoot(key).join('/')}: ${specifier}`);
      }
    }
    expect(
      offenders,
      `R-ext-boundary: '<base>-<part>' is an optional part of '<base>'; importing it makes everyone download it. Take it in a template slot instead:\n${offenders.join('\n')}`,
    ).toEqual([]);
  });
});
