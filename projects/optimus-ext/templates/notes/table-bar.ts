import { Component, ElementRef, effect, inject, input, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import type { Editor } from '@tiptap/core';
import { selectedRect } from '@tiptap/pm/tables';

type Side = 'left' | 'center' | 'right';

/** Gives every cell of the columns that are selected the same side. In Markdown that is a matter of the whole column. */
export function alignColumns(editor: Editor, side: Side): void {
  const { map, table, tableStart, left, right } = selectedRect(editor.state);
  const change = editor.state.tr;
  for (let row = 0; row < map.height; row++) {
    for (let column = left; column < right; column++) {
      const at = map.map[row * map.width + column];
      const cell = table.nodeAt(at);
      if (cell) change.setNodeMarkup(tableStart + at, null, { ...cell.attrs, align: side === 'left' ? null : side });
    }
  }
  editor.view.dispatch(change);
  editor.view.focus();
}

/** The buttons above the table that the caret is in: more rows and columns, fewer, and to which side. */
@Component({
  selector: 'ox-notes-table-bar',
  imports: [Button, Tooltip],
  template: `
    @if (place(); as at) {
      <div class="tools" role="toolbar" aria-label="Table" [style.top.px]="at.top" [style.left.px]="at.left" (mousedown)="$event.preventDefault()">
        @for (tool of tools; track tool.name) { <p-button size="small" severity="secondary" [text]="true" [icon]="tool.icon" [ariaLabel]="tool.name" [pTooltip]="tool.name" tooltipPosition="top" (onClick)="tool.run(editor()!)" /> }
      </div>
    }
  `,
  styles: `
    .tools { position: absolute; z-index: 3; display: flex; padding: 0.125rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: var(--p-content-background); box-shadow: var(--p-overlay-popover-shadow); translate: 0 calc(-100% - 0.25rem); }
  `,
})
export class TableBar {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly editor = input<Editor | null>(null);
  protected readonly place = signal<{ readonly top: number; readonly left: number } | null>(null);
  protected readonly tools: readonly { readonly name: string; readonly icon: string; run(editor: Editor): void }[] = [
    { name: 'Row under this one', icon: 'pi pi-arrow-down', run: (editor) => editor.chain().focus().addRowAfter().run() },
    { name: 'Column after this one', icon: 'pi pi-arrow-right', run: (editor) => editor.chain().focus().addColumnAfter().run() },
    { name: 'To the left', icon: 'pi pi-align-left', run: (editor) => alignColumns(editor, 'left') },
    { name: 'In the middle', icon: 'pi pi-align-center', run: (editor) => alignColumns(editor, 'center') },
    { name: 'To the right', icon: 'pi pi-align-right', run: (editor) => alignColumns(editor, 'right') },
    { name: 'Take the row away', icon: 'pi pi-minus', run: (editor) => editor.chain().focus().deleteRow().run() },
    { name: 'Take the column away', icon: 'pi pi-minus-circle', run: (editor) => editor.chain().focus().deleteColumn().run() },
    { name: 'Take the table away', icon: 'pi pi-trash', run: (editor) => editor.chain().focus().deleteTable().run() },
  ];

  constructor() {
    const look = () => {
      const editor = this.editor();
      const cell = editor?.isFocused && editor.isEditable && editor.isActive('table') ? editor.view.domAtPos(editor.state.selection.from).node : null;
      const table = (cell instanceof Element ? cell : cell?.parentElement)?.closest('table');
      const around = this.element.offsetParent?.getBoundingClientRect();
      const box = table?.getBoundingClientRect();
      const next = box && around ? { top: Math.round(box.top - around.top), left: Math.round(box.left - around.left) } : null;
      const now = this.place();
      if (next?.top !== now?.top || next?.left !== now?.left) this.place.set(next);
    };
    effect((onCleanup) => {
      const editor = this.editor();
      if (!editor) return;
      for (const event of ['transaction', 'focus', 'blur'] as const) editor.on(event, look);
      onCleanup(() => { for (const event of ['transaction', 'focus', 'blur'] as const) editor.off(event, look); });
    });
  }
}
