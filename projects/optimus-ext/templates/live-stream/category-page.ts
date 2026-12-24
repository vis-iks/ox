import { Component, computed, inject, input, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { LiveList } from './browse-page';
import { VideoCard } from './cards';
import { Channels } from './channels';
import { ME, shortCount } from './model';
import { PAGE_STYLES } from './page-styles';
import { Tags } from './parts';
import { cover } from './pictures';
import { View } from './view';

/** One category: who is live in it, and its videos and clips. */
@Component({
  selector: 'ox-live-stream-category',
  imports: [ButtonModule, LiveList, TabsModule, Tags, VideoCard],
  template: `
    <div class="page">
      <header>
        <img [src]="picture()" alt="" />
        <div class="words">
          <h1>{{ category().name }}</h1>
          <span class="muted">{{ short(viewers()) }} watching · {{ short(category().followers) }} followers</span>
          <ox-live-stream-tags [tags]="category().tags" />
          <div class="buttons">
            <p-button size="small" [severity]="liked() ? 'secondary' : 'primary'" [icon]="liked() ? 'pi pi-heart-fill' : 'pi pi-heart'" [label]="liked() ? 'Following' : 'Follow'" (onClick)="like()" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-share-alt" label="Share" (onClick)="view.dialog.set({ kind: 'share', name: category().name, path: 'category/' + category().id })" />
          </div>
        </div>
      </header>
      <p-tabs [value]="tab()" (valueChange)="tab.set($any($event))">
        <p-tablist><p-tab value="live">Live channels</p-tab><p-tab value="broadcast">Videos</p-tab><p-tab value="clip">Clips</p-tab></p-tablist>
      </p-tabs>
      @if (tab() === 'live') {
        <ox-live-stream-live [categoryId]="id()" />
      } @else {
        <div class="cards">
          @for (item of videos(); track item.recording.id) { <ox-live-stream-video [channel]="item.channel" [recording]="item.recording" [owner]="true" /> } @empty { <span class="muted">Nothing here yet.</span> }
        </div>
      }
    </div>
  `,
  styles: `
    ${PAGE_STYLES}
    .page { gap: 1.25rem; }
    header { display: flex; align-items: flex-end; gap: 1.25rem; }
    img { width: 7.5rem; aspect-ratio: 3 / 4; border-radius: var(--p-content-border-radius); object-fit: cover; }
    .words { display: grid; gap: 0.625rem; min-width: 0; }
    .buttons { display: flex; gap: 0.5rem; }
  `,
})
export class CategoryPage {
  private readonly channels = inject(Channels);
  protected readonly view = inject(View);
  readonly id = input.required<string>();
  protected readonly short = shortCount;
  protected readonly tab = signal<'live' | 'broadcast' | 'clip'>('live');
  protected readonly category = computed(() => this.channels.category(this.id()));
  protected readonly picture = computed(() => cover(this.category().scene, this.category().hue));
  protected readonly viewers = computed(() => this.channels.viewersIn(this.id()));
  protected readonly liked = computed(() => this.channels.liked().has(this.id()));
  protected readonly videos = computed(() => this.channels.all().filter((channel) => channel.categoryId === this.id() && channel.id !== ME).flatMap((channel) => channel.recordings.filter((recording) => recording.kind === this.tab()).map((recording) => ({ channel, recording }))).sort((a, b) => b.recording.views - a.recording.views));

  protected like(): void {
    const id = this.id();
    const { name } = this.category();
    const on = !this.liked();
    this.channels.like(id);
    this.view.undo(on ? `You follow ${name}` : `You no longer follow ${name}`, () => this.channels.like(id));
  }
}
