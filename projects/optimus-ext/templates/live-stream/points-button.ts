import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Popover } from '@openng/optimus-ui/popover';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { REWARDS } from './data';
import { shortCount } from './model';
import { Points } from './points';
import { View } from './view';

type Reward = (typeof REWARDS)[number];

/** Your points for this channel, the bonus when there is one, and the rewards you can take. */
@Component({
  selector: 'ox-live-stream-points',
  imports: [ButtonModule, FormsModule, InputText, OxFocusBack, Popover],
  template: `
    <button type="button" class="points" [attr.aria-label]="points.mine().toLocaleString('en') + ' points, see the rewards'" (click)="popover().toggle($event)"><i class="pi pi-bolt" aria-hidden="true"></i>{{ short(points.mine()) }}</button>
    @if (points.bonus()) { <p-button size="small" [text]="true" icon="pi pi-gift" label="Take 50" ariaLabel="Take the bonus of 50 points" (onClick)="points.claim()" /> }
    <p-popover #panel ariaLabel="Rewards" (onHide)="chosen.set(null); words.set('')">
      <div class="panel">
        @if (chosen(); as reward) {
          <strong>{{ reward.name }}</strong>
          <input #field pInputText placeholder="What do you want to say?" aria-label="What do you want to say?" maxlength="120" [ngModel]="words()" (ngModelChange)="words.set($event)" (keydown.enter)="redeem(reward)" />
          <div class="foot"><p-button size="small" severity="secondary" [text]="true" label="Back" (onClick)="chosen.set(null)" /><p-button size="small" [label]="'Send for ' + reward.cost.toLocaleString('en')" [disabled]="!words().trim()" (onClick)="redeem(reward)" /></div>
        } @else {
          <div class="line"><strong>Rewards</strong><span class="muted">You have {{ points.mine().toLocaleString('en') }}</span></div>
          <ul>
            @for (reward of rewards; track reward.id) {
              <li><button type="button" [disabled]="reward.cost > points.mine()" (click)="choose(reward)"><i [class]="reward.icon" aria-hidden="true"></i><span>{{ reward.name }}</span><span class="cost"><i class="pi pi-bolt" aria-hidden="true"></i>{{ reward.cost.toLocaleString('en') }}</span></button></li>
            }
          </ul>
          <span class="muted">You get 10 points for every bit you watch.</span>
        }
      </div>
    </p-popover>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 0.25rem; }
    button { border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; cursor: pointer; }
    .points { display: inline-flex; align-items: center; gap: 0.375rem; height: 2rem; padding: 0 0.625rem; font-size: 0.875rem; font-weight: 500; font-variant-numeric: tabular-nums; }
    .points i, .cost i { color: var(--p-primary-color); font-size: 0.875rem; }
    button:hover:enabled { background: var(--p-content-hover-background); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .panel { display: grid; gap: 0.75rem; width: 18rem; }
    .line, .foot { display: flex; align-items: center; justify-content: space-between; }
    .foot { justify-content: flex-end; gap: 0.5rem; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    ul { display: grid; gap: 0.125rem; margin: 0 -0.5rem; padding: 0; list-style: none; }
    li button { display: flex; align-items: center; gap: 0.75rem; width: 100%; padding: 0.5rem; text-align: start; }
    li button > i { color: var(--p-text-muted-color); }
    li button span:nth-child(2) { flex: 1; }
    li button:disabled { opacity: 0.55; cursor: default; }
    .cost { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    input { width: 100%; box-sizing: border-box; }
  `,
})
export class PointsButton {
  protected readonly points = inject(Points);
  private readonly view = inject(View);
  protected readonly popover = viewChild.required(Popover);
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  protected readonly rewards = REWARDS;
  protected readonly short = shortCount;
  protected readonly chosen = signal<Reward | null>(null);
  protected readonly words = signal('');

  protected choose(reward: Reward): void {
    if (!reward.asks) return this.redeem(reward);
    this.chosen.set(reward);
    setTimeout(() => this.field()?.nativeElement.focus());
  }

  protected redeem(reward: Reward): void {
    if (reward.asks && !this.words().trim()) return;
    if (this.points.redeem(reward.id, this.words().trim())) this.view.say(`“${reward.name}” is on its way`);
    this.popover().hide();
  }
}
