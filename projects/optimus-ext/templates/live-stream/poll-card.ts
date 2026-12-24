import { Component, computed, inject } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { Channels } from './channels';
import { Chat } from './chat';
import { clock, shares, shortCount } from './model';
import { Tool } from './parts';
import { Points } from './points';

/** The poll that runs above the chat: vote once, then see how it stands. */
@Component({
  selector: 'ox-live-stream-poll',
  imports: [ButtonModule, Tool],
  template: `
    @if (points.poll(); as poll) {
      <div class="line"><strong>{{ poll.question }}</strong>
        @if (!poll.left || !moderates()) { <ox-live-stream-tool icon="pi pi-times" label="Hide the poll" (click)="points.dropPoll()" /> } @else { <p-button size="small" severity="secondary" [text]="true" label="End" (onClick)="points.endPoll()" /> }
      </div>
      @for (option of poll.options; track option.label; let i = $index) {
        <button type="button" class="option" [disabled]="!poll.left || poll.choice !== null" [attr.aria-pressed]="poll.choice === i" (click)="points.vote(i)">
          @if (open()) { <span class="part" [style.width.%]="parts()[i]"></span> }
          @if (poll.choice === i) { <i class="pi pi-check" aria-hidden="true"></i> } @else if (!poll.left && i === best()) { <i class="pi pi-trophy" aria-hidden="true"></i> }
          <span class="label">{{ option.label }}</span>
          @if (open()) { <span>{{ parts()[i] }}%</span> }
        </button>
      }
      <div class="foot"><span>{{ votes() }} votes</span><span>{{ poll.left ? time(poll.left) + ' left' : 'The poll is over' }}</span></div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.5rem; }
    .line { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
    .line > :last-child { flex: none; }
    .option { position: relative; display: flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; overflow: hidden; cursor: pointer; }
    .option:hover:enabled { background: var(--p-content-hover-background); }
    .option:disabled { cursor: default; }
    .option[aria-pressed='true'] { border-color: var(--p-primary-color); font-weight: 600; }
    .option:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .option > :not(.part) { position: relative; }
    .option i { color: var(--p-primary-color); font-size: 0.875rem; }
    .part { position: absolute; background: var(--p-highlight-background); inset-block: 0; inset-inline-start: 0; transition: width 0.4s; }
    .label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .foot { display: flex; justify-content: space-between; color: var(--p-text-muted-color); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
  `,
})
export class PollCard {
  protected readonly points = inject(Points);
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  protected readonly time = clock;
  protected readonly moderates = computed(() => this.channels.moderates(this.chat.channelId() ?? ''));
  /** The numbers show once you voted, or when there is nothing to vote for any more. */
  protected readonly open = computed(() => this.points.poll()?.choice !== null || !this.points.poll()?.left);
  protected readonly parts = computed(() => shares(this.points.poll()?.options.map((option) => option.votes) ?? []));
  protected readonly best = computed(() => this.parts().indexOf(Math.max(...this.parts())));
  protected readonly votes = computed(() => shortCount((this.points.poll()?.options ?? []).reduce((sum, option) => sum + option.votes, 0)));
}
