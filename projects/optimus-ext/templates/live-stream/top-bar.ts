import { Component, computed, inject, signal, viewChild } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Badge } from '@openng/optimus-ui/badge';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { Broadcast } from './broadcast';
import { Channels, type Told } from './channels';
import { ME, type Place } from './model';
import { Face, Tool, fullDate, when } from './parts';
import { SearchBox } from './search-box';
import { View } from './view';
import { Whispers } from './whispers';

const PLACES: readonly { readonly label: string; readonly icon: string; readonly place: Place }[] = [
  { label: 'Home', icon: 'pi pi-home', place: { page: 'home' } },
  { label: 'Following', icon: 'pi pi-heart', place: { page: 'following' } },
  { label: 'Browse', icon: 'pi pi-th-large', place: { page: 'browse', tab: 'categories' } },
  { label: 'Go live', icon: 'pi pi-video', place: { page: 'dashboard' } },
];

/** The places at the top, or as `bottom` under a narrow window. */
@Component({
  selector: 'ox-live-stream-places',
  template: `
    @for (item of places; track item.label) {
      <button type="button" [attr.aria-current]="view.place().page === item.place.page ? 'page' : null" (click)="view.go(item.place)"><i [class]="item.icon" aria-hidden="true"></i>{{ item.label }}</button>
    }
  `,
  host: { role: 'navigation', 'aria-label': 'Places' },
  styles: `
    :host { display: flex; gap: 0.25rem; }
    button { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-text-muted-color); font: inherit; font-weight: 500; white-space: nowrap; cursor: pointer; }
    button:hover { background: var(--p-content-hover-background); color: var(--p-text-color); }
    button[aria-current] { color: var(--p-primary-color); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    @media (max-width: 48rem) {
      :host { gap: 0; padding: 0.25rem; border-top: 1px solid var(--p-content-border-color); }
      button { flex: 1; flex-direction: column; gap: 0.25rem; padding: 0.5rem 0.25rem; font-size: 0.75rem; }
      i { font-size: 1.125rem; }
    }
  `,
})
export class Places {
  protected readonly view = inject(View);
  protected readonly places = PLACES;
}

/** Places, search, what you were told, whispers, and your own menu. */
@Component({
  selector: 'ox-live-stream-top',
  imports: [Badge, ButtonModule, Face, Menu, OxFocusBack, Places, Popover, SearchBox, Tool],
  template: `
    <ox-live-stream-places class="wide" />
    <ox-live-stream-search />
    <div class="end">
      <span class="with"><ox-live-stream-tool side="bottom" icon="pi pi-bell" [label]="fresh() ? 'News, ' + fresh() + ' new' : 'News'" (click)="told.toggle($event)" />@if (fresh()) { <p-badge aria-hidden="true" severity="danger" badgeSize="small" [value]="fresh()" /> }</span>
      <span class="with"><ox-live-stream-tool side="bottom" icon="pi pi-envelope" [label]="whispers.unread().size ? 'Whispers, ' + whispers.unread().size + ' new' : 'Whispers'" [on]="view.whisper() !== null" (click)="view.whisper.set(view.whisper() === null ? '' : null)" />@if (whispers.unread().size) { <p-badge aria-hidden="true" severity="danger" badgeSize="small" [value]="whispers.unread().size" /> }</span>
      <button type="button" class="me" aria-label="Your menu" aria-haspopup="menu" (click)="menu.toggle($event)"><ox-live-stream-face [name]="me" [live]="broadcast.state() === 'live'" /></button>
    </div>
    <p-menu #menu appendTo="body" [popup]="true" [model]="items()" />
    <p-popover #told ariaLabel="News" (onShow)="before.set(channels.toldUpTo())" (onHide)="read()">
      <div class="told">
        <div class="line"><strong>News</strong>@if (channels.told().length) { <p-button size="small" [text]="true" severity="secondary" label="Clear all" (onClick)="clear()" /> }</div>
        @for (item of channels.told(); track item.id) {
          <button type="button" [class.new]="item.id > before()" (click)="go(item)"><i [class]="item.icon" aria-hidden="true"></i><span>{{ item.text }}<small [attr.title]="date(item.at)">{{ ago(item.at) }}</small></span></button>
        } @empty {
          <p>Nothing new. When a channel you follow goes live, it says so here.</p>
        }
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: grid; flex: none; grid-template-columns: 1fr minmax(12rem, 26rem) 1fr; align-items: center; gap: 1rem; height: 3.5rem; box-sizing: border-box; padding: 0 1rem 0 0.75rem; border-bottom: 1px solid var(--p-content-border-color); }
    p-menu, p-popover { position: absolute; }
    .end { display: flex; align-items: center; justify-content: flex-end; gap: 0.5rem; }
    .with { position: relative; display: inline-flex; }
    p-badge { position: absolute; top: -0.25rem; right: -0.375rem; pointer-events: none; }
    .me { display: inline-flex; margin-inline-start: 0.375rem; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
    .me:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .told { display: grid; gap: 0.125rem; width: min(21rem, 80vw); max-height: 26rem; overflow-y: auto; }
    .line { display: flex; align-items: center; justify-content: space-between; min-height: 2.25rem; padding-inline-start: 0.5rem; }
    .told button { display: flex; gap: 0.75rem; padding: 0.625rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; line-height: 1.4; text-align: start; cursor: pointer; }
    .told button:hover, .told button:focus-visible { background: var(--p-content-hover-background); outline: none; }
    .told i { margin-top: 0.1875rem; color: var(--p-text-muted-color); }
    .new i { color: var(--p-primary-color); }
    .new span { font-weight: 500; }
    small { display: block; color: var(--p-text-muted-color); font-size: 0.8125rem; font-weight: 400; }
    p { margin: 0; padding: 0.25rem 0.5rem 0.5rem; color: var(--p-text-muted-color); }
    @media (max-width: 68rem) { :host { grid-template-columns: auto minmax(8rem, 1fr) auto; } }
    @media (max-width: 48rem) { :host { grid-template-columns: 1fr auto; } .wide { display: none; } }
  `,
})
export class TopBar {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly whispers = inject(Whispers);
  protected readonly broadcast = inject(Broadcast);
  private readonly box = viewChild.required(SearchBox);
  private readonly panel = viewChild.required(Popover);
  protected readonly me = 'You';
  protected readonly ago = when;
  protected readonly date = fullDate;
  /** What was read before you opened the list: the rest stays marked while it is open. */
  protected readonly before = signal(0);
  protected readonly fresh = computed(() => this.channels.told().filter((item) => item.id > this.channels.toldUpTo()).length);
  protected readonly items = computed<MenuItem[]>(() => [
    { label: 'Your channel', icon: 'pi pi-user', command: () => this.view.channel(ME) },
    { label: this.broadcast.state() === 'live' ? 'Your stream' : 'Go live', icon: 'pi pi-video', command: () => this.view.go({ page: 'dashboard' }) },
    { separator: true },
    { label: 'Subscriptions', icon: 'pi pi-star', command: () => this.view.go({ page: 'following' }) },
    { label: 'Settings', icon: 'pi pi-cog', command: () => this.view.dialog.set({ kind: 'settings' }) },
  ]);

  search(): void {
    this.box().focus();
  }

  protected go(item: Told): void {
    this.panel().hide();
    if (item.channelId) this.view.channel(item.channelId);
  }

  protected read(): void {
    this.channels.toldUpTo.set(Math.max(this.channels.toldUpTo(), ...this.channels.told().map((item) => item.id)));
  }

  protected clear(): void {
    const all = this.channels.told();
    this.read();
    this.channels.told.set([]);
    this.panel().hide();
    this.view.undo('The list is empty', () => this.channels.told.update((now) => [...now, ...all]));
  }
}
