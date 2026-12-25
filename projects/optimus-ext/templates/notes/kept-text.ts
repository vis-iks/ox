import type { JSONContent } from '@tiptap/core';
import type { MarkdownManager } from '@tiptap/markdown';
import type { Node } from '@tiptap/pm/model';

/** How a block was written, and what stood between it and the next one. */
interface Kept {
  readonly text: string;
  readonly gap: string;
  next: Node | null;
}

/** Fewer signs than the editor puts in: `snake_case` and `Smith & Co` need no backslash or `&amp;`, as long as they still mean the same. */
export function lighter(markdown: string, manager: MarkdownManager): string {
  const light = markdown.replace(/\\([`*_[\]~])/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/ +\n/g, '\n');
  return light === markdown || JSON.stringify(manager.parse(light)) === JSON.stringify(manager.parse(markdown)) ? light : markdown;
}

/**
 * Keeps the Markdown of the blocks that nobody touched. An editor writes a whole note anew after each key; here a
 * block that is still the same comes back letter by letter as it was, with its own bullets, tables and spaces.
 */
export class KeptText {
  private kept = new WeakMap<Node, Kept>();
  private pieces: { text: string; gap: string; blocks: number }[] = [];

  constructor(private readonly manager: MarkdownManager) {}

  /** The blocks of a text. Call `remember` with the document they became. */
  parse(markdown: string): JSONContent {
    this.pieces = [];
    const content: JSONContent[] = [];
    for (const { raw, type } of this.manager.instance.lexer(markdown)) {
      // The space after an empty `- [ ] ` stays: without it that is no task.
      const text = raw.replace(/\n\s*$/, '').replace(/^\n+/, '');
      const from = text ? raw.indexOf(text) : raw.length;
      const blocks = type === 'space' ? [] : (this.manager.parse(text).content ?? []);
      const last = this.pieces.at(-1);
      // A list of tasks takes the empty lines above it along; they belong to the block before.
      if (last) last.gap += raw.slice(0, from);
      if (text) this.pieces.push({ text, gap: raw.slice(from + text.length), blocks: blocks.length });
      content.push(...blocks);
    }
    return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
  }
  remember(doc: Node): void {
    let at = 0;
    let before: Kept | null = null;
    for (const { text, gap, blocks } of this.pieces) {
      const own = at < doc.childCount ? doc.child(at) : null;
      if (before) before.next = own;
      before = null;
      // One piece that became more blocks is written anew.
      if (own && blocks === 1) this.kept.set(own, (before = { text, gap, next: null }));
      at += blocks;
    }
  }

  /** The document as Markdown. */
  write(doc: Node): string {
    let markdown = '';
    doc.forEach((block, _at, index) => {
      const own = this.kept.get(block);
      const next = index + 1 < doc.childCount ? doc.child(index + 1) : null;
      // The empty line at the end is only there to type in.
      if (!next && index > 0 && block.type.name === 'paragraph' && !block.childCount) return;
      markdown += own?.text ?? lighter(this.manager.serialize({ type: 'doc', content: [block.toJSON()] }).replace(/^\n+|\n+$/g, ''), this.manager);
      markdown += own && own.next === next && next ? own.gap : '\n\n';
    });
    return `${markdown.replace(/\n+$/, '')}\n`;
  }
}
