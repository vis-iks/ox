#!/usr/bin/env node
// Lists where a component's look leaves Optimus's. `--optimus` runs the CSS rules on Optimus's own base CSS:
// a rule that finds much there is a wrong rule. (The editor is left out, its CSS is Quill's.)
//   node audit.mjs                 all components, worst first
//   node audit.mjs kanban tree     each finding of these
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const src = join(root, 'projects/optimus-ext/src');
const base = join(root, 'node_modules/@openng/optimus-ui-styles/dist');

/** Per line of the CSS (`css`) or the tokens (`tokens`): a finding, or nothing. */
const RULES = {
  uppercase: { css: (line) => /text-transform:\s*uppercase/.test(line), say: 'sentence case, weight 600 or the muted colour instead' },
  'letter-spacing': { css: (line) => /letter-spacing:\s*(?!0\b|normal|inherit|dt\()/.test(line), say: 'leave the spacing of the font' },
  'tiny-text': { css: tiny(/font-size:\s*([\d.]+)rem/g), tokens: tiny(/fontSize: '([\d.]+)rem'|font: \{ size: '([\d.]+)rem'/g), say: 'nothing under 0.75rem; 0.875rem for secondary text' },
  'focus-ring': { css: (line) => /outline:\s*[\d.]+px solid/.test(line) && /focus/i.test(line), say: 'the four parts of `focus.ring` plus its shadow' },
  radius: { css: (line) => [...line.matchAll(/border-radius:\s*([^;}]+)/g)].some(([, value]) => /^[\d.]+(px|rem)/.test(value) && !/^0(px|rem)?$/.test(value)), say: '`{content.border.radius}` or `{border.radius.…}` through a token' },
  'raw-colour': { css: (line) => /(?:^|[\s:(,])(#[0-9a-f]{3,8}\b|rgba?\(|hsla?\()/i.test(line), say: 'a token' },
  severity: { tokens: (line) => /\{(amber|yellow|blue)\.\d+\}/.test(line), say: 'green, sky, orange and red, as Badge, Tag and Button' },
};
function tiny(pattern) {
  return (line) => [...line.matchAll(pattern)].some((match) => Number(match[1] ?? match[2]) < 0.75);
}

function check(css, tokens) {
  const found = [];
  const run = (text, kind) =>
    text.split('\n').forEach((line, index) => {
      for (const [rule, own] of Object.entries(RULES)) if (own[kind]?.(line)) found.push({ rule, kind, line: index + 1, text: line.trim() });
    });
  run(css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, '')), 'css');
  run(tokens, 'tokens');
  if (/\{highlight\.background\}/.test(tokens) && !/\{highlight\.color\}/.test(tokens)) found.push({ rule: 'highlight-pair', kind: 'tokens', line: 0, text: '`{highlight.background}` without `{highlight.color}`: in Nora the first is a solid primary' });
  return found;
}

const args = process.argv.slice(2);
const read = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : '');
if (args[0] === '--optimus') {
  for (const name of readdirSync(base).filter((one) => one !== 'editor')) for (const { rule, line, text } of check(read(join(base, name, 'index.mjs')), '')) console.log(`${name}:${line} ${rule}  ${text}`);
} else {
  // An entry can hold more than one component, each with a style and tokens of its own.
  const entries = args.length ? args : readdirSync(src, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
  const all = entries.flatMap((entry) =>
    (existsSync(join(src, entry)) ? readdirSync(join(src, entry)) : [])
      .filter((file) => file.endsWith('-style.ts'))
      .map((file) => file.replace('-style.ts', ''))
      .map((name) => ({ name, found: check(read(join(src, entry, `${name}-style.ts`)), read(join(src, entry, `${name}-tokens.ts`))) })),
  );
  if (args.length) {
    for (const { name, found } of all) {
      console.log(`${name}: ${found.length || 'nothing found'}`);
      for (const { rule, kind, line, text } of found) console.log(`  ${name}-${kind === 'css' ? 'style' : 'tokens'}.ts:${line} ${rule}${RULES[rule] ? ` (${RULES[rule].say})` : ''}\n    ${text.slice(0, 160)}`);
    }
  } else {
    const rules = {};
    for (const { name, found } of all.sort((a, b) => b.found.length - a.found.length)) {
      if (found.length) console.log(`${String(found.length).padStart(3)}  ${name}  ${[...new Set(found.map(({ rule }) => rule))].join(', ')}`);
      for (const rule of new Set(found.map((one) => one.rule))) rules[rule] = (rules[rule] ?? 0) + 1;
    }
    console.log(`\n${all.filter(({ found }) => !found.length).length} of ${all.length} have nothing. Components per rule: ${Object.entries(rules).map(([rule, count]) => `${rule} ${count}`).join(', ')}`);
  }
}
