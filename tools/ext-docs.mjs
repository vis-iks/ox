#!/usr/bin/env node
// `npm run ext:docs` — the extension kit's machine-readable docs, in the shape Optimus UI publishes
// its own (https://optimus.openng.org/llms/manifest.json, schema version 1, generated there by
// `apps/docs/scripts/build-manifest.mjs`), so a component that moves to Optimus brings its docs:
//   - `projects/optimus-ext/src/docs/manifest.json`: the single source, for tools and agents;
//   - `projects/optimus-ext/src/docs/components/<name>.md` and `docs/llms.txt`, rendered from it;
//   - `projects/optimus-ext/demos/index.ts`, every demo by name, which `src/demos.test.ts` renders.
// The docs ship in the package.
//
// What it reads, per entry point: the classes, their inputs, outputs, templates and doc comments
// (TypeScript's checker, inherited inputs included), `<Name>PassThrough`, `<Name>Classes`, the tokens
// in each `…-tokens.ts`, the translation keys, the demos in `demos/<name>.ts` and the Accessibility section
// of `FEATURE-REQUEST.md`. A missing piece is a problem it reports, not a gap in the docs.
//
// `npm run ext:docs -- --check` changes nothing and exits 1 when an output is stale (`make lint`).

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const check = process.argv.includes('--check');
const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = frontendRoot;
const extRoot = join(frontendRoot, 'projects/optimus-ext');
const src = join(extRoot, 'src');
const demosDir = join(extRoot, 'demos');
// Inside `src`, the package's root: ng-packagr only copies assets from there.
const docsDir = join(src, 'docs');
const PACKAGE = 'optimus-ext';
const SCHEMA_VERSION = 1;
const problems = [];
const problem = (entry, text) => problems.push(`${entry}: ${text}`);

// The keys of Optimus's schema version 1, and the ones we add (after the `+`). Optimus's readers
// skip keys they do not know; a key missing from both lists is a mistake here.
const KEYS = {
  manifest: 'schemaVersion package version site components guides entryPoints + optimus',
  component: 'name title description url markdown entryPoints api related sections tokens + source featureRequest',
  section: 'id label description examples',
  token: 'name variable description + default',
  entryPoint: 'name import description modules services declarations classes types cssClasses docs + functions translation imports',
  declaration: 'kind className selector exportAs standalone description deprecated inputs outputs templates methods forms contentProjection passThrough',
  input: 'name property type values default required twoWay signal transform description deprecated hostDirective',
  output: 'name payload description deprecated',
  template: 'name context description',
  passThrough: 'name type description',
  type: 'kind name description deprecated properties definition values',
  property: 'name type optional description deprecated',
  cssClass: 'class description',
  function: 'name signature description',
  text: 'key default spoken',
};

// ── Small helpers ─────────────────────────────────────────────────────────────────────────────

/** Drops what is not known, and holds the object to the schema's keys. */
function compact(kind, object) {
  const allowed = new Set(KEYS[kind].split(/[ +]+/));
  for (const key of Object.keys(object)) if (!allowed.has(key)) throw new Error(`ext-docs: '${key}' is not a key of ${kind}`);
  return Object.fromEntries(Object.entries(object).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && v.length === 0)));
}
const read = (file) => readFileSync(file, 'utf8');
const words = (name) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[-_.]/g, ' ').toLowerCase();
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const pascal = (name) => name.split('-').map(capitalize).join('');
const byName = (a, b) => a.name.localeCompare(b.name);
const withoutFences = (text) => text?.replace(/```[\s\S]*?```/g, '').replace(/\n{3,}/g, '\n\n').replace(/:\s*$/, '.').trim() || undefined;
const oneLine = (text) => text?.replace(/\s*\n\s*/g, ' ').trim();
/** The first sentence, for lists. */
const firstSentence = (text) => oneLine(withoutFences(text))?.match(/^.*?[.!?](?=\s|$)(?<!e\.g\.|i\.e\.)/)?.[0] ?? oneLine(withoutFences(text));

// ── The program ───────────────────────────────────────────────────────────────────────────────

const entryNames = readdirSync(src, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(src, d.name, 'public-api.ts')))
  .map((d) => d.name)
  .sort();
const demoFiles = existsSync(demosDir) ? readdirSync(demosDir).filter((f) => f.endsWith('.ts') && f !== 'index.ts') : [];
const program = ts.createProgram(
  entryNames.map((name) => join(src, name, 'public-api.ts')),
  {
    noEmit: true,
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
    types: [],
    paths: { [`${PACKAGE}/*`]: [join(src, '*/public-api.ts')] },
  },
);
const checker = program.getTypeChecker();
const resolved = (symbol) => (symbol && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);

function docsOf(symbol) {
  if (!symbol) return {};
  const tag = symbol.getJsDocTags(checker).find((t) => t.name === 'deprecated');
  return {
    description: ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim() || undefined,
    deprecated: tag ? ts.displayPartsToString(tag.text).trim() || true : undefined,
  };
}

function typeText(type) {
  return type && checker.typeToString(type, undefined, ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope);
}

/** The allowed values of a union of literals, without null and undefined. */
function literalValues(type) {
  if (!type) return undefined;
  const parts = (type.isUnion() ? type.types : [type]).filter((t) => !(t.flags & (ts.TypeFlags.Undefined | ts.TypeFlags.Null)));
  if (parts.length < 2 || !parts.every((t) => t.isStringLiteral() || t.isNumberLiteral())) return undefined;
  return parts.map((t) => t.value);
}

function typeArguments(type) {
  return type && type.flags & ts.TypeFlags.Object ? checker.getTypeArguments(type) : [];
}

// ── A class ───────────────────────────────────────────────────────────────────────────────────

function classChain(declaration) {
  const chain = [];
  for (let current = declaration; current; ) {
    chain.push(current);
    const heritage = current.heritageClauses?.find((h) => h.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
    current = heritage && resolved(checker.getSymbolAtLocation(heritage.expression))?.declarations?.find(ts.isClassDeclaration);
  }
  return chain;
}

/** `@Component({…})` or `@Directive({…})`: its kind and a reader for its properties. */
function decoratorOf(declaration) {
  for (const decorator of ts.getDecorators(declaration) ?? []) {
    const call = decorator.expression;
    if (!ts.isCallExpression(call)) continue;
    const name = call.expression.getText();
    if (name !== 'Component' && name !== 'Directive') continue;
    const properties = call.arguments[0]?.properties ?? [];
    return { kind: name.toLowerCase(), property: (key) => properties.find((p) => p.name?.getText() === key)?.initializer };
  }
  return null;
}

const textOf = (node) => (node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : undefined);

/** `input(…)`, `model(…)`, `output(…)` as a class member, or the like from Optimus's typings. */
function memberKind(member) {
  const init = ts.isPropertyDeclaration(member) ? member.initializer : undefined;
  if (!init || !ts.isCallExpression(init)) return null;
  const callee = init.expression.getText();
  const match = /^(input|model|output)(FromObservable)?(\.required)?$/.exec(callee);
  if (!match) return null;
  const required = !!match[3];
  const options = init.arguments[match[1] === 'output' || required ? 0 : 1];
  const option = (key) => (options && ts.isObjectLiteralExpression(options) ? options.properties.find((p) => p.name?.getText() === key) : undefined);
  const transform = option('transform');
  const transformText = transform && (ts.isPropertyAssignment(transform) ? transform.initializer.getText() : transform.name.getText());
  return {
    kind: match[1],
    required,
    name: textOf(option('alias')?.initializer) ?? member.name.getText(),
    default: required || match[1] === 'output' ? undefined : init.arguments[0]?.getText(),
    transform: transformText && (transformText.length <= 40 ? transformText : 'custom'),
  };
}

/** The inputs of a compiled class (`static ɵdir`/`ɵcmp` in Optimus's typings): `BaseComponent`'s dt, pt, unstyled. */
function compiledInputs(declaration) {
  const meta = declaration.members.find((m) => /^ɵ(cmp|dir)$/.test(m.name?.getText() ?? ''));
  const inputs = meta?.type?.typeArguments?.[3];
  if (!inputs || !ts.isTypeLiteralNode(inputs)) return [];
  return inputs.members.map((m) => {
    const property = m.name.text ?? m.name.getText();
    const get = (key) => m.type?.members?.find((x) => (x.name.text ?? x.name.getText()) === key)?.type;
    return { property, name: get('alias')?.literal?.text ?? property, required: get('required')?.literal?.kind === ts.SyntaxKind.TrueKeyword, signal: !!get('isSignal') };
  });
}

function inputType(property) {
  const type = property && checker.getTypeOfSymbol(property);
  const args = typeArguments(type);
  switch (type?.symbol?.name) {
    case 'InputSignalWithTransform':
      return args[1] && !(args[1].flags & ts.TypeFlags.Unknown) ? args[1] : args[0];
    case 'InputSignal':
    case 'ModelSignal':
      return args[0];
    default:
      return type;
  }
}

function cleanDefault(text) {
  const value = oneLine(text);
  return !value || value === 'undefined' || value === 'null' || value.length > 120 ? undefined : value;
}

/** The slots of a component: `contentChild(OxStageMarker)`, `contentChild<TemplateRef<Context>>('stop')`. */
function templatesOf(declaration, entry) {
  const templates = [];
  for (const member of declaration.members) {
    const init = ts.isPropertyDeclaration(member) ? member.initializer : undefined;
    if (!init || !ts.isCallExpression(init) || !/^contentChild(ren)?(\.required)?$/.test(init.expression.getText())) continue;
    const query = init.arguments[0];
    const own = docsOf(checker.getSymbolAtLocation(member.name)).description;
    const contextOf = (type) => {
      const context = typeArguments(type)[0];
      return context && !(context.flags & ts.TypeFlags.Any) ? typeText(context) : undefined;
    };
    if (ts.isIdentifier(query) && query.text !== 'TemplateRef') {
      const directive = resolved(checker.getSymbolAtLocation(query));
      const directiveClass = directive?.declarations?.find(ts.isClassDeclaration);
      const selector = directiveClass && textOf(decoratorOf(directiveClass)?.property('selector'));
      const attribute = selector?.match(/^ng-template\[(\w+)\]$/)?.[1];
      if (!attribute) continue;
      const template = checker.getPropertyOfType(checker.getDeclaredTypeOfSymbol(directive), 'template');
      templates.push({ name: attribute, context: contextOf(template && checker.getTypeOfSymbol(template)), description: oneLine(withoutFences(docsOf(directive).description)) });
    } else {
      const name = textOf(query) ?? '(the only template)';
      const signal = checker.getTypeAtLocation(member.name);
      const value = signal && checker.getNonNullableType(signal.getCallSignatures()[0]?.getReturnType() ?? signal);
      templates.push({ name, context: contextOf(value?.symbol?.name === 'TemplateRef' ? value : undefined), description: own });
    }
    if (!templates.at(-1).description) problem(entry, `template '${templates.at(-1).name}' has no doc comment`);
  }
  return templates.map((t) => compact('template', t));
}

/** Public methods with a doc comment: the API a page calls through a template reference. */
function describeClass(entry, symbol, declaration, decorator, interfaces) {
  const instance = checker.getDeclaredTypeOfSymbol(symbol);
  const inputs = new Map();
  const outputs = [];
  for (const cls of classChain(declaration).reverse()) {
    for (const input of compiledInputs(cls)) inputs.set(input.property, input);
    for (const member of cls.members) {
      const found = memberKind(member);
      if (!found) continue;
      const property = member.name.getText();
      if (found.kind === 'output') outputs.push({ property, name: found.name });
      else inputs.set(property, { property, signal: true, ...found });
    }
  }
  // What an Optimus class brings without a word about it (`spin` of its icons) is for Optimus to document.
  const inherited = (input) => !input.signal && !docsOf(checker.getPropertyOfType(instance, input.property)).description;
  const described = [...inputs.values()].filter((input) => !inherited(input)).map((input) => {
    const property = checker.getPropertyOfType(instance, input.property);
    const type = inputType(property);
    const docs = docsOf(property);
    if (!docs.description) problem(entry, `${symbol.name}.${input.property} has no doc comment`);
    return compact('input', {
      name: input.name,
      property: input.property === input.name ? undefined : input.property,
      type: typeText(type),
      values: literalValues(type),
      default: cleanDefault(input.default),
      required: input.required || undefined,
      twoWay: input.kind === 'model' || outputs.some((o) => o.name === `${input.name}Change`) || undefined,
      signal: input.signal || undefined,
      transform: input.transform,
      description: oneLine(withoutFences(docs.description)),
      deprecated: docs.deprecated,
    });
  });
  const className = symbol.name;
  const base = className.replace(/^Ox/, '');
  const passThrough = interfaces.get(`${base}PassThrough`);
  const parts = passThrough && checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(passThrough));
  const selector = textOf(decorator.property('selector'));
  if (!docsOf(symbol).description) problem(entry, `${className} has no doc comment`);
  const projection = decorator.kind === 'component' ? [...(textOf(decorator.property('template')) ?? '').matchAll(/<ng-content(?:\s+select="([^"]+)")?/g)].map((m) => m[1] ?? '*') : [];
  return compact('declaration', {
    kind: decorator.kind,
    className,
    selector,
    exportAs: textOf(decorator.property('exportAs')) ? [textOf(decorator.property('exportAs'))] : undefined,
    standalone: true,
    description: withoutFences(docsOf(symbol).description),
    deprecated: docsOf(symbol).deprecated,
    inputs: described.sort(byName),
    outputs: outputs
      .map((output) => {
        const property = checker.getPropertyOfType(instance, output.property);
        const docs = docsOf(property);
        if (!docs.description) problem(entry, `${symbol.name}.${output.property} has no doc comment`);
        return compact('output', { name: output.name, payload: typeText(typeArguments(property && checker.getTypeOfSymbol(property))[0]), description: oneLine(withoutFences(docs.description)), deprecated: docs.deprecated });
      })
      .sort(byName),
    templates: templatesOf(declaration, entry),
    forms: checker.getPropertyOfType(instance, 'writeValue') ? true : undefined,
    contentProjection: projection,
    passThrough: parts?.map((part) =>
      compact('passThrough', { name: part.name, type: 'Record<string, unknown>', description: oneLine(docsOf(part).description) ?? `Used to pass attributes to the ${words(part.name)}'s DOM element.` }),
    ),
  });
}

// ── Types, functions, texts ───────────────────────────────────────────────────────────────────

function describeType(symbol) {
  const declaration = symbol.declarations?.[0];
  const docs = docsOf(symbol);
  const head = { name: symbol.name, description: oneLine(withoutFences(docs.description)), deprecated: docs.deprecated };
  if (symbol.flags & ts.SymbolFlags.Interface) {
    const properties = checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol)).map((property) =>
      compact('property', {
        name: property.name,
        type: typeText(checker.getTypeOfSymbol(property)),
        optional: property.flags & ts.SymbolFlags.Optional ? true : undefined,
        description: oneLine(withoutFences(docsOf(property).description)),
      }),
    );
    return compact('type', { kind: 'interface', ...head, properties });
  }
  if (declaration && ts.isTypeAliasDeclaration(declaration)) {
    const definition = oneLine(declaration.type.getText());
    return compact('type', { kind: 'type', ...head, definition: definition.length <= 500 ? definition : undefined, values: literalValues(checker.getTypeAtLocation(declaration.type)) });
  }
  return null;
}

/** An object literal of strings (`{ a: 'x' } as const`), as a map; `null` when it is something else. */
function stringMap(node) {
  while (node && (ts.isAsExpression(node) || ts.isSatisfiesExpression(node) || ts.isParenthesizedExpression(node))) node = node.expression;
  if (!node || !ts.isObjectLiteralExpression(node)) return null;
  const map = new Map();
  for (const property of node.properties) {
    const value = ts.isPropertyAssignment(property) ? textOf(property.initializer) : undefined;
    if (value !== undefined) map.set(property.name.text ?? property.name.getText(), value);
  }
  return map;
}

/** The translation keys an entry exports (`…_TRANSLATION_KEYS`) with their English defaults (`DEFAULT_TEXTS` beside them). */
function textsOf(symbols) {
  const texts = [];
  for (const symbol of symbols) {
    const declaration = symbol.valueDeclaration;
    if (!/TRANSLATION_KEYS?$/.test(symbol.name) || !declaration || !ts.isVariableDeclaration(declaration)) continue;
    const keys = stringMap(declaration.initializer);
    const file = declaration.getSourceFile();
    let defaults = new Map();
    file.forEachChild((node) => {
      if (!ts.isVariableStatement(node)) return;
      for (const d of node.declarationList.declarations) if (/^DEFAULT_(TEXTS|ARIA|LABELS)$/.test(d.name.getText())) defaults = new Map([...defaults, ...(stringMap(d.initializer) ?? [])]);
    });
    const single = textOf(ts.isAsExpression(declaration.initializer ?? file) ? declaration.initializer.expression : declaration.initializer);
    for (const [key, value] of keys ?? (single ? [['', single]] : [])) texts.push(compact('text', { key: value, default: defaults.get(key) }));
  }
  return texts.sort((a, b) => a.key.localeCompare(b.key));
}

function enumClasses(symbol) {
  const declaration = symbol.declarations?.find(ts.isEnumDeclaration);
  return declaration.members.map((m) => compact('cssClass', { class: textOf(m.initializer), description: oneLine(docsOf(checker.getSymbolAtLocation(m.name)).description) ?? `Class name of the ${words(m.name.getText())} element` }));
}

// ── Tokens ────────────────────────────────────────────────────────────────────────────────────

/** Levels Optimus leaves out of a token's variable (`excludedKeyRegex` of its styled package). */
const SKIPPED = /^(colorscheme|light|dark|root|common|states|extend|css)$/i;

async function tokensOf(entry) {
  const files = readdirSync(join(src, entry)).filter((file) => file.endsWith('-tokens.ts'));
  // The component the entry is named after first, then the ones that go with it.
  files.sort((a, b) => Number(b === `${entry}-tokens.ts`) - Number(a === `${entry}-tokens.ts`) || a.localeCompare(b));
  const rows = [];
  for (const file of files) rows.push(...(await tokensIn(join(src, entry, file), basename(file, '-tokens.ts'))));
  return rows.length ? rows : undefined;
}

async function tokensIn(file, name) {
  const code = ts.transpileModule(read(file), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  const tokens = Object.values(await import(`data:text/javascript,${encodeURIComponent(code)}`)).find((v) => v && typeof v === 'object');
  const component = `ox${name.replaceAll('-', '')}`;
  const rows = new Map();
  const walk = (node, path) => {
    for (const [key, value] of Object.entries(node)) {
      const parts = SKIPPED.test(key) ? path : [...path, ...words(key).split(' ')];
      if (value && typeof value === 'object') walk(value, parts);
      else {
        const name = [component, ...parts].join('.');
        const group = path.length && !SKIPPED.test(key) ? path.join(' ') : 'root';
        if (!rows.has(name)) rows.set(name, compact('token', { name, variable: `--p-${name.replaceAll('.', '-')}`, description: `${capitalize(words(key))} of ${group}`, default: String(value) }));
      }
    }
  };
  walk(tokens ?? {}, []);
  return [...rows.values()];
}

// ── Demos ─────────────────────────────────────────────────────────────────────────────────────

/**
 * `demos/<entry>.ts`: one exported component per demo, in order, `<Entry><Id>Demo`, with a doc comment
 * whose first line is the title and the rest the explanation. Its example is the class with the
 * imports and the top-level helpers it uses, so each one can be pasted on its own.
 */
function demosOf(entry) {
  const file = join(demosDir, `${entry}.ts`);
  if (!existsSync(file)) {
    problem(entry, `has no demo (${relative(repoRoot, file)})`);
    return [];
  }
  const text = read(file);
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
  const names = (node, into = new Set()) => {
    if (ts.isIdentifier(node)) into.add(node.text);
    // Braces: `forEachChild` stops at the first truthy return.
    node.forEachChild((child) => {
      names(child, into);
    });
    return into;
  };
  const imports = source.statements.filter(ts.isImportDeclaration);
  const helpers = source.statements.filter((s) => !ts.isImportDeclaration(s) && !isDemo(s)).map((s) => ({ statement: s, declares: ts.isVariableStatement(s) ? s.declarationList.declarations.map((d) => d.name.getText()) : [s.name?.text] }));
  function isDemo(statement) {
    return ts.isClassDeclaration(statement) && /Demo$/.test(statement.name?.text ?? '');
  }
  const sections = [];
  for (const demo of source.statements.filter(isDemo)) {
    const used = names(demo);
    const kept = new Set();
    for (let grew = true; grew; ) {
      grew = false;
      for (const helper of helpers) {
        if (kept.has(helper) || !helper.declares.some((name) => used.has(name))) continue;
        kept.add(helper);
        names(helper.statement, used);
        grew = true;
      }
    }
    const importLines = imports.flatMap((statement) => {
      const bindings = statement.importClause?.namedBindings;
      const mine = bindings && ts.isNamedImports(bindings) ? bindings.elements.filter((e) => used.has(e.name.text)).map((e) => e.getText()) : [];
      return mine.length ? [`import ${statement.importClause.isTypeOnly ? 'type ' : ''}{ ${mine.join(', ')} } from ${statement.moduleSpecifier.getText()};`] : [];
    });
    const [title, ...rest] = ts.displayPartsToString(ts.getJSDocCommentsAndTags(demo).flatMap((d) => (typeof d.comment === 'string' ? [{ text: d.comment, kind: 'text' }] : []))).split('\n');
    if (!title) problem(entry, `${demo.name.text} needs a doc comment: its title, then what it shows`);
    const id = demo.name.text.replace(/Demo$/, '').replace(new RegExp(`^${pascal(entry)}`), '').toLowerCase() || 'basic';
    const code = text.slice(demo.modifiers?.[0]?.getStart(source) ?? demo.getStart(source), demo.end);
    sections.push(
      compact('section', {
        id,
        label: title?.replace(/\.$/, ''),
        description: oneLine(rest.join('\n')),
        examples: { typescript: [importLines.join('\n'), ...helpers.filter((h) => kept.has(h)).map((h) => h.statement.getText()), code].filter(Boolean).join('\n\n') },
      }),
    );
  }
  if (!sections.length) problem(entry, `${relative(repoRoot, file)} exports no …Demo component`);
  return sections;
}

/** The Accessibility section of the write-up, so the request and the docs say the same. */
function accessibilityOf(entry) {
  const file = join(src, entry, 'FEATURE-REQUEST.md');
  if (!existsSync(file)) {
    problem(entry, 'has no FEATURE-REQUEST.md');
    return [];
  }
  const body = read(file).match(/^## Accessibility\n+([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1]?.trim();
  if (!body) problem(entry, 'FEATURE-REQUEST.md has no Accessibility section');
  return body ? [compact('section', { id: 'accessibility', label: 'Accessibility', description: body })] : [];
}

/** The Optimus and extension entry points this one's code imports: what using it brings along. */
function importsOf(entry) {
  const found = new Set();
  for (const file of readdirSync(join(src, entry)).filter((f) => /^(?!.*\.(test|d)\.ts$).*\.ts$/.test(f))) {
    for (const m of read(join(src, entry, file)).matchAll(/^(?:import|export) (?!type)[^;]*?from '(@openng\/optimus-ui\/[^']+|optimus-ext\/[^']+)';/gm)) found.add(m[1]);
  }
  return [...found].sort();
}

// ── The manifest ──────────────────────────────────────────────────────────────────────────────

const entryPoints = [];
const components = [];
for (const entry of entryNames) {
  const module = checker.getSymbolAtLocation(program.getSourceFile(join(src, entry, 'public-api.ts')));
  const symbols = module ? checker.getExportsOfModule(module).map(resolved) : [];
  const interfaces = new Map(symbols.filter((s) => s.flags & ts.SymbolFlags.Interface).map((s) => [s.name, s]));
  const declarations = [];
  const types = [];
  const functions = [];
  const cssClasses = [];
  for (const symbol of symbols) {
    const declaration = symbol.declarations?.[0];
    if (!declaration || !declaration.getSourceFile().fileName.startsWith(join(src, entry))) continue;
    if (ts.isClassDeclaration(declaration)) {
      const decorator = decoratorOf(declaration);
      if (decorator?.property('selector')) declarations.push(describeClass(entry, symbol, declaration, decorator, interfaces));
    } else if (ts.isEnumDeclaration(declaration) && /Classes$/.test(symbol.name)) {
      cssClasses.push(...enumClasses(symbol));
    } else if (symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias)) {
      const type = /PassThrough/.test(symbol.name) ? null : describeType(symbol);
      if (type) types.push(type);
    } else if (ts.isFunctionDeclaration(declaration)) {
      const signature = checker.getTypeOfSymbol(symbol).getCallSignatures()[0];
      const description = oneLine(withoutFences(docsOf(symbol).description));
      if (!description) problem(entry, `function ${symbol.name} has no doc comment`);
      functions.push(compact('function', { name: symbol.name, signature: checker.signatureToString(signature, undefined, ts.TypeFormatFlags.NoTruncation), description }));
    }
  }
  // The component first, then what goes with it (its template directives).
  const rank = (d) => (d.className === `Ox${pascal(entry)}` ? 0 : d.selector.startsWith('ng-template') ? 2 : 1);
  declarations.sort((a, b) => rank(a) - rank(b));
  const description = firstSentence(declarations[0]?.description);
  const isPage = declarations.length > 0;
  entryPoints.push(
    compact('entryPoint', {
      name: entry,
      import: `${PACKAGE}/${entry}`,
      description,
      declarations,
      types: types.sort(byName),
      cssClasses,
      docs: isPage ? entry : undefined,
      functions: functions.sort(byName),
      translation: textsOf(symbols),
      imports: importsOf(entry),
    }),
  );
  if (!isPage) continue;
  components.push(
    compact('component', {
      name: entry,
      title: capitalize(words(entry)),
      description,
      markdown: `components/${entry}.md`,
      entryPoints: [entry],
      api: declarations.filter((d) => !d.selector.startsWith('ng-template')).map((d) => d.className),
      sections: [...demosOf(entry), ...accessibilityOf(entry)],
      tokens: await tokensOf(entry),
      source: `src/${entry}`,
      featureRequest: existsSync(join(src, entry, 'FEATURE-REQUEST.md')) ? `src/${entry}/FEATURE-REQUEST.md` : undefined,
    }),
  );
}
for (const file of demoFiles) if (!entryNames.includes(file.replace(/\.ts$/, ''))) problem(file, 'is a demo of an entry that does not exist');

const pkg = JSON.parse(read(join(src, 'package.json')));
const manifest = compact('manifest', {
  schemaVersion: SCHEMA_VERSION,
  package: PACKAGE,
  version: pkg.version,
  optimus: pkg.peerDependencies['@openng/optimus-ui'],
  components,
  entryPoints,
});

// ── Markdown, in the order of Optimus's pages ─────────────────────────────────────────────────

const code = (value) => {
  if (value === undefined || value === '') return '-';
  const text = oneLine(String(value));
  return text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``;
};
const cell = (value) => (value === undefined || value === '' ? '-' : String(value).replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' '));
const table = (headers, rows) => [`| ${headers.join(' | ')} |`, `|${headers.map(() => '---').join('|')}|`, ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`), ''];

function renderDeclaration(d) {
  const facts = [`Selector: ${code(d.selector)}`, `${capitalize(d.kind)}, standalone`];
  if (d.exportAs) facts.push(`exportAs: ${code(d.exportAs.join(', '))}`);
  if (d.forms) facts.push('works with `ngModel`, `formControl` and `formControlName`');
  const out = [`### ${d.className}`, '', facts.join(' · '), ''];
  if (d.description) out.push(d.description, '');
  if (d.inputs)
    out.push(
      '#### Inputs',
      '',
      ...table(
        ['Name', 'Type', 'Default', 'Description'],
        d.inputs.map((i) => [
          code(i.name),
          code(i.values && !/null|undefined/.test(i.type) ? i.values.map((v) => JSON.stringify(v)).join(' | ') : i.type),
          code(i.default),
          [i.description, i.required && '**Required.**', i.twoWay && `Two-way: \`[(${i.name})]\`.`, i.deprecated && '**Deprecated.**'].filter(Boolean).join(' '),
        ]),
      ),
    );
  if (d.outputs) out.push('#### Outputs', '', ...table(['Name', 'Payload', 'Description'], d.outputs.map((o) => [code(o.name), code(o.payload), o.description])));
  if (d.templates) {
    out.push('#### Templates', '', `Inside the element: \`<ng-template ${/^ox/.test(d.templates[0].name) ? d.templates[0].name : `#${d.templates[0].name}`} let-context>\`.`, '');
    out.push(...table(['Name', 'Context', 'Description'], d.templates.map((t) => [code(t.name), code(t.context), t.description])));
  }
  return out;
}

function renderPage(page) {
  const entry = entryPoints.find((e) => e.name === page.name);
  const out = [`# ${page.title}`, '', page.description ?? '', '', `<!-- Generated by \`npm run ext:docs\`. Do not edit. -->`, ''];
  out.push('## Import', '', '```typescript', `import { ${entry.declarations.map((d) => d.className).join(', ')} } from '${entry.import}';`, '```', '');
  for (const section of page.sections ?? []) {
    out.push(`## ${section.label}`, '');
    if (section.description) out.push(section.description, '');
    if (section.examples) out.push('```typescript', section.examples.typescript, '```', '');
  }
  out.push('## API', '', ...entry.declarations.flatMap(renderDeclaration));
  if (entry.functions) out.push('### Functions', '', ...table(['Name', 'Signature', 'Description'], entry.functions.map((f) => [code(f.name), code(f.signature), f.description])));
  for (const type of entry.types ?? []) {
    out.push(`### ${type.name}`, '');
    if (type.description) out.push(type.description, '');
    if (type.kind === 'type') out.push('```typescript', `type ${type.name} = ${type.definition ?? (type.values ?? []).map((v) => JSON.stringify(v)).join(' | ')};`, '```', '');
    else out.push(...table(['Name', 'Type', 'Description'], (type.properties ?? []).map((p) => [code(p.name + (p.optional ? '?' : '')), code(p.type), p.description])));
  }
  if (entry.translation) out.push('## Translation', '', "Keys of Optimus's `translation` (`aria.` ones under `translation.aria`).", '', ...table(['Key', 'Default'], entry.translation.map((t) => [code(t.key), t.default])));
  const through = entry.declarations.filter((d) => d.passThrough);
  if (through.length) out.push('## Pass Through Options', '');
  for (const d of through) {
    if (through.length > 1) out.push(`### ${d.className}`, '');
    out.push(...table(['Name', 'Type', 'Description'], d.passThrough.map((p) => [code(p.name), code(p.type), p.description])));
  }
  if (entry.cssClasses || page.tokens) out.push('## Theming', '');
  if (entry.cssClasses) out.push('### CSS Classes', '', ...table(['Class', 'Description'], entry.cssClasses.map((c) => [code(c.class), c.description])));
  if (page.tokens) out.push('### Design Tokens', '', ...table(['Token', 'CSS Variable', 'Default', 'Description'], page.tokens.map((t) => [code(t.name), code(t.variable), code(t.default), t.description])));
  return `${out.join('\n').trimEnd()}\n`;
}

const llms = `${[
  '# Optimus UI extension kit',
  '',
  `> Components Optimus UI does not have yet, for Angular and Optimus UI ${manifest.optimus}. Each is an entry point of its own, \`${PACKAGE}/<name>\`.`,
  '',
  'Machine-readable API: manifest.json (the schema of https://optimus.openng.org/llms/manifest.json)',
  '',
  '## Components',
  '',
  ...components.map((c) => `- [${c.title}](${c.markdown}): ${c.description}`),
].join('\n')}\n`;

// ── Write, or check ───────────────────────────────────────────────────────────────────────────

const demoIndex = `// Generated by \`npm run ext:docs\` from the files beside it. Do not edit.
import type { Type } from '@angular/core';

/** Every demo of the kit by entry name; each file exports its demos as \`…Demo\` components. */
export const DEMOS: Readonly<Record<string, () => Promise<Record<string, Type<unknown>>>>> = {
${demoFiles.map((f) => f.replace(/\.ts$/, '')).sort().map((name) => `  '${name}': () => import('./${name}'),`).join('\n')}
};
`;

const outputs = new Map([
  [join(demosDir, 'index.ts'), demoIndex],
  [join(docsDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`],
  [join(docsDir, 'llms.txt'), llms],
  ...components.map((page) => [join(docsDir, page.markdown), renderPage(page)]),
]);
const stale = [...outputs].filter(([file, text]) => !existsSync(file) || read(file) !== text);
const pagesDir = join(docsDir, 'components');
const gone = (existsSync(pagesDir) ? readdirSync(pagesDir) : []).map((f) => join(pagesDir, f)).filter((f) => !outputs.has(f));

if (check) {
  for (const file of [...stale.map(([f]) => f), ...gone]) problems.unshift(`${relative(repoRoot, file)} is stale`);
} else {
  mkdirSync(pagesDir, { recursive: true });
  for (const [file, text] of stale) writeFileSync(file, text);
  for (const file of gone) rmSync(file);
}
for (const p of problems) console.error(`  ${p}`);
if (problems.length) {
  console.error(`[ext:docs] ${problems.length} problem(s)${check ? ' — run `npm run ext:docs`' : ''}`);
  process.exit(1);
}
console.log(`[ext:docs] ${check ? 'OK' : `${stale.length} file(s) written`} — ${components.length} components, ${entryPoints.length} entry points`);
