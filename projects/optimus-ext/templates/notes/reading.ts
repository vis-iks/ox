import { Injectable, inject } from '@angular/core';
import { type JSONContent, getHTMLFromFragment } from '@tiptap/core';
import { Node } from '@tiptap/pm/model';
import { newSchema } from './language';
import { type LinkParts, tagHref, tagsIn } from './link-text';
import { Links } from './links';
import type { Facts } from './model';

/** A piece of a note to read: HTML, or something else that shows here. */
export type TextPart =
  | { readonly kind: 'html'; readonly html: string; /** How many tasks are before it. */ readonly tasks: number }
  | { readonly kind: 'embed'; readonly link: LinkParts };

/** From which line to which a heading and all under it goes. */
export function sectionOf({ headings, lines, first }: Facts, heading: string): { readonly from: number; readonly to: number } | null {
  if (!heading) return { from: first, to: lines.length };
  const at = headings.findIndex(({ text }) => text.toLowerCase() === heading.toLowerCase());
  if (at < 0) return null;
  return { from: headings[at].line, to: headings.slice(at + 1).find(({ level }) => level <= headings[at].level)?.line ?? lines.length };
}
/** Makes a link of every tag, except in code. */
function withTags(node: JSONContent): JSONContent {
  if (node.type === 'codeBlock' || node.marks?.some(({ type }) => type === 'code')) return node;
  if (node.type !== 'text') return node.content ? { ...node, content: node.content.flatMap((own) => (own.type === 'text' ? cut(own) : [withTags(own)])) } : node;
  return node;
}
function cut(node: JSONContent): JSONContent[] {
  const text = node.text ?? '';
  if (node.marks?.some(({ type }) => type === 'code')) return [node];
  const out: JSONContent[] = [];
  let at = 0;
  for (const tag of tagsIn(text)) {
    if (tag.at > at) out.push({ ...node, text: text.slice(at, tag.at) });
    at = tag.at + tag.name.length + 1;
    out.push({ ...node, text: text.slice(tag.at, at), marks: [...(node.marks ?? []), { type: 'tagLink', attrs: { href: tagHref(tag.name) } }] });
  }
  return at < text.length ? [...out, { ...node, text: text.slice(at) }] : out;
}
const tasksIn = (node: JSONContent): number => (node.type === 'taskItem' ? 1 : 0) + (node.content ?? []).reduce((sum, own) => sum + tasksIn(own), 0);

/** Makes HTML of Markdown, with the same language as the editor. */
@Injectable()
export class Reading {
  private readonly links = inject(Links);
  private readonly schema = newSchema({ exists: (target) => !!this.links.find(target) });

  parts(markdown: string): readonly TextPart[] {
    const parts: TextPart[] = [];
    let blocks: JSONContent[] = [];
    let tasks = 0;
    const close = () => {
      if (!blocks.length) return;
      const html = getHTMLFromFragment(Node.fromJSON(this.schema, { type: 'doc', content: blocks.map(withTags) }).content, this.schema);
      parts.push({ kind: 'html', html, tasks });
      tasks += blocks.reduce((sum, own) => sum + tasksIn(own), 0);
      blocks = [];
    };
    for (const block of this.links.manager.parse(markdown).content ?? []) {
      if (block.type !== 'embed') blocks.push(block);
      else {
        close();
        parts.push({ kind: 'embed', link: { ...(block.attrs as LinkParts), embed: true } });
      }
    }
    close();
    return parts;
  }
}
