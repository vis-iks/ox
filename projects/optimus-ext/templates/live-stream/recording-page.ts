import { Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxVideoPlayer, OxVideoPlayerStill } from 'optimus-ext/video-player';
import { VideoCard } from './cards';
import { Channels } from './channels';
import { SAYINGS, VOICES } from './data';
import { Menus } from './menus';
import { clock, daysAgo, shortCount } from './model';
import { PAGE_STYLES } from './page-styles';
import { Face, Tool } from './parts';
import { ChatText } from './chat-text';
import { scene } from './pictures';
import { Prefs } from './prefs';
import { View } from './view';

/** Every so many seconds somebody said something. */
const PACE = 6;

/** A past broadcast, highlight or clip: it goes on where you stopped, with the chat of that evening beside it. */
@Component({
  selector: 'ox-live-stream-recording',
  imports: [ButtonModule, ChatText, Face, OxVideoPlayer, OxVideoPlayerStill, Tool, VideoCard],
  template: `
    <div class="watch">
      <ox-video-player [duration]="recording().seconds" [ariaLabel]="recording().title" [(time)]="time" [(playing)]="playing" [muted]="prefs.muted()" (mutedChange)="prefs.muted.set($event)">
        <ng-template oxVideoPlayerStill let-playing="playing"><img [src]="playing ? moving() : still()" alt="" /></ng-template>
      </ox-video-player>
      <div class="head">
        <button type="button" class="who" [attr.aria-label]="'Go to ' + channel().name" (click)="view.channel(channel().id)"><ox-live-stream-face [name]="channel().name" size="3rem" [live]="channel().viewers > 0" /></button>
        <div class="words">
          <h1>{{ recording().title }}</h1>
          <span class="muted">{{ facts() }}</span>
        </div>
        <p-button severity="secondary" icon="pi pi-share-alt" label="Share" (onClick)="share()" />
        <ox-live-stream-tool icon="pi pi-ellipsis-v" label="More" (click)="more($event)" />
      </div>
      <section>
        <h2>More of {{ channel().name }}</h2>
        <div class="cards">@for (other of others(); track other.id) { <ox-live-stream-video [channel]="channel()" [recording]="other" /> }</div>
      </section>
    </div>
    @if (recording().kind === 'broadcast') {
      <aside aria-label="Chat of the broadcast">
        <h2>Chat of that evening</h2>
        <ol>
          @for (line of lines(); track line.id) {
            <li><button type="button" class="time" [attr.aria-label]="'Go to ' + line.time" (click)="time.set(line.at)">{{ line.time }}</button><strong>{{ line.author }}</strong>:&ngsp;<ox-live-stream-text [text]="line.text" /></li>
          } @empty { <li class="muted">The chat comes with the video.</li> }
        </ol>
      </aside>
    }
  `,
  styles: `
    ${PAGE_STYLES}
    :host { display: flex; height: 100%; min-height: 0; padding: 0; }
    .watch { flex: 1; min-width: 0; overflow-y: auto; }
    ox-video-player { display: block; max-width: calc((100vh - 14rem) * 16 / 9); margin: 0 auto; }
    img { display: block; width: 100%; height: 100%; object-fit: contain; }
    .head { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem 1rem; padding: 1.125rem 1.5rem; }
    .who { display: inline-flex; padding: 0.25rem; border: 0; border-radius: 50%; background: none; cursor: pointer; }
    .who:focus-visible { outline: 2px solid var(--p-primary-color); }
    .words { flex: 1 1 14rem; min-width: 0; }
    h1 { font-size: 1.125rem; line-height: 1.4; }
    section { padding: 0.5rem 1.5rem 2rem; }
    aside { display: flex; flex: none; flex-direction: column; box-sizing: border-box; width: 21rem; min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    aside h2 { padding: 0.875rem 1rem; border-bottom: 1px solid var(--p-content-border-color); font-size: 1rem; }
    /* The newest at the bottom, and it stays there. */
    ol { display: flex; flex: 1; flex-direction: column-reverse; gap: 0.5rem; margin: 0; padding: 1rem; overflow-y: auto; list-style: none; }
    li { line-height: 1.5; overflow-wrap: anywhere; }
    .time { margin-inline-end: 0.5rem; padding: 0; border: 0; background: none; color: var(--p-text-muted-color); font: inherit; font-size: 0.8125rem; font-variant-numeric: tabular-nums; cursor: pointer; }
    .time:hover { color: var(--p-primary-color); }
    @media (max-width: 62rem) { :host { flex-direction: column; overflow-y: auto; } .watch { flex: none; overflow: visible; } aside { width: 100%; height: 20rem; border-inline-start: 0; border-top: 1px solid var(--p-content-border-color); } .head, section { padding-inline: 1rem; } }
  `,
})
export class RecordingPage {
  private readonly channels = inject(Channels);
  protected readonly view = inject(View);
  protected readonly prefs = inject(Prefs);
  private readonly menus = inject(Menus);
  readonly channelId = input.required<string>();
  readonly id = input.required<string>();
  protected readonly channel = computed(() => this.channels.of(this.channelId()));
  /** The first one stands in while a deleted recording goes off the page. */
  protected readonly recording = computed(() => this.channels.recording(this.channelId(), this.id()) ?? this.channel().recordings[0]);
  readonly time = linkedSignal(() => untracked(() => (this.channels.seen()[this.id()] ?? 0) % Math.max(1, (this.recording().seconds ?? 1) - 5)), { equal: Object.is });
  protected readonly playing = linkedSignal(() => Boolean(this.id()));
  private readonly kind = computed(() => this.channels.category(this.channel().categoryId).scene);
  protected readonly still = computed(() => scene(this.kind(), this.recording().hue));
  protected readonly moving = computed(() => scene(this.kind(), this.recording().hue, true));
  protected readonly others = computed(() => this.channel().recordings.filter((other) => other.id !== this.id() && other.kind === this.recording().kind).slice(0, 8));
  protected readonly facts = computed(() => {
    const { by, daysAgo: days, views } = this.recording();
    return [this.channel().name, by ? `clip by ${by}` : null, `${shortCount(views)} views`, daysAgo(days)].filter(Boolean).join(' · ');
  });
  private readonly turn = computed(() => Math.floor(this.time() / PACE));
  /** What was said up to this moment, newest first. */
  protected readonly lines = computed(() => Array.from({ length: Math.min(40, this.turn()) }, (_, i) => {
    const id = this.turn() - i;
    return { id, at: id * PACE, time: clock(id * PACE), author: VOICES[(id * 7) % VOICES.length].name, text: SAYINGS[(id * 5) % SAYINGS.length] };
  }));

  constructor() {
    // Remembered every few seconds; at the end there is nothing to go on with.
    effect(() => {
      const turn = this.turn();
      const { seconds, kind } = this.recording();
      if (!turn || kind === 'clip') return;
      untracked(() => this.channels.seen.update(({ [this.id()]: _, ...rest }) => (turn * PACE > seconds - 30 ? rest : { ...rest, [this.id()]: turn * PACE })));
    });
  }

  protected share(): void {
    this.view.dialog.set({ kind: 'share', name: this.recording().title, path: `${this.channelId()}/${this.id()}` });
  }

  protected more(event: Event): void {
    this.view.menu.set({ items: this.menus.recording(this.channel(), this.recording()), at: event.currentTarget as HTMLElement });
  }
}
