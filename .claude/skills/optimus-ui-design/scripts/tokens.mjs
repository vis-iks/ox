#!/usr/bin/env node
// Prints what Optimus's own presets say, to copy a token from instead of making one up.
//   node tokens.mjs timeline badge        these components in all four presets (Aura whole, the others where they differ)
//   node tokens.mjs --semantic list       a part of the semantic tokens (or all of them)
//   node tokens.mjs --css timeline        a component's base CSS
//   node tokens.mjs                       the names of all components
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../node_modules/@openng');
const names = process.argv.slice(2);
const load = async (preset) => (await import(pathToFileURL(join(root, `optimus-ui-themes/dist/${preset}/index.mjs`)))).default;
const flat = (value, path = '', out = {}) => {
  if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) flat(inner, path ? `${path}.${key}` : key, out);
  else out[path] = value;
  return out;
};

if (names[0] === '--css') {
  for (const name of names.slice(1)) console.log(readFileSync(join(root, `optimus-ui-styles/dist/${name}/index.mjs`), 'utf8').replace(/^const style=`|`;export[\s\S]*$/g, ''));
} else {
  const presets = Object.fromEntries(await Promise.all(['aura', 'lara', 'nora', 'material'].map(async (name) => [name, await load(name)])));
  const print = (title, pick) => {
    console.log(`\n# ${title}`);
    const aura = flat(pick(presets.aura));
    for (const [path, value] of Object.entries(aura)) console.log(`${path}: ${value}`);
    for (const name of ['lara', 'nora', 'material']) {
      const other = Object.entries(flat(pick(presets[name]))).filter(([path, value]) => aura[path] !== value && path !== 'css');
      if (other.length) console.log(`  -- ${name}\n${other.map(([path, value]) => `  ${path}: ${value}`).join('\n')}`);
    }
  };
  if (names[0] === '--semantic') print(names[1] ?? 'semantic', ({ semantic }) => (names[1] ? { [names[1]]: semantic[names[1]] ?? {}, light: semantic.colorScheme.light[names[1]] ?? {}, dark: semantic.colorScheme.dark[names[1]] ?? {} } : semantic));
  else if (!names.length) console.log(Object.keys(presets.aura.components).join(' '));
  else for (const name of names) presets.aura.components[name] ? print(name, ({ components }) => components[name]) : console.log(`${name}: no such component`);
}
