// Copies one component of the extension kit into your own code, under your own name, to change it
// freely: for when its inputs, slots and tokens are not enough.
//
//   npm run ext:eject -- calendar src/app/shared            → src/app/shared/calendar, <app-calendar>
//   npm run ext:eject -- calendar src/app/shared --prefix my
//
// The component, its model, style and tokens are copied; what it uses from other entries
// (`optimus-ext/scheduler`) stays an import, so you keep getting fixes there. Its selector,
// classes, CSS classes and token set get the prefix, so the copy and the original can be on one page.
// Its translation keys stay the same: the words are already translated.
//
// An example page (`projects/optimus-ext/templates/`) is copied with the folder of its name, if it has one:
//
//   npm run ext:eject -- code-review-page src/app/features/reviews
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'projects/optimus-ext/src');
const LEFT_OUT = /(\.test\.ts|FEATURE-REQUEST\.md|ng-package\.json|__screenshots__)$/;

const pascal = (name) => name.replace(/(^|-)(\w)/g, (_, __, letter) => letter.toUpperCase());
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The component's own names in `text` with `prefix`; names of other entries and translation keys are left alone. */
export function renamed(text, name, prefix, entries) {
  const imported = new Set([...text.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s+from\s+'optimus-ext\/[^']+'/g)].flatMap(([, names]) => names.split(',').map((one) => one.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop())));
  const longer = entries.filter((entry) => entry.startsWith(`${name}-`));
  const kept = [];
  const keep = (part) => `\u0000${kept.push(part) - 1}\u0000`;
  let out = text
    .replace(/export const \w+_TRANSLATION_KEYS = \{[\s\S]*?\}( as const)?;/g, keep)
    .replace(/(?<![\w/-])optimus-ext\/[\w-]+/g, keep);
  for (const entry of longer) out = out.replace(new RegExp(`\\box-${escape(entry)}(?![a-z0-9])`, 'g'), keep);
  const P = pascal(prefix);
  out = out
    .replace(new RegExp(`\\box-${escape(name)}(?![a-z0-9])`, 'g'), `${prefix}-${name}`)
    .replace(new RegExp(`\\b(\\$pc)?Ox${pascal(name)}(?![a-z0-9])\\w*`, 'g'), (word) => (imported.has(word) ? word : word.replace('Ox', P)))
    .replace(new RegExp(`\\$pcOx${pascal(name)}(?![a-z0-9])`, 'g'), `$pc${P}${pascal(name)}`)
    .replace(new RegExp(`\\box${pascal(name)}(?![a-z0-9])`, 'g'), `${prefix}${pascal(name)}`)
    .replace(new RegExp(`\\box${name.replaceAll('-', '')}(?![a-z0-9])`, 'g'), `${prefix}${name.replaceAll('-', '')}`);
  // Kept parts may hold kept parts: a translation block is taken first.
  while (/\u0000\d+\u0000/.test(out)) out = out.replace(/\u0000(\d+)\u0000/g, (_, index) => kept[Number(index)]);
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--prefix');
  const prefix = at === -1 ? 'app' : args.splice(at, 2)[1];
  const [name, target] = args;
  const entries = readdirSync(source, { withFileTypes: true }).filter((entry) => entry.isDirectory() && existsSync(join(source, entry.name, 'public-api.ts'))).map((entry) => entry.name);
  const stop = (why) => {
    console.error(`[ext:eject] ${why}\n  npm run ext:eject -- <component> <folder> [--prefix app]`);
    process.exit(1);
  };
  if (!name || !target) stop('Say which component, and the folder to copy it to.');
  const page = join(root, 'projects/optimus-ext/templates', `${name.replace(/-page$/, '')}.ts`);
  if (name.endsWith('-page') && existsSync(page)) {
    const copy = join(resolve(root, target), `${name}.ts`);
    if (existsSync(copy)) stop(`${relative(root, copy)} is already there; nothing was written.`);
    const parts = page.replace(/\.ts$/, '');
    const folder = join(dirname(copy), basename(parts));
    if (existsSync(parts) && existsSync(folder)) stop(`${relative(root, folder)} is already there; nothing was written.`);
    mkdirSync(dirname(copy), { recursive: true });
    if (existsSync(parts)) cpSync(parts, folder, { recursive: true });
    writeFileSync(copy, readFileSync(page, 'utf8').replaceAll(`ox-${name}`, `${prefix}-${name}`));
    console.log(`[ext:eject] ${relative(root, copy)}: use <${prefix}-${name}>, and put your own data in.`);
    return;
  }
  if (!entries.includes(name)) stop(`There is no "${name}". Close to it: ${entries.filter((entry) => entry.includes(name) || name.includes(entry)).join(', ') || 'nothing; see projects/optimus-ext/src/docs/llms.txt'}.`);
  if (!/^[a-z][a-z0-9]*$/.test(prefix ?? '') || prefix === 'ox') stop('The prefix is lower-case letters and digits, and not "ox".');
  const folder = join(resolve(root, target), name);
  if (existsSync(folder)) stop(`${relative(root, folder)} is already there; nothing was written.`);

  mkdirSync(folder, { recursive: true });
  cpSync(join(source, name), folder, { recursive: true, filter: (path) => !LEFT_OUT.test(path) });
  const files = readdirSync(folder, { recursive: true }).filter((file) => file.endsWith('.ts'));
  for (const file of files) {
    const path = join(folder, file);
    let text = renamed(readFileSync(path, 'utf8'), name, prefix, entries);
    if (file === 'public-api.ts') text = text.replace(/^\/\*\*[\s\S]*?\*\/\n/, `/** A copy of \`optimus-ext/${name}\`, ours to change (\`npm run ext:eject\`). */\n`);
    writeFileSync(path, text);
  }
  const uses = [...new Set(files.flatMap((file) => [...readFileSync(join(folder, file), 'utf8').matchAll(/from '((?:@|optimus-ext\/)[^']+)'/g)].map(([, from]) => from)))].filter((from) => !from.startsWith('@angular/')).sort();
  console.log(`[ext:eject] ${files.length} files in ${relative(root, folder)}; use <${prefix}-${name}> from './${name}/public-api'.`);
  console.log(`  It imports: ${uses.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
