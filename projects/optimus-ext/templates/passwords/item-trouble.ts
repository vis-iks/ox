import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Message } from '@openng/optimus-ui/message';
import { Acts } from './acts';
import { Checks } from './checks';
import { Frame } from './frame';
import type { Item, Trouble } from './model';
import { TROUBLES } from './names';
import { Sharing } from './sharing';
import { firstName } from './words';

/** The most urgent thing that is wrong with the open login, and the way to fix it. */
@Component({
  selector: 'ox-passwords-trouble',
  imports: [Button, Message],
  template: `
    @if (worst(); as own) {
      <p-message [severity]="severity()" [icon]="look().icon">
        <span class="line"><span>{{ checks.why(item(), own) }}.</span>@if (may()) { <p-button size="small" severity="secondary" [outlined]="true" [label]="look().fix" (onClick)="fix()" /> } @else { <span>Tell {{ keeper() }}.</span> }</span>
      </p-message>
    }
  `,
  styles: `:host { display: contents; } .line { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem 0.75rem; }`,
})
export class ItemTrouble {
  private readonly acts = inject(Acts);
  protected readonly checks = inject(Checks);
  private readonly frame = inject(Frame);
  private readonly sharing = inject(Sharing);
  readonly item = input.required<Item>();
  protected readonly worst = computed<Trouble | undefined>(() => this.checks.of(this.item().id)[0]);
  protected readonly look = computed(() => TROUBLES[this.worst()!]);
  /** A message calls it `error`. */
  protected readonly severity = computed(() => (this.look().severity === 'danger' ? 'error' : this.look().severity) as 'error' | 'warn' | 'info');
  protected readonly may = computed(() => this.sharing.may(this.item(), 'change'));
  protected readonly keeper = computed(() => firstName(this.sharing.keeper(this.item().vault)));

  protected fix(): void {
    if (this.worst() === 'plain') this.checks.secure(this.item());
    else if (this.worst() === 'steps') this.acts.edit(this.item());
    else this.frame.fixing.set(this.item().id);
  }
}
