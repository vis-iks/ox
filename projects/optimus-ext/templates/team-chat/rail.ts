import { Component, computed, inject } from '@angular/core';
import { Avatar } from '@openng/optimus-ui/avatar';
import { Badge } from '@openng/optimus-ui/badge';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { OxNameColor } from 'optimus-ext/name-color';
import { HOME, type Space } from './model';
import { Menus } from './menus';
import { Messages } from './messages';
import { Places, roomsOf } from './places';
import { View } from './view';

/** Your spaces at the edge, with what is new in them; home, with your conversations, on top. */
@Component({
  selector: 'ox-team-chat-rail',
  imports: [Avatar, Badge, OxContextMenuTrigger, OxNameColor, Tooltip],
  template: `
    <button type="button" aria-label="Friends and messages" pTooltip="Friends and messages" [attr.aria-current]="places.atHome() || null" (click)="menus.home()">
      <span class="tile home"><i class="pi pi-comments" aria-hidden="true"></i></span>
      @if (atHome(); as count) {
        <p-badge severity="danger" [value]="count" />
      }
    </button>
    <span class="line" aria-hidden="true"></span>
    @for (space of spaces(); track space.own.id) {
      <button type="button" [attr.aria-label]="space.own.name + (space.mentions ? ', ' + space.mentions + ' mentions' : space.unread ? ', unread' : '')" [pTooltip]="space.own.name" [attr.aria-current]="space.own.id === places.spaceId() || null" [class.unread]="space.unread" [oxContextMenuTrigger]="space.menu" (click)="view.enter(space.own.id)">
        <p-avatar class="tile" [label]="space.own.name.charAt(0)" [oxNameColor]="space.own.name" />
        @if (space.mentions) {
          <p-badge severity="danger" [value]="space.mentions" />
        }
      </button>
    }
    <button type="button" aria-label="New space" pTooltip="New space" (click)="view.dialog.set({ kind: 'space' })"><span class="tile add"><i class="pi pi-plus" aria-hidden="true"></i></span></button>
  `,
  host: { role: 'navigation', 'aria-label': 'Spaces' },
  styles: `
    :host { display: flex; flex: none; flex-direction: column; align-items: center; gap: 0.5rem; box-sizing: border-box; width: 4.25rem; padding: 0.75rem 0; overflow: hidden auto; border-inline-end: 1px solid var(--p-content-border-color); scrollbar-width: none; }
    button { position: relative; display: flex; justify-content: center; width: 100%; padding: 0; border: 0; background: none; color: inherit; cursor: pointer; }
    .tile { display: grid; place-items: center; width: 2.75rem; height: 2.75rem; border-radius: var(--p-border-radius-xl); font-size: 1.125rem; font-weight: 600; }
    .home { background: var(--p-highlight-background); color: var(--p-highlight-color); }
    .add { border: 1px dashed var(--p-content-border-color); box-sizing: border-box; color: var(--p-text-muted-color); }
    .home .pi, .add .pi { font-size: 1.125rem; }
    button:hover .add { border-color: var(--p-primary-color); color: var(--p-primary-color); }
    /* The mark at the edge: short for something new, long for the open one. */
    button::before { position: absolute; top: 50%; left: 0; width: 0.25rem; height: 0; border-start-end-radius: 0.25rem; border-end-end-radius: 0.25rem; background: var(--p-text-color); transform: translateY(-50%); transition: height 0.15s; content: ''; }
    .unread::before { height: 0.5rem; }
    button:hover::before { height: 1.25rem; }
    button[aria-current]::before { height: 2.25rem; background: var(--p-primary-color); }
    button:last-child::before { display: none; }
    button:focus-visible { outline: none; }
    button:focus-visible .tile { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    p-badge { position: absolute; right: 0.375rem; bottom: -0.25rem; box-shadow: 0 0 0 2px var(--p-content-background); }
    .line { width: 2rem; border-top: 1px solid var(--p-content-border-color); }
    @media (prefers-reduced-motion: reduce) { button::before { transition: none; } }
  `,
})
export class Rail {
  protected readonly places = inject(Places);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  private readonly messages = inject(Messages);
  protected readonly home = HOME;
  protected readonly atHome = computed(() => this.places.directs().reduce((sum, id) => sum + this.messages.news(id).mentions, 0));
  protected readonly spaces = computed(() =>
    this.places.spaces().map((own) => {
      const news = roomsOf(own).map((room) => ({ ...this.messages.news(room.id), muted: room.muted }));
      return { own, menu: this.menuOf(own), unread: news.some((room) => room.unread && !room.muted), mentions: news.reduce((sum, room) => sum + room.mentions, 0) };
    }),
  );

  private menuOf(space: Space) {
    return {
      show: (at: MouseEvent) => {
        at.preventDefault();
        this.view.menu.set({ items: this.menus.space(space, space.id === this.places.spaceId()), at });
      },
    };
  }
}
