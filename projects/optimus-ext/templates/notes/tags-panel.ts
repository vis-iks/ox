import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OX_TREE_IMPORTS, type OxTreeNode } from 'optimus-ext/tree';
import { Finder } from './finder';
import { Filing } from './filing';
import { FocusBack } from './focus-back';
import { Links } from './links';
import { LOOK } from './look';
import { nameOf } from './paths';

/** All tags, one in another where they are written so: `#boats/zwaluw`. A press searches for it. */
@Component({
  selector: 'ox-notes-tags',
  imports: [Button, Dialog, FocusBack, InputText, OX_TREE_IMPORTS, OxEmptyState],
  template: `
    @if (nodes().length) {
      <ox-tree ariaLabel="Tags" [nodes]="nodes()" selectionMode="none" [(expanded)]="expanded" (onActivate)="finder.ask('tag:#' + $event.node.id)">
        <ng-template oxTreeActions let-node><p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [ariaLabel]="'Rename ' + node.label" (onClick)="wrong.set(''); naming.set(node.id)" /></ng-template>
      </ox-tree>
    } @else { <ox-empty-state title="No tags yet" text="Type # and a word in a note." icon="pi pi-tags" /> }
    <p-dialog [oxNotesFocusBack]="!!naming()" [visible]="!!naming()" (visibleChange)="naming.set('')" [header]="'Rename #' + naming()" [modal]="true" [draggable]="false" [dismissableMask]="true" closeAriaLabel="Close" [style]="{ width: '24rem', maxWidth: 'calc(100vw - 2rem)' }">
      @if (naming(); as tag) {
        <form class="field" id="ox-notes-tag-form" (submit)="$event.preventDefault(); save(name.value)">
          <label for="ox-notes-tag">New name</label>
          <input #name pInputText id="ox-notes-tag" [value]="tag" [attr.aria-invalid]="!!wrong()" aria-describedby="ox-notes-tag-help" (input)="wrong.set('')" />
          <small id="ox-notes-tag-help" [class]="wrong() ? 'bad' : 'muted'">{{ wrong() || 'It changes in every note. A line makes one tag part of another: boats/juno.' }}</small>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="naming.set('')" /><p-button type="submit" label="Rename" (onClick)="save(field())" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `:host { display: block; padding: 0 0.5rem 2rem; } input { width: 100%; }`],
})
export class TagsPanel {
  protected readonly finder = inject(Finder);
  private readonly links = inject(Links);
  private readonly filing = inject(Filing);
  protected readonly naming = signal('');
  protected readonly wrong = signal('');
  private readonly input = viewChild<ElementRef<HTMLInputElement>>('name');
  protected readonly expanded = signal<readonly string[]>(['boats']);
  protected readonly nodes = computed<readonly OxTreeNode<void>[]>(() => {
    const tags = [...this.links.tags()];
    const under = (parent: string): readonly OxTreeNode<void>[] =>
      tags.filter(([name]) => (parent ? name.startsWith(`${parent}/`) && !name.slice(parent.length + 1).includes('/') : !name.includes('/'))).map(([name, count]) => {
        const children = under(name);
        return { id: name, label: `#${nameOf(name)}`, count, children: children.length ? children : undefined };
      });
    return under('');
  });

  constructor() {
    // The dialog moves the focus to itself when it opens, so the field asks for it a moment later.
    effect(() => {
      const field = this.input()?.nativeElement;
      if (field) setTimeout(() => field.select(), 50);
    });
  }

  protected field(): string {
    return this.input()?.nativeElement.value ?? '';
  }
  protected save(typed: string): void {
    const name = typed.trim().replace(/^#/, '').replace(/\/+$/, '');
    if (!/^[\p{L}\d_/-]*[\p{L}_][\p{L}\d_/-]*$/u.test(name)) return this.wrong.set('Only letters, numbers, - and _, with at least one letter');
    this.filing.renameTag(this.naming(), name);
    this.naming.set('');
  }
}
