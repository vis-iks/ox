import { Component, computed, inject, input } from '@angular/core';
import { OxMediaCard } from 'optimus-ext/media-card';
import { Channels } from './channels';
import { Menus } from './menus';
import { type Category, type Channel, type Recording, clock, daysAgo, shortCount } from './model';
import { Face, Tool } from './parts';
import { cover, scene } from './pictures';
import { View } from './view';

/** A channel that is live, as a card. */
@Component({
  selector: 'ox-live-stream-card',
  imports: [Face, OxMediaCard, Tool],
  template: `
    <ox-media-card [live]="channel().viewers > 0" [badge]="channel().viewers ? watching() : 'Not live'" [title]="channel().title" [image]="image()" [owner]="channel().name" [detail]="detail()" (onOpen)="view.channel(channel().id)" (contextmenu)="menu($event)">
      <ox-live-stream-face oxMediaCardAvatar [name]="channel().name" size="2.25rem" />
      <ox-live-stream-tool oxMediaCardActions icon="pi pi-ellipsis-v" [label]="'More about ' + channel().name" (click)="more($event)" />
    </ox-media-card>
  `,
  styles: `:host { display: block; min-width: 0; }`,
})
export class StreamCard {
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  private readonly menus = inject(Menus);
  readonly channel = input.required<Channel>();
  protected readonly watching = computed(() => `Live · ${shortCount(this.channel().viewers)}`);
  protected readonly category = computed(() => this.channels.category(this.channel().categoryId));
  protected readonly image = computed(() => scene(this.category().scene, this.channel().hue));
  protected readonly detail = computed(() => [this.category().name, ...this.channel().tags.slice(0, 2)].join(' · '));

  protected menu(event: MouseEvent): void {
    event.preventDefault();
    this.view.menu.set({ items: this.menus.channel(this.channel()), at: event });
  }

  protected more(event: Event): void {
    this.view.menu.set({ items: this.menus.channel(this.channel()), at: event.currentTarget as HTMLElement });
  }
}

/** A past broadcast, highlight or clip, as a card. */
@Component({
  selector: 'ox-live-stream-video',
  imports: [Face, OxMediaCard, Tool],
  template: `
    <ox-media-card [badge]="length()" [title]="recording().title" [image]="image()" [owner]="owner() ? channel().name : null" [detail]="detail()" [progress]="progress()" (onOpen)="open()" (contextmenu)="menu($event)">
      @if (owner()) {
        <ox-live-stream-face oxMediaCardAvatar [name]="channel().name" size="2.25rem" />
      }
      <ox-live-stream-tool oxMediaCardActions icon="pi pi-ellipsis-v" [label]="'More about ' + recording().title" (click)="more($event)" />
    </ox-media-card>
  `,
  styles: `:host { display: block; min-width: 0; }`,
})
export class VideoCard {
  private readonly view = inject(View);
  private readonly channels = inject(Channels);
  private readonly menus = inject(Menus);
  readonly channel = input.required<Channel>();
  readonly recording = input.required<Recording>();
  /** Say whose it is, where that is not clear from the page. */
  readonly owner = input(false);
  protected readonly length = computed(() => clock(this.recording().seconds));
  protected readonly image = computed(() => scene(this.channels.category(this.channel().categoryId).scene, this.recording().hue));
  protected readonly detail = computed(() => {
    const { by, daysAgo: days, views } = this.recording();
    return [by ? `Clip by ${by}` : null, `${shortCount(views)} views`, daysAgo(days)].filter(Boolean).join(' · ');
  });
  protected readonly progress = computed(() => {
    const seen = this.channels.seen()[this.recording().id];
    return seen ? seen / this.recording().seconds : null;
  });

  protected open(): void {
    this.view.go({ page: 'channel', id: this.channel().id, recording: this.recording().id });
  }

  protected menu(event: MouseEvent): void {
    event.preventDefault();
    this.view.menu.set({ items: this.menus.recording(this.channel(), this.recording()), at: event });
  }

  protected more(event: Event): void {
    this.view.menu.set({ items: this.menus.recording(this.channel(), this.recording()), at: event.currentTarget as HTMLElement });
  }
}

/** A category, as an upright cover. */
@Component({
  selector: 'ox-live-stream-cover',
  imports: [OxMediaCard],
  template: `<ox-media-card [ratio]="3 / 4" [title]="category().name" [image]="image()" [detail]="watching()" (onOpen)="view.go({ page: 'category', id: category().id })" />`,
  styles: `:host { display: block; min-width: 0; }`,
})
export class CategoryCard {
  protected readonly view = inject(View);
  private readonly channels = inject(Channels);
  readonly category = input.required<Category>();
  protected readonly image = computed(() => cover(this.category().scene, this.category().hue));
  protected readonly watching = computed(() => {
    const viewers = this.channels.viewersIn(this.category().id);
    return viewers ? `${shortCount(viewers)} watching` : 'Nobody live';
  });
}
