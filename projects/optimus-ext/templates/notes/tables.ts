import type { Attributes } from '@tiptap/core';
import { Table, TableCell, TableHeader, TableRow } from '@tiptap/extension-table';

const asClass = { renderHTML: ({ align }: Record<string, unknown>) => (align ? { class: `align-${String(align)}` } : {}) };

/** Tables without styles of their own: a reader does not keep those. Which side a column goes to is a class, and a wide table scrolls in its own box. */
export const NOTE_TABLES = [
  Table.extend({ renderHTML: () => ['div', { class: 'tableWrapper' }, ['table', ['tbody', 0]]] }).configure({ resizable: false }),
  TableRow,
  TableHeader.extend({
    addAttributes() {
      const before: Attributes = this.parent?.() ?? {};
      return { ...before, align: { ...before['align'], ...asClass } };
    },
  }),
  TableCell.extend({
    addAttributes() {
      const before: Attributes = this.parent?.() ?? {};
      return { ...before, align: { ...before['align'], ...asClass } };
    },
  }),
];
