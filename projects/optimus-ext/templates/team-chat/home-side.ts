import { Component, computed, inject } from '@angular/core';
import { Badge } from '@openng/optimus-ui/badge';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { ME } from './model';
import { Menus } from './menus';
import { Messages, gist } from './messages';
import { Face, Tool } from './parts';
import { FRIENDS_PAGE, Places } from './places';
import { View } from './view';

/** Home: your friends, and the people you write with, the last one on top. */
@Component({
  selector: 'ox-team-chat-home',
  imports: [Badge, Face, OxContextMenuTrigger, Tool],
  template: `
    <button type="button" class="find" (click)="view.switcher.set(true)"><i class="pi pi-search" aria-hidden="true"></i>Find a person or channel</button>
    <nav aria-label="Home">
      <button type="button" class="row" [attr.aria-current]="places.roomId() === page ? 'page' : null" (click)="view.go(page)">
        <i class="pi pi-users" aria-hidden="true"></i><span class="name">Friends</span>
        @if (asked()) {
          <p-badge severity="danger" [value]="asked()" />
        }
      </button>
      <h3>Direct messages <ox-team-chat-tool icon="pi pi-plus" label="New message" (click)="view.switcher.set(true)" /></h3>
      @for (row of rows(); track row.id) {
        <button type="button" class="row" [class.unread]="row.count" [attr.aria-current]="places.roomId() === row.id ? 'page' : null" [oxContextMenuTrigger]="row.menu" (click)="view.go(row.id)">
          <ox-team-chat-face [id]="row.id" [presence]="true" />
          <span class="words"><span class="name">{{ row.name }}</span><span class="last">{{ row.last }}</span></span>
          @if (row.count) {
            <p-badge severity="danger" [value]="row.count" />
          }
        </button>
      } @empty {
        <p>No conversations yet. Choose a friend to write to.</p>
      }
    </nav>
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    .find { display: flex; flex: none; align-items: center; gap: 0.5rem; margin: 0.625rem 0.75rem; padding: 0.4375rem 0.75rem; border: 1px solid var(--p-form-field-border-color); border-radius: var(--p-content-border-radius); background: var(--p-form-field-background); color: var(--p-form-field-placeholder-color); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .find:hover { border-color: var(--p-form-field-hover-border-color); }
    nav { flex: 1; padding: 0.25rem 0.5rem; overflow-y: auto; }
    h3 { display: flex; align-items: center; justify-content: space-between; margin: 0.75rem 0 0.25rem; padding-inline-start: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    .row { display: flex; align-items: center; gap: 0.75rem; box-sizing: border-box; width: 100%; padding: 0.4375rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; text-align: start; cursor: pointer; }
    .row > .pi { width: 2rem; text-align: center; }
    .row:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    .row[aria-current] { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .unread .name { color: var(--p-text-color); font-weight: 600; }
    .words { display: grid; flex: 1; min-width: 0; }
    .name { flex: 1; }
    .name, .last { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .last { font-size: 0.8125rem; opacity: 0.8; }
    p { margin: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
  `,
})
export class HomeSide {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  private readonly messages = inject(Messages);
  private readonly menus = inject(Menus);
  protected readonly page = FRIENDS_PAGE;
  protected readonly asked = computed(() => Object.values(this.places.friends()).filter((friend) => friend === 'incoming').length);
  protected readonly rows = computed(() =>
    this.places.directs().map((id) => {
      const last = this.messages.of(id).at(-1);
      const menu = {
        show: (at: MouseEvent) => {
          at.preventDefault();
          this.view.menu.set({ items: this.menus.person(id), at });
        },
      };
      return { id, menu, name: this.places.person(id).name, count: this.messages.news(id).mentions, last: last ? `${last.authorId === ME ? 'You: ' : ''}${gist(last)}` : this.places.person(id).status ?? '' };
    }),
  );
}
