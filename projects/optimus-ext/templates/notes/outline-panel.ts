import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OX_TREE_IMPORTS, type OxTreeNode, expandableIds } from 'optimus-ext/tree';
import { Bookmarks } from './bookmarks';
import { Desk } from './desk';
import { Links } from './links';
import { LOOK } from './look';
import type { HeadingFact } from './model';

/** The headings of the note that shows, each under the one above it. */
@Component({
  selector: 'ox-notes-outline',
  imports: [Button, OX_TREE_IMPORTS, OxEmptyState],
  template: `
    @if (nodes().length) {
      <ox-tree ariaLabel="Headings" [nodes]="nodes()" selectionMode="none" [expanded]="expanded()" (onActivate)="go($event.node.data!)">
        <ng-template oxTreeActions let-node><p-button size="small" severity="secondary" [text]="true" [icon]="marked(node) ? 'pi pi-bookmark-fill' : 'pi pi-bookmark'" [ariaLabel]="'Bookmark ' + node.label" (onClick)="bookmarks.toggle({ kind: 'file', file: desk.note()!.id, heading: node.label })" /></ng-template>
      </ox-tree>
    } @else { <ox-empty-state title="No headings" [text]="desk.note() ? 'Begin a line with # to make one.' : 'Open a note to see its headings.'" icon="pi pi-hashtag" /> }
  `,
  styles: [LOOK, `:host { display: block; padding: 0 0.5rem 2rem; }`],
})
export class OutlinePanel {
  protected readonly desk = inject(Desk);
  protected readonly bookmarks = inject(Bookmarks);
  private readonly links = inject(Links);
  protected readonly nodes = computed<readonly OxTreeNode<HeadingFact>[]>(() => {
    const note = this.desk.note();
    const headings = note ? this.links.facts(note).headings : [];
    const under = (from: number, to: number): readonly OxTreeNode<HeadingFact>[] => {
      const nodes: OxTreeNode<HeadingFact>[] = [];
      for (let at = from; at < to; ) {
        let end = at + 1;
        while (end < to && headings[end].level > headings[at].level) end++;
        nodes.push({ id: `${at}-${headings[at].text}`, label: headings[at].text || 'Empty heading', data: headings[at], children: end > at + 1 ? under(at + 1, end) : undefined });
        at = end;
      }
      return nodes;
    };
    return under(0, headings.length);
  });
  protected readonly expanded = computed(() => expandableIds(this.nodes()));
  protected marked({ label }: OxTreeNode<unknown>): boolean {
    return !!this.bookmarks.of(this.desk.note()!.id, label);
  }
  protected go({ text }: HeadingFact): void {
    this.desk.openFile(this.desk.note()!.id, 'here', { heading: text });
  }
}
