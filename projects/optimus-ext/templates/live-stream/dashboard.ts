import { Component, computed, inject } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxActivityFeed } from 'optimus-ext/activity-feed';
import { OxCopyField } from 'optimus-ext/copy-field';
import { OxKpi } from 'optimus-ext/kpi';
import { Broadcast } from './broadcast';
import { Channels } from './channels';
import { ChatPanel } from './chat-panel';
import { ME, clock } from './model';
import { Tags, Tool } from './parts';
import { scene } from './pictures';
import { Playback } from './playback';
import { View } from './view';

/** Your own stream: get ready, go live, and see who comes, what happens and what they say. */
@Component({
  selector: 'ox-live-stream-dashboard',
  imports: [ButtonModule, ChatPanel, OxActivityFeed, OxCopyField, OxKpi, Tags, Tool],
  template: `
    <div class="main">
      <div class="line">
        <h1>{{ live() ? 'You are live' : 'Your stream' }}</h1>
        <div class="buttons">
          @switch (broadcast.state()) {
            @case ('live') {
              <p-button severity="secondary" icon="pi pi-users" label="Take everybody along" (onClick)="view.dialog.set({ kind: 'raid', channelId: me })" />
              <p-button severity="danger" icon="pi pi-stop" label="End stream" (onClick)="view.dialog.set({ kind: 'end' })" />
            }
            @case ('starting') { <p-button severity="secondary" label="Cancel" (onClick)="broadcast.cancel()" /><p-button label="Starting" [loading]="true" /> }
            @default { <p-button icon="pi pi-video" label="Go live" (onClick)="start()" /> }
          }
        </div>
      </div>
      <div class="top">
        <div class="preview">
          @if (broadcast.camera()) { <img [src]="picture()" alt="What people see" /> } @else { <span class="dark"><i class="pi pi-eye-slash" aria-hidden="true"></i>The camera is off</span> }
          @if (live()) { <span class="live">Live {{ time(broadcast.seconds()) }}</span> } @else { <span class="live off">Preview</span> }
          <span class="tools"><ox-live-stream-tool icon="pi pi-video" [label]="broadcast.camera() ? 'Camera off' : 'Camera on'" [on]="broadcast.camera()" (click)="broadcast.camera.set(!broadcast.camera())" /><ox-live-stream-tool [icon]="broadcast.microphone() ? 'pi pi-microphone' : 'pi pi-volume-off'" [label]="broadcast.microphone() ? 'Microphone off' : 'Microphone on'" [on]="broadcast.microphone()" (click)="broadcast.microphone.set(!broadcast.microphone())" /></span>
        </div>
        <section class="info">
          <div class="line"><h2>What people read</h2><p-button size="small" severity="secondary" icon="pi pi-pencil" label="Edit" (onClick)="view.dialog.set({ kind: 'info' })" /></div>
          <strong>{{ channel().title }}</strong>
          <span class="muted">{{ channels.category(channel().categoryId).name }} · {{ channel().language }}</span>
          <ox-live-stream-tags [tags]="channel().tags" />
          @if (!live()) {
            <div class="key"><span class="muted">Stream key for your own program. Show it to nobody.</span><ox-copy-field secret value="example-stream-key" ariaLabel="Stream key" /></div>
          } @else {
            <div class="buttons">
              <p-button size="small" severity="secondary" icon="pi pi-chart-bar" label="Poll" (onClick)="view.dialog.set({ kind: 'poll', channelId: me })" />
              <p-button size="small" severity="secondary" icon="pi pi-question-circle" label="Prediction" (onClick)="view.dialog.set({ kind: 'predict', channelId: me })" />
              <p-button size="small" severity="secondary" icon="pi pi-share-alt" label="Share" (onClick)="view.dialog.set({ kind: 'share', name: channel().name, path: me })" />
            </div>
          }
        </section>
      </div>
      @if (broadcast.result(); as result) {
        <section class="result" aria-label="How it went"><i class="pi pi-check-circle" aria-hidden="true"></i><span><strong>That was {{ time(result.seconds) }}</strong>At most {{ result.best }} viewers, {{ result.follows }} new followers and {{ result.subscribers }} new subscribers. The video is on your channel.</span><p-button size="small" severity="secondary" label="See the video" (onClick)="view.channel(me, 'videos')" /><ox-live-stream-tool icon="pi pi-times" label="Close" (click)="broadcast.result.set(null)" /></section>
      }
      <div class="numbers">
        <ox-kpi label="Viewers" [value]="live() ? '' + channel().viewers : '0'" [note]="live() ? 'At most ' + broadcast.best() : 'Shows when you are live'" [trend]="broadcast.trend().length > 1 && live() ? broadcast.trend() : null" />
        <ox-kpi label="Followers" [value]="channel().followers.toLocaleString('en')" [note]="broadcast.follows() ? '+' + broadcast.follows() + ' this stream' : 'None new this stream'" />
        <ox-kpi label="Subscribers" [value]="'' + (6 + broadcast.subscribers())" [note]="broadcast.subscribers() ? '+' + broadcast.subscribers() + ' this stream' : 'None new this stream'" />
      </div>
      <section>
        <h2>What happened</h2>
        <ox-activity-feed [items]="broadcast.events()" />
      </section>
    </div>
    @if (live()) { <ox-live-stream-chat role="complementary" aria-label="Chat" /> }
  `,
  styles: `
    :host { display: flex; height: 100%; min-height: 0; }
    .main { display: grid; flex: 1; align-content: start; gap: 1.5rem; min-width: 0; padding: 1.5rem; overflow-y: auto; container: board / inline-size; }
    h1 { margin: 0; font-size: 1.5rem; font-weight: 600; }
    h2 { margin: 0; font-size: 1rem; font-weight: 600; }
    section { display: grid; align-content: start; gap: 0.75rem; min-width: 0; }
    .line { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; }
    .buttons { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .top { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 1.5rem; }
    .preview { position: relative; aspect-ratio: 16 / 9; border-radius: var(--p-content-border-radius); background: #000; color: #fff; overflow: hidden; }
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .dark { display: grid; place-content: center; justify-items: center; gap: 0.5rem; height: 100%; }
    .live { position: absolute; top: 0.75rem; left: 0.75rem; padding: 0.125rem 0.5rem; border-radius: 4px; background: var(--p-red-600); font-size: 0.875rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .live.off { background: rgb(0 0 0 / 0.6); }
    .tools { position: absolute; right: 0.75rem; bottom: 0.75rem; display: flex; gap: 0.25rem; padding: 0.125rem; border-radius: 2rem; background: var(--p-content-background); color: var(--p-text-color); }
    .info strong { font-size: 1.0625rem; line-height: 1.4; overflow-wrap: anywhere; }
    .key { display: grid; gap: 0.5rem; margin-top: 0.5rem; }
    .numbers { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 1rem; }
    .result { display: flex; align-items: center; gap: 0.875rem; padding: 0.875rem 1rem; border-radius: var(--p-content-border-radius); background: var(--p-highlight-background); }
    .result i { color: var(--p-primary-color); }
    .result span { display: grid; flex: 1; gap: 0.125rem; min-width: 0; line-height: 1.45; }
    .result p-button { flex: none; }
    ox-live-stream-chat { flex: none; width: 21rem; border-inline-start: 1px solid var(--p-content-border-color); }
    @container board (max-width: 46rem) { .top { grid-template-columns: 1fr; } .result { flex-wrap: wrap; } .result span { flex-basis: 70%; } }
    @media (max-width: 62rem) { :host { flex-direction: column; overflow-y: auto; } .main { flex: none; padding: 1rem; overflow: visible; } ox-live-stream-chat { width: 100%; height: 26rem; border-inline-start: 0; border-top: 1px solid var(--p-content-border-color); } }
  `,
})
export class Dashboard {
  protected readonly broadcast = inject(Broadcast);
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  private readonly playback = inject(Playback);
  protected readonly me = ME;
  protected readonly time = clock;
  protected readonly channel = this.broadcast.channel;
  protected readonly live = computed(() => this.broadcast.state() === 'live');
  protected readonly picture = computed(() => scene(this.channels.category(this.channel().categoryId).scene, this.channel().hue, true));

  /** Two streams at once is too much sound. */
  protected start(): void {
    this.playback.close();
    this.broadcast.start();
  }
}
