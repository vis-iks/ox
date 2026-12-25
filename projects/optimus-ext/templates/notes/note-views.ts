import { type Injector, inputBinding, outputBinding, signal } from '@angular/core';
import type { NodeViewRenderer } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import type { CalloutAttrs } from './callout';
import { CalloutHead } from './callout-head';
import { calloutKind } from './callout-kinds';
import { EmbedBox } from './embed-box';
import type { LinkParts } from './link-text';
import { mount } from './mount';

const element = (tag: string, className: string): HTMLElement => Object.assign(document.createElement(tag), { className });

/** A callout in the editor: Angular draws its first line, and the text in it is the editor's. */
export function calloutView(injector: Injector): NodeViewRenderer {
  return ({ node, editor, getPos }) => {
    const attrs = signal(node.attrs as CalloutAttrs);
    const folded = signal(attrs().fold === '-');
    const dom = element('div', '');
    const head = element('ox-notes-callout-head', '');
    const contentDOM = element('div', 'note-callout-body');
    head.contentEditable = 'false';
    dom.append(head, contentDOM);
    const draw = () => (dom.className = `note-callout hue-${calloutKind(attrs().kind).hue}${folded() ? ' folded' : ''}`);
    const change = (more: Partial<CalloutAttrs>) => {
      const at = getPos();
      if (at !== undefined) editor.view.dispatch(editor.state.tr.setNodeMarkup(at, undefined, { ...attrs(), ...more }));
    };
    const leave = () => {
      const at = getPos();
      if (at !== undefined) editor.chain().focus().setTextSelection(at + 2).run();
    };
    draw();
    const destroy = mount(CalloutHead, head, injector, [
      inputBinding('kind', () => attrs().kind),
      inputBinding('title', () => attrs().title),
      inputBinding('fold', () => attrs().fold),
      inputBinding('folded', folded),
      outputBinding<string>('onKind', (kind) => change({ kind })),
      outputBinding<string>('onTitle', (title) => change({ title })),
      outputBinding<CalloutAttrs['fold']>('onFold', (fold) => (folded.set(fold === '-'), change({ fold }))),
      outputBinding<boolean>('onFolded', (closed) => (folded.set(closed), draw())),
      outputBinding<void>('onRemove', () => (leave(), editor.commands.lift('callout'))),
      outputBinding<void>('onLeave', leave),
    ]);
    return {
      dom,
      contentDOM,
      update(next: Node) {
        if (next.type.name !== 'callout') return false;
        attrs.set(next.attrs as CalloutAttrs);
        draw();
        return true;
      },
      // The title and the menu are not the editor's business.
      stopEvent: (event: Event) => head.contains(event.target as globalThis.Node),
      ignoreMutation: (change) => change.type !== 'selection' && (!contentDOM.contains(change.target) || change.target === dom),
      destroy,
    };
  };
}

/** An embed in the editor. `from` is the note it stands in. */
export function embedView(injector: Injector, from: () => string): NodeViewRenderer {
  return ({ node }) => {
    const link = signal(node.attrs as LinkParts);
    const dom = element('div', 'note-embed');
    dom.contentEditable = 'false';
    const host = dom.appendChild(element('ox-notes-embed', ''));
    const destroy = mount(EmbedBox, host, injector, [inputBinding('link', link), inputBinding('from', from)]);
    return {
      dom,
      update(next: Node) {
        if (next.type.name !== 'embed') return false;
        link.set(next.attrs as LinkParts);
        return true;
      },
      // A press on what is in it works there; on its edge it picks the whole embed.
      stopEvent: (event: Event) => event.target !== dom && !event.type.startsWith('drag') && event.type !== 'drop',
      ignoreMutation: () => true,
      destroy,
    };
  };
}
