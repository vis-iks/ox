// GitHub Pages knows files, not routes: a link straight to `/component/kpi` would answer 404.
// This puts a copy of the page at every route of the built showcase. `404.html` catches the rest,
// such as the old `/next/...` links. Run it after `ng build showcase`.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const site = 'dist/showcase/browser';
const app = 'projects/showcase/src/app';
const page = join(site, 'index.html');
if (!existsSync(page)) throw new Error(`${page} is not there: run "npm run build" first`);

const ids = (file) => [...readFileSync(join(app, file), 'utf8').matchAll(/\bid: '([\w-]+)'/g)].map(([, id]) => id);
const kit = readdirSync('projects/optimus-ext/src').filter((name) => existsSync(join('projects/optimus-ext/src', name, 'FEATURE-REQUEST.md')));
const optimus = readdirSync(join(app, 'scenes')).filter((name) => name.startsWith('p-')).map((name) => name.replace(/\.ts$/, ''));
const recipes = [...readFileSync(join(app, 'recipes/index.ts'), 'utf8').matchAll(/(?:template\('|demo\('[\w-]+', '[\w-]+', '|\{ id: ')([\w-]+)'/g)].map(([, id]) => id);
const components = [...kit, ...optimus];

const routes = [
  '404',
  'recipes',
  'foundations',
  ...ids('purposes.ts'),
  ...components.map((name) => `component/${name}`),
  ...components.map((name) => `frame/${name}`),
  ...recipes.flatMap((id) => [`recipes/${id}`, `frame/recipe-${id}`]),
];
for (const route of routes) {
  const file = join(site, `${route}.html`);
  mkdirSync(dirname(file), { recursive: true });
  copyFileSync(page, file);
}
console.log(`[pages] ${routes.length} routes: ${kit.length} components of the kit, ${optimus.length} of Optimus UI, ${recipes.length} recipes`);
