import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { Channels } from './channels';
import { Menus } from './menus';
import type { Channel } from './model';
import { Count, Face, Tool } from './parts';
import { Prefs } from './prefs';
import { View } from './view';

const FIRST = 5;

/** The channels you follow, live ones first, and others that are live. Folds to pictures only. */
@Component({
  selector: 'ox-live-stream-side',
  imports: [ButtonModule, Count, Face, NgTemplateOutlet, Tool, Tooltip],
  template: `
    <section aria-label="Channels you follow">
      <div class="head">
        @if (open()) { <h2>Following</h2> }
        <ox-live-stream-tool side="bottom" [icon]="open() ? 'pi pi-angle-double-left' : 'pi pi-angle-double-right'" [label]="open() ? 'Fold the list' : 'Open the list'" (click)="prefs.sideOpen.set(!open())" />
      </div>
      @for (channel of followed(); track channel.id) {
        <ng-container *ngTemplateOutlet="row; context: { $implicit: channel }" />
      } @empty {
        @if (open()) { <p>Follow a channel and it stays here.</p> }
      }
      @if (open() && channels.mine().length > first) {
        <p-button size="small" [text]="true" [label]="all() ? 'Show less' : 'Show ' + (channels.mine().length - first) + ' more'" (onClick)="all.set(!all())" />
      }
    </section>
    <section aria-label="Live now">
      <div class="head">
        @if (open()) { <h2>You may like</h2> } @else { <i class="pi pi-video" aria-hidden="true"></i> }
      </div>
      @for (channel of others(); track channel.id) {
        <ng-container *ngTemplateOutlet="row; context: { $implicit: channel }" />
      }
    </section>
    <ng-template #row let-channel>
      <button type="button" class="row" [class.off]="!channel.viewers" [attr.aria-current]="here() === channel.id ? 'page' : null" [attr.aria-label]="open() ? null : channel.name" [pTooltip]="tip(channel)" tooltipPosition="right" [showDelay]="400" (click)="view.channel(channel.id)" (contextmenu)="menu($event, channel)">
        <ox-live-stream-face [name]="channel.name" size="2rem" [live]="!open() && channel.viewers > 0" />
        @if (open()) {
          <span class="words"><span class="name">{{ channel.name }}</span><span class="kind">{{ channel.viewers ? channels.category(channel.categoryId).name : channel.hosts ? 'Shows ' + channels.of(channel.hosts).name : 'Not live' }}</span></span>
          @if (channel.viewers) { <ox-live-stream-count [viewers]="channel.viewers" /> }
        }
      </button>
    </ng-template>
  `,
  host: { '[class.folded]': '!open()' },
  styles: `
    :host { display: flex; flex: none; flex-direction: column; gap: 1rem; box-sizing: border-box; width: 15.5rem; padding: 0.75rem 0.5rem; border-inline-end: 1px solid var(--p-content-border-color); overflow: hidden auto; scrollbar-width: thin; }
    :host(.folded) { width: 3.75rem; }
    section { display: grid; gap: 0.125rem; }
    .head { display: flex; align-items: center; justify-content: space-between; min-height: 2.25rem; padding-inline-start: 0.5rem; }
    :host(.folded) .head { justify-content: center; padding: 0; color: var(--p-text-muted-color); }
    h2 { margin: 0; font-size: 0.875rem; font-weight: 600; }
    p { margin: 0; padding: 0.25rem 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .row { display: flex; align-items: center; gap: 0.625rem; min-width: 0; padding: 0.375rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    :host(.folded) .row { justify-content: center; padding: 0.375rem 0; }
    .row:hover { background: var(--p-content-hover-background); }
    .row[aria-current] { background: var(--p-highlight-background); }
    .row:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .off ox-live-stream-face { opacity: 0.55; filter: grayscale(0.7); }
    .words { display: grid; flex: 1; min-width: 0; line-height: 1.3; }
    .name, .kind { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .name { font-weight: 500; }
    .off .name { color: var(--p-text-muted-color); font-weight: 400; }
    .kind { color: var(--p-text-muted-color); font-size: 0.8125rem; }
    p-button { justify-self: start; }
  `,
})
export class Side {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly prefs = inject(Prefs);
  private readonly menus = inject(Menus);
  protected readonly first = FIRST;
  protected readonly all = signal(false);
  protected readonly open = this.prefs.sideOpen;
  protected readonly followed = computed(() => this.channels.mine().slice(0, this.all() ? undefined : FIRST));
  protected readonly others = computed(() => this.channels.recommended().slice(0, FIRST));
  protected readonly here = computed(() => {
    const place = this.view.place();
    return place.page === 'channel' ? place.id : null;
  });

  protected tip(channel: Channel): string {
    return channel.viewers || !this.open() ? `${this.open() ? '' : `${channel.name}: `}${channel.viewers ? channel.title : 'not live'}` : '';
  }

  protected menu(event: MouseEvent, channel: Channel): void {
    event.preventDefault();
    this.view.menu.set({ items: this.menus.channel(channel), at: event });
  }
}
