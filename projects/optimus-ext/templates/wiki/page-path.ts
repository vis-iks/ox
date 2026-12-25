import { Component, computed, inject, input } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Breadcrumb } from '@openng/optimus-ui/breadcrumb';
import { injectScreen } from 'optimus-ext/app-shell';
import { OxBreadcrumbOverflow } from 'optimus-ext/breadcrumb-overflow';
import { Desk } from './desk';
import type { Doc } from './model';
import { Pages } from './pages';
import { hrefOf } from './parts';

/** Where a page is: its space, and the pages it is under. On a phone only the one above it. */
@Component({
  selector: 'ox-wiki-path',
  imports: [Breadcrumb, OxBreadcrumbOverflow],
  template: `
    <nav aria-label="Where this page is">
      @if (screen.phone() && items().at(-2); as up) { <a class="up" [href]="up.url" (click)="up.command!({ originalEvent: $event })"><i class="pi pi-chevron-left" aria-hidden="true"></i><span>{{ up.label }}</span></a> }
      @else { <p-breadcrumb [oxOverflow]="items()" [oxOverflowMax]="4" /> }
    </nav>
  `,
  styles: `:host { display: block; min-width: 0; --p-breadcrumb-padding: 0; --p-breadcrumb-background: transparent; } nav { min-width: 0; } .up { display: flex; align-items: center; gap: 0.375rem; color: inherit; text-decoration: none; } .up span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
})
export class PagePath {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly screen = injectScreen();
  readonly doc = input.required<Doc>();
  protected readonly items = computed<MenuItem[]>(() => this.path(this.doc()), { equal: (a, b) => a.length === b.length && a.every(({ label, url }, at) => label === b[at].label && url === b[at].url) });

  private path(doc: Doc): MenuItem[] {
    const space = this.pages.space(doc.space);
    const go = (place: Parameters<Desk['go']>[0]) => ({ url: hrefOf(place), command: ({ originalEvent }: { originalEvent?: Event }) => (originalEvent?.preventDefault(), this.desk.go(place)) });
    return [{ label: space.name, ...go({ route: 'space', space: space.id }) }, ...[...this.pages.above(doc)].reverse().filter(({ id }) => id !== space.front).map(({ id, title }) => ({ label: title, ...go({ route: 'page', page: id }) })), { label: doc.title || 'Page without a name' }];
  }
}
