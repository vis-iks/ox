import { Component, computed, inject, signal } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { CategoryCard, StreamCard, VideoCard } from './cards';
import { Channels } from './channels';
import { PAGE_STYLES } from './page-styles';
import { Count, Face, Tags } from './parts';
import { scene } from './pictures';
import { View } from './view';

/** What is on now: one stream up front, then the ones for you, categories and clips. */
@Component({
  selector: 'ox-live-stream-home',
  imports: [ButtonModule, CategoryCard, Count, Face, StreamCard, Tags, VideoCard],
  template: `
    <div class="page">
      @if (front(); as channel) {
        <section class="front" aria-label="Up front">
          <button type="button" class="picture" [attr.aria-label]="'Watch ' + channel.name" (click)="view.channel(channel.id)"><img [src]="picture()" alt="" /><span class="play"><i class="pi pi-play" aria-hidden="true"></i></span></button>
          <div class="words">
            <div class="who"><ox-live-stream-face [name]="channel.name" size="3rem" [live]="true" /><span class="names"><strong>{{ channel.name }}</strong><button type="button" class="kind" (click)="view.go({ page: 'category', id: channel.categoryId })">{{ channels.category(channel.categoryId).name }}</button></span><ox-live-stream-count [viewers]="channel.viewers" /></div>
            <h1>{{ channel.title }}</h1>
            <ox-live-stream-tags [tags]="channel.tags" />
            <p>{{ channel.about }}</p>
            <div class="foot">
              <p-button icon="pi pi-play" label="Watch" (onClick)="view.channel(channel.id)" />
              <span class="steps">
                <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-left" ariaLabel="Previous stream" (onClick)="step(-1)" />
                <span>{{ at() + 1 }} of {{ fronts().length }}</span>
                <p-button severity="secondary" [text]="true" [rounded]="true" icon="pi pi-chevron-right" ariaLabel="Next stream" (onClick)="step(1)" />
              </span>
            </div>
          </div>
        </section>
      }
      @if (mine().length) {
        <section>
          <div class="line"><h2>Channels you follow</h2><p-button size="small" [text]="true" label="Show all" (onClick)="view.go({ page: 'following' })" /></div>
          <div class="cards one">
            @for (channel of mine(); track channel.id) { <ox-live-stream-card [channel]="channel" /> }
          </div>
        </section>
      }
      @if (started().length) {
        <section>
          <div class="line"><h2>Go on watching</h2></div>
          <div class="cards one">
            @for (item of started(); track item.recording.id) { <ox-live-stream-video [channel]="item.channel" [recording]="item.recording" [owner]="true" /> }
          </div>
        </section>
      }
      <section>
        <div class="line"><h2>Categories</h2><p-button size="small" [text]="true" label="Show all" (onClick)="view.go({ page: 'browse', tab: 'categories' })" /></div>
        <div class="covers">
          @for (category of categories(); track category.id) { <ox-live-stream-cover [category]="category" /> }
        </div>
      </section>
      <section>
        <div class="line"><h2>You may like</h2><p-button size="small" [text]="true" label="Show all" (onClick)="view.go({ page: 'browse', tab: 'channels' })" /></div>
        <div class="cards">
          @for (channel of channels.recommended().slice(0, 8); track channel.id) { <ox-live-stream-card [channel]="channel" /> }
        </div>
      </section>
      <section>
        <div class="line"><h2>Clips people watch</h2></div>
        <div class="cards">
          @for (item of clips(); track item.recording.id) { <ox-live-stream-video [channel]="item.channel" [recording]="item.recording" [owner]="true" /> }
        </div>
      </section>
    </div>
  `,
  styles: `
    ${PAGE_STYLES}
    .front { grid-template-columns: minmax(0, 1.7fr) minmax(16rem, 1fr); gap: 0; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); overflow: hidden; }
    .picture { position: relative; display: block; min-height: 18rem; padding: 0; border: 0; background: none; cursor: pointer; }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    .play { position: absolute; inset: 0; display: grid; place-content: center; opacity: 0; background: rgb(0 0 0 / 0.35); color: #fff; font-size: 2.5rem; transition: opacity 0.2s; }
    .picture:hover .play, .picture:focus-visible .play { opacity: 1; }
    .picture i { font-size: 2.5rem; }
    .picture:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .words { display: grid; align-content: start; gap: 0.875rem; min-width: 0; padding: 1.25rem; }
    .who { display: flex; align-items: center; gap: 0.875rem; }
    .names { display: grid; flex: 1; justify-items: start; min-width: 0; }
    .kind { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; font-size: 0.875rem; cursor: pointer; }
    .kind:hover { text-decoration: underline; }
    h1 { font-size: 1.25rem; line-height: 1.35; }
    p { margin: 0; color: var(--p-text-muted-color); line-height: 1.5; }
    .foot { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.5rem; }
    .steps { display: flex; align-items: center; color: var(--p-text-muted-color); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    @media (max-width: 62rem) { .front { grid-template-columns: 1fr; } .picture { min-height: 0; aspect-ratio: 16 / 9; } }
  `,
})
export class HomePage {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  /** Which ones, chosen once: they do not change places while you look. */
  protected readonly fronts = signal(this.channels.live().slice(0, 5).map((channel) => channel.id));
  protected readonly at = signal(0);
  protected readonly front = computed(() => this.channels.of(this.fronts()[this.at()]));
  protected readonly picture = computed(() => scene(this.channels.category(this.front().categoryId).scene, this.front().hue, true));
  protected readonly mine = computed(() => this.channels.mine().filter((channel) => channel.viewers).slice(0, 5));
  protected readonly categories = computed(() => [...this.channels.categories()].sort((a, b) => this.channels.viewersIn(b.id) - this.channels.viewersIn(a.id)));
  protected readonly clips = computed(() => this.channels.live().flatMap((channel) => channel.recordings.filter((recording) => recording.kind === 'clip').slice(0, 2).map((recording) => ({ channel, recording }))).sort((a, b) => b.recording.views - a.recording.views).slice(0, 8));
  protected readonly started = computed(() => Object.keys(this.channels.seen()).flatMap((id) => {
    const channel = this.channels.all().find((own) => own.recordings.some((recording) => recording.id === id));
    const recording = channel?.recordings.find((own) => own.id === id);
    return channel && recording ? [{ channel, recording }] : [];
  }).slice(-4));

  protected step(by: number): void {
    this.at.update((at) => (at + by + this.fronts().length) % this.fronts().length);
  }
}
