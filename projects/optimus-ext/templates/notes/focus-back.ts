import { DOCUMENT, Directive, effect, inject, input } from '@angular/core';

/** On a dialog or a drawer: when it closes, the focus goes back to where it was. Optimus's dialog lets go of it. */
@Directive({ selector: '[oxNotesFocusBack]' })
export class FocusBack {
  /** Whether it is open. */
  readonly oxNotesFocusBack = input.required<boolean>();

  constructor() {
    const page = inject(DOCUMENT);
    let from: HTMLElement | null = null;
    let tree: Element | null = null;
    effect(() => {
      if (this.oxNotesFocusBack()) {
        from = page.activeElement as HTMLElement | null;
        tree = from?.closest('[role=tree]') ?? null;
        // The dialog takes the focus when it stands still; what is typed before that must not go in the note.
        from?.blur();
        return;
      }
      if (!from) return;
      const [own, around] = [from, tree];
      from = null;
      setTimeout(() => {
        const now = page.activeElement;
        // Something that took the focus on purpose keeps it.
        if (now && now !== page.body && !now.closest('.p-dialog, .p-drawer')) return;
        // A row that is deleted leaves the focus to the tree it was in.
        const goal = own.isConnected ? own : around?.querySelector<HTMLElement>('[role=treeitem][tabindex="0"]');
        goal?.focus({ preventScroll: true });
      }, 20);
    });
  }
}
