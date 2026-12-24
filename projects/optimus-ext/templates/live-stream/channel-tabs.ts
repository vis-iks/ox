import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { VideoCard } from './cards';
import { Channels } from './channels';
import { ME, type Recording, type Slot } from './model';
import { PAGE_STYLES } from './page-styles';
import { slotDate } from './parts';
import { View } from './view';

const PLAIN = `${PAGE_STYLES} :host { display: grid; gap: 1.75rem; padding: 1.25rem 1.5rem 2rem; } @container watch (max-width: 44rem) { :host { padding: 1rem; } }`;

/** What the channel puts first: the next stream, new videos and the best clips. */
@Component({
  selector: 'ox-live-stream-channel-home',
  imports: [ButtonModule, OxEmptyState, VideoCard],
  template: `
    @for (part of parts(); track part.title) {
      <section>
        <div class="line"><h2>{{ part.title }}</h2><p-button size="small" [text]="true" label="Show all" (onClick)="view.tab(part.tab)" /></div>
        <div class="cards">@for (recording of part.recordings; track recording.id) { <ox-live-stream-video [channel]="channel()" [recording]="recording" /> }</div>
      </section>
    } @empty {
      <ox-empty-state icon="pi pi-video" title="Nothing here yet" text="Streams and clips come here by themselves." />
    }
  `,
  styles: PLAIN,
})
export class ChannelHome {
  private readonly channels = inject(Channels);
  protected readonly view = inject(View);
  readonly id = input.required<string>();
  protected readonly channel = computed(() => this.channels.of(this.id()));
  protected readonly parts = computed(() => {
    const some = (kind: Recording['kind']): readonly Recording[] => this.channel().recordings.filter((recording) => recording.kind === kind).slice(0, 4);
    return [{ title: 'Recent broadcasts', tab: 'videos' as const, recordings: some('broadcast') }, { title: 'Clips people like', tab: 'clips' as const, recordings: some('clip') }].filter((part) => part.recordings.length);
  });
}

/** Who the channel is, and where else to find it. */
@Component({
  selector: 'ox-live-stream-about',
  imports: [ButtonModule],
  template: `
    <section>
      <h2>About {{ channel().name }}</h2>
      <p>{{ channel().about }}</p>
      <dl>
        <div><dt>Followers</dt><dd>{{ channel().followers.toLocaleString('en') }}</dd></div>
        <div><dt>Mostly</dt><dd>{{ channels.category(channel().categoryId).name }}</dd></div>
        <div><dt>Language</dt><dd>{{ channel().language }}</dd></div>
        <div><dt>Videos</dt><dd>{{ channel().recordings.length }}</dd></div>
      </dl>
      @if (channel().links.length) {
        <div class="links">
          @for (link of channel().links; track link.label) { <p-button size="small" severity="secondary" [icon]="link.icon" [label]="link.label" (onClick)="view.copy('https://' + id() + '.example.test', 'Address copied')" /> }
        </div>
      }
    </section>
    <section>
      <h2>Rules of the chat</h2>
      <ol><li>Be kind. There is a person behind every name.</li><li>No links to your own channel.</li><li>English or Dutch, so the moderators can read it.</li></ol>
    </section>
  `,
  styles: `
    ${PLAIN}
    section { max-width: 44rem; }
    p { margin: 0; line-height: 1.6; }
    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(7rem, 1fr)); gap: 1rem; margin: 0; }
    dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
    dd { margin: 0.125rem 0 0; font-weight: 500; }
    .links { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    ol { display: grid; gap: 0.375rem; margin: 0; padding-inline-start: 1.25rem; line-height: 1.5; }
  `,
})
export class AboutTab {
  protected readonly channels = inject(Channels);
  protected readonly view = inject(View);
  readonly id = input.required<string>();
  protected readonly channel = computed(() => this.channels.of(this.id()));
}

/** When the channel is live next; you can ask for a reminder. */
@Component({
  selector: 'ox-live-stream-schedule',
  imports: [ButtonModule, OxEmptyState],
  template: `
    <section>
      <h2>Coming streams</h2>
      <ul>
        @for (slot of slots(); track slot.day) {
          <li>
            <time [attr.datetime]="slot.date.toISOString()"><strong>{{ slot.weekday }}</strong><span class="muted">{{ slot.when }}</span></time>
            <span class="words"><strong>{{ slot.title }}</strong><span class="muted">{{ slot.time }} · {{ channels.category(slot.categoryId).name }}</span></span>
            @if (id() !== me) {
              <p-button size="small" severity="secondary" [icon]="reminded().has(slot.day) ? 'pi pi-check' : 'pi pi-bell'" [text]="reminded().has(slot.day)" [label]="reminded().has(slot.day) ? 'We tell you' : 'Remind me'" (onClick)="remind(slot)" />
            } @else {
              <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + slot.title" (onClick)="erase(slot)" />
            }
          </li>
        } @empty {
          <ox-empty-state icon="pi pi-calendar" title="No streams planned" text="Follow the channel to hear when it goes live." />
        }
      </ul>
    </section>
  `,
  styles: `
    ${PLAIN}
    ul { display: grid; max-width: 48rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 1.25rem; padding: 0.875rem 0; border-bottom: 1px solid var(--p-content-border-color); }
    time { display: grid; flex: none; width: 5.5rem; }
    .words { display: grid; flex: 1; min-width: 0; }
    p-button { flex: none; }
    @container watch (max-width: 44rem) { li { gap: 0.75rem; } time { width: 4.5rem; } }
  `,
})
export class ScheduleTab {
  protected readonly channels = inject(Channels);
  private readonly view = inject(View);
  readonly id = input.required<string>();
  protected readonly me = ME;
  protected readonly reminded = signal<ReadonlySet<number>>(new Set());
  protected readonly slots = computed(() => this.channels.of(this.id()).schedule.map((slot) => {
    const date = slotDate(slot.day, slot.hour);
    const end = new Date(date.getTime() + slot.minutes * 60_000);
    const time = (at: Date): string => at.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
    return { ...slot, date, weekday: slot.day === 0 ? 'Today' : slot.day === 1 ? 'Tomorrow' : date.toLocaleDateString('en-GB', { weekday: 'long' }), when: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), time: `${time(date)} to ${time(end)}` };
  }));

  protected remind(slot: Slot): void {
    const on = !this.reminded().has(slot.day);
    this.reminded.update((all) => new Set(on ? [...all, slot.day] : [...all].filter((day) => day !== slot.day)));
    this.view.say(on ? 'We tell you ten minutes before' : 'No reminder for this one');
  }

  protected erase(slot: Slot): void {
    const before = this.channels.of(ME).schedule;
    this.channels.edit(ME, { schedule: before.filter((own) => own.day !== slot.day) });
    this.view.undo(`“${slot.title}” is no longer planned`, () => this.channels.edit(ME, { schedule: before }));
  }
}

/** Past broadcasts and highlights, or the clips, in the order you want. */
@Component({
  selector: 'ox-live-stream-videos',
  imports: [FormsModule, OxEmptyState, SelectButton, VideoCard],
  template: `
    <section>
      <div class="line">
        <h2>{{ clips() ? 'Clips' : 'Videos' }} <span class="muted">{{ shown().length }}</span></h2>
        <div class="filters">
          @if (!clips()) { <p-selectbutton size="small" ariaLabel="Kind" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="kinds" [ngModel]="kind()" (ngModelChange)="kind.set($event)" /> }
          <p-selectbutton size="small" ariaLabel="Order" [allowEmpty]="false" [options]="orders" [ngModel]="order()" (ngModelChange)="order.set($event)" />
        </div>
      </div>
      @if (shown().length) {
        <div class="cards">@for (recording of shown(); track recording.id) { <ox-live-stream-video [channel]="channel()" [recording]="recording" /> }</div>
      } @else {
        <ox-empty-state icon="pi pi-video" [title]="clips() ? 'No clips yet' : 'No videos yet'" [text]="clips() ? 'Press Clip in the player when something good happens.' : 'A stream is kept here when it ends.'" />
      }
    </section>
  `,
  styles: PLAIN,
})
export class VideosTab {
  private readonly channels = inject(Channels);
  readonly id = input.required<string>();
  readonly clips = input(false);
  protected readonly kinds = [{ value: 'all', label: 'All' }, { value: 'broadcast', label: 'Broadcasts' }, { value: 'highlight', label: 'Highlights' }];
  protected readonly orders = ['Newest', 'Most watched'];
  protected readonly kind = signal('all');
  protected readonly order = signal('Newest');
  protected readonly channel = computed(() => this.channels.of(this.id()));
  protected readonly shown = computed(() => this.channel().recordings.filter((recording) => (this.clips() ? recording.kind === 'clip' : recording.kind !== 'clip' && (this.kind() === 'all' || recording.kind === this.kind()))).sort((a, b) => (this.order() === 'Newest' ? a.daysAgo - b.daysAgo : b.views - a.views)));
}
