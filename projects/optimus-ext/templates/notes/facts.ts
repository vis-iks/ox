import type { MarkdownToken } from '@tiptap/core';
import type { Facts, HeadingFact, LinkFact, TagFact, TaskFact } from './model';
import { readLink, tagsIn } from './link-text';
import { readProperties, splitNote } from './properties';

/** Cuts Markdown into its parts, as `marked` does it for the editor. */
export type Lexer = (markdown: string) => readonly MarkdownToken[];
const WORD = /[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu;

/** What is in a part, in the order it is written. A table has its cells, a list its items, a task what is under it. */
function inside(token: MarkdownToken): readonly MarkdownToken[] {
  return [token['header'], token['rows'], token.items, token.tokens, token['nestedTokens']].filter(Array.isArray).flat(2);
}
/** The words of a part, without its signs. */
export function wordsOf(token: MarkdownToken): string {
  if (token.type === 'noteLink') return token['alias'] || token['target'] || token['heading'];
  const parts = inside(token);
  return parts.length ? parts.map(wordsOf).join('') : (token.text ?? '');
}

/** Reads a note: its headings, links, tags, tasks and properties, each with the line it is on. */
export function readFacts(text: string, lexer: Lexer): Facts {
  const { front, body } = splitNote(text);
  const properties = readProperties(front);
  const lines = text.split('\n');
  const starts = lines.reduce<number[]>((all, line) => [...all, all.at(-1)! + line.length + 1], [0]);
  let line = 0;
  /** Where the reading is. It only goes forward, so each part is found once, also when it is there twice. */
  let at = 0;
  const lineAt = (place: number): number => {
    while (line > 0 && starts[line] > place) line--;
    while (starts[line + 1] <= place) line++;
    return line;
  };

  const headings: HeadingFact[] = [];
  const links: LinkFact[] = [];
  const tasks: TaskFact[] = [];
  const tags: TagFact[] = [];
  let said = '';
  const addLink = (raw: string, place: number): void => {
    const link = readLink(raw);
    if (link) links.push({ ...link, at: place, line: lineAt(place) });
  };
  // A property can name a note too: `builder: "[[Wim]]"`.
  for (const found of front.matchAll(/!?\[\[[^[\]\n]+\]\]/g)) addLink(found[0], found.index);
  const listed = properties.find(({ name }) => name === 'tags')?.value;
  if (Array.isArray(listed)) for (const name of listed) tags.push({ name: name.replace(/^#/, ''), line: Math.max(0, lines.findIndex((own) => own.includes(name))) });

  at = front.length;
  const walk = (token: MarkdownToken): void => {
    if (token.type === 'heading') headings.push({ level: token.depth ?? 1, text: wordsOf(token).trim(), line: lineAt(text.indexOf('#', at)) });
    if (token.type === 'taskItem' || (token.type === 'list_item' && token['task'])) {
      const box = /[-+*]\s+\[[ xX]\]/g;
      box.lastIndex = at;
      at = box.exec(text)?.index ?? at;
      const own = (token.tokens ?? []).filter(({ type }) => type !== 'list' && type !== 'taskList');
      tasks.push({ text: own.map(wordsOf).join('').trim(), done: !!token['checked'], line: lineAt(at) });
    }
    const parts = inside(token);
    if (parts.length) {
      parts.forEach(walk);
      // Two blocks, two words.
      if (token.raw?.includes('\n') || ['paragraph', 'heading', 'taskItem', 'list_item'].includes(token.type ?? '')) said += '\n';
      return;
    }
    let raw = token.raw ?? '';
    let place = raw.trim() ? text.indexOf(raw, at) : -1;
    if (token.type === 'noteLink' || token.type === 'embed') {
      if (place < 0) {
        // In a table the line in a link is written as `\|`.
        raw = raw.replace('|', '\\|');
        place = text.indexOf(raw, at);
      }
      if (place >= 0) addLink(raw.trim(), place);
      said += token['alias'] || token['target'];
    } else {
      if (token.type === 'text' && place >= 0) for (const tag of tagsIn(token.text ?? '')) tags.push({ name: tag.name, line: lineAt(place + tag.at) });
      if (token.type !== 'space') said += token.text ?? '';
    }
    if (place >= 0) at = place + raw.length;
  };
  lexer(body).forEach(walk);

  const aliases = properties.find(({ name }) => name === 'aliases')?.value;
  return {
    properties, headings, links, tasks, lines, tags,
    aliases: Array.isArray(aliases) ? aliases : [],
    first: front ? front.split('\n').length - 1 : 0,
    words: said.match(WORD)?.length ?? 0,
    characters: body.trim().length,
  };
}

/** The text with one task ticked or not; the rest of it stays as it was written. */
export function tickTask(text: string, line: number, done: boolean): string {
  const lines = text.split('\n');
  lines[line] = lines[line].replace(/([-+*]\s+)\[[ xX]\]/, `$1[${done ? 'x' : ' '}]`);
  return lines.join('\n');
}
