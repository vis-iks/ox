import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { Rating } from '@openng/optimus-ui/rating';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleButton } from '@openng/optimus-ui/togglebutton';
import { COMPLAINTS, type Ride, THANKS } from './data';
import { LOOK } from './look';
import { euro } from './money';

/** Stars for the driver, what was good or wrong, and a tip. */
@Component({
  selector: 'ox-ride-rate',
  imports: [Button, FormsModule, InputNumber, Rating, SelectButton, ToggleButton],
  template: `
    <h3>How was {{ ride().driver?.name }}?</h3>
    <p-rating ariaLabel="Stars" [ngModel]="stars()" (ngModelChange)="stars.set($event ?? 0); thanks.set([])" />
    @if (stars()) {
      <span class="label">{{ stars() > 3 ? 'What was good?' : 'What went wrong?' }}</span>
      <div class="line">@for (word of words(); track word) { <p-togglebutton size="small" [onLabel]="word" [offLabel]="word" [ariaLabel]="word" [ngModel]="thanks().includes(word)" (ngModelChange)="toggle(word, $event)" /> }</div>
    }
    <span class="label">A tip for the driver</span>
    <p-selectbutton size="small" ariaLabel="Tip" [options]="tips" optionLabel="label" optionValue="value" [allowEmpty]="false" [ngModel]="tip()" (ngModelChange)="tip.set($event)" />
    @if (tip() === -1) { <p-inputnumber ariaLabel="Your own tip" mode="currency" currency="EUR" [min]="0" [max]="100" [ngModel]="own()" (ngModelChange)="own.set($event ?? 0)" /> }
    <p-button class="wide" [label]="action()" (onClick)="onDone.emit({ stars: stars(), tip: amount(), thanks: thanks() })" />
  `,
  styles: [LOOK, `
    p-rating { --p-rating-icon-size: 1.75rem; }
    p-selectbutton { display: flex; }
    p-selectbutton ::ng-deep .p-togglebutton { flex: 1; }
  `],
})
export class Rate {
  readonly ride = input.required<Ride>();
  readonly onDone = output<{ readonly stars: number; readonly tip: number; readonly thanks: readonly string[] }>();
  protected readonly stars = signal(0);
  protected readonly thanks = signal<readonly string[]>([]);
  protected readonly tip = signal(0);
  protected readonly own = signal(0);
  protected readonly tips = [{ value: 0, label: 'None' }, { value: 1, label: '€ 1' }, { value: 2, label: '€ 2' }, { value: 5, label: '€ 5' }, { value: -1, label: 'Other' }];
  protected readonly amount = computed(() => (this.tip() === -1 ? this.own() : this.tip()));
  protected readonly words = computed(() => (this.stars() > 3 ? THANKS : COMPLAINTS));
  protected readonly action = computed(() => (this.stars() || this.amount() ? (this.amount() ? `Send with ${euro(this.amount())}` : 'Send') : 'Skip'));

  protected toggle(word: string, on: boolean): void {
    this.thanks.update((all) => (on ? [...all, word] : all.filter((own) => own !== word)));
  }
}
