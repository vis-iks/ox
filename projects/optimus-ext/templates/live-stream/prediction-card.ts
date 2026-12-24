import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Channels } from './channels';
import { Chat } from './chat';
import { clock, shares, shortCount, winnings } from './model';
import { Tool } from './parts';
import { Points } from './points';

const STAKES = [50, 100, 500, 1000].map((value) => ({ value, label: value.toLocaleString('en') }));

/** What will happen? Put points on it before it closes; who is right shares everything. */
@Component({
  selector: 'ox-live-stream-prediction',
  imports: [ButtonModule, FormsModule, SelectButton, Tool],
  template: `
    @if (points.prediction(); as own) {
      <div class="line"><strong>{{ own.question }}</strong>
        @if (own.winner !== null || !moderates()) { <ox-live-stream-tool icon="pi pi-times" label="Hide the prediction" (click)="points.dropPrediction()" /> } @else { <p-button size="small" severity="secondary" [text]="true" label="Call off" (onClick)="points.dropPrediction()" /> }
      </div>
      <div class="sides">
        @for (outcome of own.outcomes; track outcome.label; let i = $index) {
          <div class="side" [class.second]="i === 1" [class.won]="own.winner === i" [class.lost]="own.winner !== null && own.winner !== i">
            <span class="label">{{ outcome.label }}</span>
            <span class="part">{{ parts()[i] }}%</span>
            <span class="muted">{{ short(outcome.points) }} points · {{ short(outcome.people) }}</span>
            @if (own.winner !== null) {
              <span class="muted">{{ own.winner === i ? 'This was it' : 'Not this one' }}</span>
            } @else if (own.left) {
              <p-button size="small" [fluid]="true" [severity]="i ? 'info' : 'danger'" [outlined]="true" [disabled]="!stake() || points.mine() < stake() || (own.mine !== null && own.mine.outcome !== i)" [label]="'Put ' + stake()" [ariaLabel]="'Put ' + stake() + ' points on ' + outcome.label" (onClick)="points.bet(i, stake())" />
            } @else if (moderates()) {
              <p-button size="small" severity="secondary" [fluid]="true" label="This one" [ariaLabel]="outcome.label + ' happened'" (onClick)="points.settle(i)" />
            }
          </div>
        }
      </div>
      @if (own.left && own.winner === null) { <p-selectbutton size="small" ariaLabel="How many points" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="stakes" [ngModel]="stake()" (ngModelChange)="stake.set($event)" /> }
      <div class="foot"><span>{{ mine() }}</span><span>{{ own.winner !== null ? 'It is over' : own.left ? time(own.left) + ' to join' : 'Closed, wait for the answer' }}</span></div>
    }
  `,
  styles: `
    :host { display: grid; gap: 0.625rem; }
    .line { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
    .sides { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }
    .side { --tone: var(--p-red-500); display: grid; justify-items: center; align-content: start; gap: 0.25rem; min-width: 0; padding: 0.75rem 0.625rem; border: 1px solid var(--p-content-border-color); border-top: 3px solid var(--tone); border-radius: var(--p-content-border-radius); text-align: center; }
    .second { --tone: var(--p-sky-500); }
    .won { background: color-mix(in srgb, var(--tone) 12%, transparent); }
    .lost { opacity: 0.6; }
    .label { overflow-wrap: anywhere; }
    .part { font-size: 1.375rem; font-weight: 600; font-variant-numeric: tabular-nums; }
    .side p-button { width: 100%; margin-top: 0.375rem; }
    .line > :last-child { flex: none; }
    .muted, .foot { color: var(--p-text-muted-color); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
    .foot { display: flex; justify-content: space-between; gap: 0.5rem; font-size: 0.875rem; }
  `,
})
export class PredictionCard {
  protected readonly points = inject(Points);
  private readonly channels = inject(Channels);
  private readonly chat = inject(Chat);
  protected readonly short = shortCount;
  protected readonly time = clock;
  protected readonly stakes = [...STAKES];
  protected readonly stake = signal(100);
  protected readonly moderates = computed(() => this.channels.moderates(this.chat.channelId() ?? ''));
  protected readonly parts = computed(() => shares(this.points.prediction()?.outcomes.map((outcome) => outcome.points) ?? []));
  protected readonly mine = computed(() => {
    const own = this.points.prediction();
    if (!own?.mine) return own?.winner === null ? 'You are not in' : '';
    if (own.winner !== null) return own.winner === own.mine.outcome ? `You won ${winnings(own).toLocaleString('en')}` : `You lost ${own.mine.points.toLocaleString('en')}`;
    return `You: ${own.mine.points.toLocaleString('en')} on “${own.outcomes[own.mine.outcome].label}”`;
  });
}
