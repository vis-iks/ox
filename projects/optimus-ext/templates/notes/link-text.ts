import { nameOf } from './paths';

/** What is between the brackets of `[[Zwaluw#Costs|the boat]]`. */
export interface LinkParts {
  readonly target: string;
  readonly heading: string;
  readonly alias: string;
  readonly embed: boolean;
}

/** In a table the line before the other name is written as `\|`. */
const LINK = /^(!?)\[\[([^[\]\n|#]*)(?:#([^[\]\n|]*?))?(?:\\?\|([^[\]\n]*))?\]\]/;

/** The link a text begins with, and how it is written there. */
export function readLink(text: string): (LinkParts & { readonly raw: string }) | null {
  const found = LINK.exec(text);
  if (!found) return null;
  const [raw, embed, target, heading = '', alias = ''] = found;
  const own = { raw, embed: !!embed, target: target.replace(/\\$/, '').trim(), heading: heading.trim(), alias: alias.trim() };
  return own.target || own.heading ? own : null;
}
export function writeLink({ target, heading, alias, embed }: LinkParts): string {
  return `${embed ? '!' : ''}[[${target}${heading ? `#${heading}` : ''}${alias ? `|${alias}` : ''}]]`;
}
/** The words that show: the other name, or the note and its heading. */
export function linkLabel({ target, heading, alias }: LinkParts): string {
  return alias || [nameOf(target), heading].filter(Boolean).join(' › ');
}

/** The address of a link in the text. With a router this is the address of the note. */
export const linkHref = ({ target, heading }: Pick<LinkParts, 'target' | 'heading'>): string => `#/note/${encodeURIComponent(target)}${heading ? `/${encodeURIComponent(heading)}` : ''}`;
export const tagHref = (tag: string): string => `#/tag/${encodeURIComponent(tag)}`;
/** Where an address in a text goes: to a note, to a tag, or nowhere in this app. */
export function readHref(href: string): { readonly target: string; readonly heading: string } | { readonly tag: string } | null {
  const [, kind, first, second = ''] = /^#\/(note|tag)\/([^/]*)(?:\/([^/]*))?$/.exec(href) ?? [];
  if (!kind) return null;
  return kind === 'tag' ? { tag: decodeURIComponent(first) } : { target: decodeURIComponent(first), heading: decodeURIComponent(second) };
}

/** A tag stands alone or after a space, and has at least one letter: `#boats/zwaluw`, not `#1`. */
const TAG = /(^|[\s(])#([\p{L}\d_/-]*[\p{L}_][\p{L}\d_/-]*)/gu;
export function tagsIn(text: string): readonly { readonly name: string; readonly at: number }[] {
  return [...text.matchAll(TAG)].map((found) => ({ name: found[2].replace(/\/+$/, ''), at: found.index + found[1].length }));
}
