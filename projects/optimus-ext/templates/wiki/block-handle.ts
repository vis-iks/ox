import { Component, input, signal } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { NodeSelection } from '@tiptap/pm/state';
import type { OxRichText } from 'optimus-ext/rich-text';
import { BLOCKS } from './block-menu';
import { type Block, blockAt, moveBlock } from './blocks';

/** Stands beside the block under the pointer: drag it to move the block, or press it for what else you can do. */
@Component({
  selector: 'ox-wiki-block-handle',
  imports: [Button, Menu],
  template: `
    @if (at(); as at) {
      <div class="handle" [style.top.px]="at.top">
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" ariaLabel="Add a block below" title="Add a block below" (onClick)="add()" />
        <span class="grip" draggable="true" (dragstart)="drag($event)" (dragend)="field().editor()?.view?.dom?.classList?.remove('moving')"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-v" ariaLabel="This block" title="Drag to move, press for more" (onClick)="choose(); menu.toggle($event)" /></span>
      </div>
    }
    <p-menu #menu popup appendTo="body" [model]="items()" />
  `,
  styles: `
    p-menu { display: contents; }
    .handle { position: absolute; z-index: 2; inset-inline-start: -3.75rem; display: flex; height: 1.75rem; --p-button-sm-padding-x: 0.3125rem; --p-button-sm-padding-y: 0.3125rem; --p-button-icon-only-width: 1.5rem; }
    .grip { cursor: grab; }
    @media (hover: none) { .handle { display: none; } }
  `,
})
export class BlockHandle {
  readonly field = input.required<OxRichText>();
  readonly within = input.required<HTMLElement>();
  protected readonly at = signal<{ readonly block: Block; readonly top: number } | null>(null);
  protected readonly items = signal<MenuItem[]>([]);

  /** The pointer moved over the text: which block is at that height. */
  follow({ clientY }: MouseEvent): void {
    const editor = this.field().editor();
    if (!editor) return;
    const frame = this.within().getBoundingClientRect();
    const element = [...editor.view.dom.children].find((own) => own.getBoundingClientRect().bottom >= clientY - 4);
    const block = element && blockAt(editor, editor.view.posAtDOM(element, 0));
    if (!block) return this.at.set(null);
    const line = parseFloat(getComputedStyle(element).lineHeight) || 24;
    this.at.set({ block, top: element.getBoundingClientRect().top - frame.top + Math.min(line, 44) / 2 - 14 });
  }
  leave(): void {
    this.at.set(null);
  }

  /** The caret goes to the block, so that what you choose is for this one. */
  protected choose(): void {
    const editor = this.field().editor()!;
    const { block } = this.at()!;
    editor.chain().setTextSelection(block.from + 1).run();
    const node = editor.state.doc.nodeAt(block.from)!;
    const text = ['paragraph', 'heading', 'bulletList', 'orderedList', 'taskList', 'blockquote', 'codeBlock'].includes(node.type.name);
    const item = (label: string, icon: string, command: () => void): MenuItem => ({ label, icon: `pi pi-${icon}`, command });
    this.items.set([
      ...(text ? [{ label: 'Make it', icon: 'pi pi-sync', items: BLOCKS.filter(({ group }) => group === 'Text').map(({ label, icon, run }) => ({ label, icon, command: () => run(editor) })) }] : []),
      item('Up', 'arrow-up', () => moveBlock(editor, -1)),
      item('Down', 'arrow-down', () => moveBlock(editor, 1)),
      item('Copy it below', 'copy', () => editor.chain().focus().insertContentAt(block.to, node.toJSON()).run()),
      { separator: true },
      item('Delete', 'trash', () => editor.chain().focus().deleteRange(block).run()),
    ]);
  }
  protected add(): void {
    const { block } = this.at()!;
    this.field().editor()!.chain().insertContentAt(block.to, { type: 'paragraph' }).setTextSelection(block.to + 1).focus().insertContent('/').run();
  }
  /** ProseMirror moves the block itself, as long as it knows what is dragged. */
  protected drag(event: DragEvent): void {
    const { view } = this.field().editor()!;
    const { from } = this.at()!.block;
    view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, from)));
    const slice = view.state.selection.content();
    const { dom, text } = view.serializeForClipboard(slice);
    event.dataTransfer!.clearData();
    event.dataTransfer!.setData('text/html', dom.innerHTML);
    event.dataTransfer!.setData('text/plain', text);
    event.dataTransfer!.effectAllowed = 'copyMove';
    const element = view.nodeDOM(from);
    if (element instanceof HTMLElement) event.dataTransfer!.setDragImage(element, 0, 0);
    view.dragging = { slice, move: true };
  }
}
