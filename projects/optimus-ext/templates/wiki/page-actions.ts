import { Component, computed, inject, input } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { injectScreen } from 'optimus-ext/app-shell';
import { Desk, type Side } from './desk';
import type { Doc } from './model';
import { PageMenu } from './page-menu';
import { Pages } from './pages';
import { Talk } from './talk';

/** What you do with the page you read: edit it, and open what stands at its side. */
@Component({
  selector: 'ox-wiki-page-actions',
  imports: [Button, Menu],
  template: `
    @let own = doc();
    @if (own.state === 'live') {
      @for (side of screen.phone() ? [] : sides(); track side.id) {
        <p-button size="small" [severity]="desk.side() === side.id ? 'primary' : 'secondary'" [text]="true" [icon]="side.icon" [label]="side.many ? '' + side.many : undefined" [ariaLabel]="side.name" [title]="side.name" [ariaPressed]="desk.side() === side.id" (onClick)="desk.side.set(desk.side() === side.id ? null : side.id)" />
      }
      @if (writes()) { <p-button size="small" [icon]="screen.phone() ? 'pi pi-pencil' : undefined" [label]="screen.phone() ? undefined : 'Edit'" ariaLabel="Edit" (onClick)="desk.page(own.id, { mode: 'write' })" /> }
    }
    <p-button size="small" severity="secondary" [text]="true" icon="pi pi-ellipsis-h" ariaLabel="More for this page" title="More" (onClick)="menu.toggle($event)" />
    <p-menu #menu popup appendTo="body" [model]="items()" />
  `,
  styles: `:host { display: flex; align-items: center; gap: 0.25rem; } p-menu { display: contents; }`,
})
export class PageActions {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly talk = inject(Talk);
  private readonly pageMenu = inject(PageMenu);
  protected readonly screen = injectScreen();
  readonly doc = input.required<Doc>();
  protected readonly writes = computed(() => this.pages.may(this.doc(), 'write'));
  protected readonly sides = computed<readonly { readonly id: Side; readonly name: string; readonly icon: string; readonly many: number }[]>(() => [
    { id: 'contents', name: 'Contents', icon: 'pi pi-list', many: 0 },
    { id: 'talk', name: 'Comments on the text', icon: 'pi pi-comment', many: this.talk.open(this.doc()) },
    { id: 'about', name: 'About this page', icon: 'pi pi-info-circle', many: 0 },
  ]);
  /** On a phone there is no room for the buttons, so what they open is in the menu. */
  protected readonly items = computed<MenuItem[]>(() => [
    ...(this.screen.phone() && this.doc().state === 'live' ? [...this.sides().map(({ id, name, icon, many }) => ({ label: many ? `${name} (${many})` : name, icon, command: () => this.desk.side.set(id) })), { separator: true }] : []),
    ...this.pageMenu.of(this.doc()),
  ]);
}
