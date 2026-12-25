import { type LinkParts, writeLink } from './link-text';
import type { LinkFact } from './model';

/** The text with some of its links written anew; `change` gives the new parts, or `null` to leave one as it is. */
export function changeLinks(text: string, links: readonly LinkFact[], change: (link: LinkFact) => Partial<LinkParts> | null): string {
  let out = '';
  let at = 0;
  for (const link of links) {
    const parts = change(link);
    if (!parts) continue;
    const written = writeLink({ ...link, ...parts });
    out += text.slice(at, link.at) + (link.raw.includes('\\|') ? written.replace('|', '\\|') : written);
    at = link.at + link.raw.length;
  }
  return out + text.slice(at);
}

/** A place where a note is named without a link. */
export interface Mention {
  readonly at: number;
  readonly line: number;
  readonly words: string;
}
const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Where a text says one of these names, as whole words, outside of links, code, headings' signs and properties. */
export function mentionsIn(text: string, names: readonly string[], from: number): readonly Mention[] {
  const said = names.filter((name) => name.length > 1).sort((a, b) => b.length - a.length);
  if (!said.length) return [];
  // What must not be read is made blank, so every place stays where it is.
  const blank = (part: string) => part.replace(/[^\n]/g, '\0');
  const readable = text.slice(from).replace(/```[\s\S]*?(?:```|$)|`[^`\n]*`|!?\[\[[^[\]\n]*\]\]|!?\[[^\]\n]*\]\([^)\n]*\)|https?:\/\/\S+/g, blank);
  const words = new RegExp(`(?<![\\p{L}\\p{N}_/#-])(?:${said.map(escaped).join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');
  return [...readable.matchAll(words)].map((found) => {
    const at = from + found.index;
    return { at, line: text.slice(0, at).split('\n').length - 1, words: found[0] };
  });
}
/** Makes a link of the words at a place. They still read the same. */
export function linkMention(text: string, { at, words }: Mention, target: string): string {
  return text.slice(0, at) + writeLink({ target, heading: '', alias: words === target ? '' : words, embed: false }) + text.slice(at + words.length);
}
