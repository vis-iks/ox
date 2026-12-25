import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { ContextMenu } from '@openng/optimus-ui/contextmenu';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Menu } from '@openng/optimus-ui/menu';
import { Select } from '@openng/optimus-ui/select';
import { OX_NAV_RAIL_IMPORTS } from 'optimus-ext/nav-rail';
import { OX_TREE_IMPORTS, type OxTreeNode, type TreeActivateEvent, type TreeMove, type TreeMoveCheck } from 'optimus-ext/tree';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc, Route } from './model';
import { PageMenu } from './page-menu';
import { Pages } from './pages';
import { PlaceLink, hrefOf } from './parts';
import { Shelf } from './shelf';
import { Talk } from './talk';
import { ROUTES } from './jump';

/** The side of the wiki: where to go, what you starred, and the pages of one space as a tree you can arrange. */
@Component({
  selector: 'ox-wiki-nav',
  imports: [Button, ContextMenu, FormsModule, Menu, OX_NAV_RAIL_IMPORTS, OX_TREE_IMPORTS, PlaceLink, Select],
  template: `
    <ox-nav-rail label="Morgenrood">
      <a oxNavRailBrand href="#/home" (click)="$event.preventDefault(); desk.show('home')"><i class="pi pi-book" aria-hidden="true"></i><span class="ox-nav-rail-hide">Morgenrood</span></a>
      @for (own of routes; track own.id) { <a oxNavItem [attr.href]="hrefOf({ route: own.id })" [icon]="own.icon" [label]="own.name" [badge]="own.id === 'tasks' ? pages.mine().length : null" [active]="desk.place().route === own.id" (click)="$event.preventDefault(); desk.show(own.id)"></a> }
      <div class="ox-nav-rail-hide trees">
        @if (stars().length) {
          <h3>Starred</h3>
          <ul>@for (own of stars(); track own.id) { <li><a class="star" [oxPlace]="{ route: 'page', page: own.id }" [attr.aria-current]="desk.place().page === own.id ? 'page' : null"><span class="icon" aria-hidden="true">{{ own.icon }}</span><span class="cut">{{ own.title }}</span></a></li> }</ul>
        }
        <div class="space">
          <p-select class="grow" size="small" fluid appendTo="body" ariaLabel="Space" optionValue="id" optionLabel="name" [options]="spaces()" [ngModel]="space()" (ngModelChange)="desk.space($event)">
            <ng-template #selectedItem let-own><span class="line"><span aria-hidden="true">{{ own.icon }}</span><span class="cut strong">{{ own.name }}</span></span></ng-template>
            <ng-template #item let-own><span class="line"><span aria-hidden="true">{{ own.icon }}</span>{{ own.name }}@if (own.open === null) { <i class="pi pi-lock small muted" aria-label="Closed"></i> }</span></ng-template>
          </p-select>
          @if (pages.mayAdd(space())) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'New page in ' + pages.space(space()).name" title="New page" (onClick)="desk.making.set({ space: space(), under: null })" /> }
        </div>
        <ox-tree [nodes]="tree()" [ariaLabel]="'Pages of ' + pages.space(space()).name" emptyText="No pages yet" [reorderable]="pages.mayAdd(space())" [canDrag]="mayDrag" [canDrop]="mayDrop" [contextMenu]="context" [selected]="selected()" [(expanded)]="expanded" (onActivate)="open($event)" (onMove)="move($event)" (onNodeContextMenu)="items.set(menuOf($event.node.data))">
          <ng-template oxTreeIcon let-node><span class="icon" aria-hidden="true">{{ node.icon }}</span></ng-template>
          <ng-template oxTreeNode let-node>@let own = pages.doc(node.id)!;<span class="node"><span class="cut" [class.rough]="own.state === 'new'">{{ node.label }}</span>@if (own.state === 'new') { <span class="muted tag">Draft</span> } @if (own.only.read) { <i class="pi pi-lock tag muted" aria-label="Only for some"></i> } @if (talk.open(own); as many) { <span class="muted tag" [title]="many + ' open comments'"><i class="pi pi-comment" aria-hidden="true"></i>{{ many }}</span> }</span></ng-template>
          <ng-template oxTreeActions let-node>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" [ariaLabel]="'More for ' + node.label" title="More" (onClick)="items.set(menuOf(pages.doc(node.id))); more.toggle($event)" />
            @if (pages.mayAdd(space()) && pages.doc(node.id)?.state === 'live') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-plus" [ariaLabel]="'New page under ' + node.label" title="New page under it" (onClick)="desk.making.set({ space: space(), under: node.id })" /> }
          </ng-template>
        </ox-tree>
      </div>
    </ox-nav-rail>
    <p-contextmenu #context appendTo="body" [model]="items()" />
    <p-menu #more popup appendTo="body" [model]="items()" />
  `,
  styles: [
    LOOK,
    `
      :host { display: contents; }
      ox-nav-rail { --p-oxnavrail-width: 17.5rem; --p-oxnavrail-item-active-font-weight: 600; }
      .trees { display: grid; grid-template-columns: minmax(0, 1fr); margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--p-content-border-color); }
      h3 { padding: 0 0.75rem 0.25rem; color: var(--p-text-muted-color); font-size: 0.8125rem; }
      ul { margin-bottom: 0.75rem; }
      .star { display: flex; align-items: center; gap: 0.5rem; min-height: 2rem; padding-inline: 0.75rem; border-radius: var(--p-content-border-radius); color: inherit; text-decoration: none; }
      .star:hover { background: var(--p-content-hover-background); }
      .star[aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
      .star:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
      .icon { flex: none; width: 1.25rem; font-size: 1rem; line-height: 1; text-align: center; }
      .space { display: flex; align-items: center; gap: 0.25rem; margin-bottom: 0.375rem; }
      ox-tree { --p-button-sm-padding-x: 0.25rem; --p-button-sm-padding-y: 0.25rem; --p-button-sm-icon-only-width: 1.75rem; --p-button-icon-only-width: 1.75rem; }
      .node { display: flex; align-items: center; gap: 0.375rem; }
      .rough { font-style: italic; }
      .tag { flex: none; display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.75rem; }
      .cut + .tag { margin-inline-start: auto; }
      .tag i, i.tag { font-size: 0.75rem; }
    `,
  ],
})
export class SideNav {
  protected readonly desk = inject(Desk);
  protected readonly pages = inject(Pages);
  protected readonly talk = inject(Talk);
  private readonly shelf = inject(Shelf);
  private readonly menu = inject(PageMenu);
  protected readonly hrefOf = hrefOf;
  protected readonly routes: readonly { readonly id: Route; readonly name: string; readonly icon: string }[] = ROUTES;
  protected readonly items = signal<MenuItem[]>([]);
  protected readonly spaces = computed(() => [...this.pages.mySpaces()]);
  /** The space on show: that of the page you are at, or the last one. */
  protected readonly space = signal('bakery');
  protected readonly tree = computed(() => this.pages.tree(this.space()));
  protected readonly expanded = signal<readonly string[]>(['bakery-home', 'sourdough']);
  protected readonly selected = computed(() => (this.desk.place().page ? [this.desk.place().page!] : []));
  protected readonly stars = computed(() => this.desk.stars().map((id) => this.pages.doc(id)).filter((own): own is Doc => own?.state === 'live' && this.pages.may(own)));

  constructor() {
    effect(() => {
      const { page, space } = this.desk.place();
      const doc = this.pages.doc(page);
      const now = space ?? doc?.space;
      untracked(() => {
        if (now && this.pages.spaces().some(({ id }) => id === now)) this.space.set(now);
        else if (!this.pages.mySpaces().some(({ id }) => id === this.space())) this.space.set(this.pages.mySpaces()[0].id);
        if (doc) this.expanded.update((open) => [...new Set([...open, ...this.pages.above(doc).map(({ id }) => id)])]);
        // The page a space opens with has the others under it.
        else if (space) this.expanded.update((open) => [...new Set([...open, this.pages.space(space).front])]);
      });
    });
  }

  protected menuOf(doc: Doc | undefined): MenuItem[] {
    return doc ? this.menu.of(doc) : [];
  }
  protected open({ node, originalEvent }: TreeActivateEvent<Doc>): void {
    const event = originalEvent as MouseEvent;
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (event.shiftKey && this.desk.place().route === 'page') this.desk.beside(node.id);
    else this.desk.page(node.id, node.data?.state === 'new' ? { mode: 'write' } : {});
  }
  protected readonly mayDrag = (node: OxTreeNode<Doc>): boolean => this.pages.may(node.data!, 'write') && node.id !== this.pages.space(this.space()).front;
  protected readonly mayDrop = ({ parent }: TreeMoveCheck<Doc>): boolean => (parent ? this.pages.may(parent.data!, 'write') && parent.data!.state === 'live' : true);
  protected move({ id, parentId, index }: TreeMove): void {
    this.shelf.move([id], this.space(), parentId, index);
    if (parentId) this.expanded.update((open) => [...new Set([...open, parentId])]);
  }
}
