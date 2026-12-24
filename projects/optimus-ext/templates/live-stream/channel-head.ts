import { Component, computed, inject, input } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Channels } from './channels';
import { Menus } from './menus';
import { ME, shortCount } from './model';
import { Count, Face, Tags, Tool } from './parts';
import { View } from './view';

/** Under the player: whose stream it is, what it is about, and what you can do with it. */
@Component({
  selector: 'ox-live-stream-head',
  imports: [ButtonModule, Count, Face, Tags, Tool],
  template: `
    <ox-live-stream-face class="face" [name]="channel().name" size="3.5rem" [live]="channel().viewers > 0" />
    <div class="words">
      <div class="name"><strong>{{ channel().name }}</strong>@if (channel().verified) { <i class="pi pi-verified" role="img" aria-label="Verified"></i> }</div>
      <h1 [attr.title]="channel().title">{{ channel().title }}</h1>
      <div class="facts">
        <button type="button" (click)="view.go({ page: 'category', id: channel().categoryId })">{{ category() }}</button>
        <ox-live-stream-tags [tags]="channel().tags" />
      </div>
    </div>
    <div class="side">
      <div class="buttons">
        @if (mine()) {
          <p-button severity="secondary" icon="pi pi-pencil" label="Edit" (onClick)="view.dialog.set({ kind: 'info' })" />
          <p-button icon="pi pi-video" [label]="channel().viewers ? 'Your stream' : 'Go live'" (onClick)="view.go({ page: 'dashboard' })" />
        } @else {
          @if (followed(); as bell) {
            <ox-live-stream-tool class="bell" [icon]="bell === 'off' ? 'pi pi-bell-slash' : 'pi pi-bell'" label="When to tell you" (click)="menu($event, 'bell')" />
            <p-button class="following" severity="secondary" icon="pi pi-heart-fill" label="Following" (onClick)="menus.unfollow(channel())" />
          } @else {
            <p-button severity="secondary" icon="pi pi-heart" label="Follow" (onClick)="menus.follow(channel())" />
          }
          <p-button class="subscribe" [icon]="subscription() ? 'pi pi-star-fill' : 'pi pi-star'" [severity]="subscription() ? 'secondary' : 'primary'" [label]="subscription() ? 'Subscribed' : 'Subscribe'" (onClick)="view.dialog.set({ kind: 'subscribe', channelId: channel().id })" />
        }
      </div>
      <div class="more">
        @if (channel().viewers) { <ox-live-stream-count [viewers]="channel().viewers" [long]="true" /> }
        <span>{{ short(channel().followers) }} followers</span>
        <ox-live-stream-tool icon="pi pi-share-alt" label="Share" (click)="view.dialog.set({ kind: 'share', name: channel().name, path: channel().id })" />
        <ox-live-stream-tool icon="pi pi-ellipsis-v" label="More" (click)="menu($event, 'more')" />
      </div>
    </div>
  `,
  styles: `
    :host { display: flex; align-items: flex-start; gap: 1rem; padding: 1.125rem 1.5rem 0.75rem; }
    .face { margin: 0.25rem; }
    .words { display: grid; flex: 1; gap: 0.25rem; min-width: 0; }
    .name { display: flex; align-items: center; gap: 0.375rem; }
    .name i { color: var(--p-primary-color); font-size: 0.875rem; }
    h1 { margin: 0; font-size: 1.125rem; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
    .facts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; margin-top: 0.25rem; }
    .facts button { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; font-size: 0.875rem; font-weight: 500; cursor: pointer; }
    .facts button:hover { text-decoration: underline; }
    .side { display: grid; flex: none; justify-items: end; gap: 0.375rem; }
    .buttons, .more { display: flex; align-items: center; gap: 0.5rem; }
    .more { gap: 0.25rem; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .more span { margin-inline: 0.5rem 0.25rem; }
    .more ox-live-stream-count { color: var(--p-red-500); font-weight: 500; }
    /* Above a chat in a narrow window: one line. */
    @media (max-width: 62rem) {
      :host(.brief) { flex-wrap: nowrap; align-items: center; padding-block: 0.5rem 0.25rem; }
      :host(.brief) :is(.facts, .more) { display: none; }
      :host(.brief) .words { gap: 0; }
      :host(.brief) .side { flex-basis: auto; }
      :host(.brief) h1 { overflow: hidden; font-size: 0.875rem; font-weight: 400; text-overflow: ellipsis; white-space: nowrap; }
      :host(.brief) .bell { display: none; }
      :host(.brief) .name strong { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    }
    /* No room for two buttons: the next step only. */
    @container watch (max-width: 30rem) { :host(.brief) :is(.following, .buttons:not(:has(.following)) .subscribe) { display: none; } }
    @container watch (max-width: 44rem) {
      :host { flex-wrap: wrap; gap: 0.75rem; padding: 0.875rem 1rem 0.5rem; }
      .face { --size: 2.75rem !important; }
      .side { display: flex; flex-wrap: wrap-reverse; flex-basis: 100%; justify-content: space-between; }
      .more { margin-inline-start: -0.25rem; }
    }
  `,
})
export class ChannelHead {
  private readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly menus = inject(Menus);
  readonly id = input.required<string>();
  protected readonly short = shortCount;
  protected readonly channel = computed(() => this.channels.of(this.id()));
  protected readonly category = computed(() => this.channels.category(this.channel().categoryId).name);
  protected readonly mine = computed(() => this.id() === ME);
  protected readonly followed = computed(() => this.channels.followed()[this.id()]);
  protected readonly subscription = computed(() => this.channels.subscriptions()[this.id()]);

  protected menu(event: Event, kind: 'bell' | 'more'): void {
    this.view.menu.set({ items: kind === 'bell' ? this.menus.bell(this.channel()) : this.menus.channel(this.channel()), at: event.currentTarget as HTMLElement });
  }
}
