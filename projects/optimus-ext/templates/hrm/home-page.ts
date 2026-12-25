import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { AwayCard } from './away-card';
import { BalanceList } from './balance-list';
import { ClockCard } from './clock-card';
import { ComingUp } from './coming-up';
import { Files } from './files';
import { Inbox } from './inbox';
import { InboxList } from './inbox-list';
import { LOOK } from './look';
import { Office } from './office';
import { PersonLink } from './parts';
import { Staff } from './staff';
import { firstName, longDay, today, weekdayName } from './words';

/** What waits for you, and how your colleagues are. */
@Component({
  selector: 'ox-hrm-home',
  imports: [AwayCard, BalanceList, Button, ClockCard, ComingUp, InboxList, OxTimeAgo, PersonLink],
  template: `
    <header class="line wrap hello">
      <div class="grow"><h2>{{ hello }}, {{ name() }}</h2><p class="muted">{{ date }}</p></div>
      <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-heart" label="Report sick" (onClick)="office.asking.set({ person: office.viewer(), kind: 'sick' })" />
      <p-button size="small" icon="pi pi-calendar-plus" label="Ask for leave" (onClick)="office.asking.set({ person: office.viewer() })" />
    </header>
    <div class="parts">
      <div class="stack">
        @if (inbox.decide().length) { <section class="box" aria-label="To decide"><header><h2 class="sub">To decide</h2><span class="muted small number">{{ inbox.decide().length }}</span></header><ox-hrm-inbox [items]="inbox.decide()" /></section> }
        <section class="box" aria-label="To do">
          <header><h2 class="sub">To do</h2>@if (inbox.todo().length) { <span class="muted small number">{{ inbox.todo().length }}</span> }</header>
          @if (inbox.todo().length) { <ox-hrm-inbox [items]="inbox.todo()" /> } @else { <p class="muted pad">Nothing waits for you.</p> }
        </section>
        @if (inbox.watch().length) { <section class="box" aria-label="Keep an eye on"><header><h2 class="sub">Keep an eye on</h2></header><ox-hrm-inbox [items]="inbox.watch()" /></section> }
        <section class="box" aria-label="Thank you">
          <header><h2 class="sub">Thank you</h2></header>
          <ul class="thanks">@for (own of thanks(); track own.id) { <li><ox-hrm-person mute [id]="own.from" /><div class="grow"><p><ox-hrm-person bare [id]="own.from" /><span class="muted"> to </span><ox-hrm-person bare [id]="own.person" /></p><p>{{ own.text }}</p></div><ox-time-ago class="muted small" [at]="own.at" /></li> }</ul>
        </section>
      </div>
      <div class="stack">
        <ox-hrm-clock />
        <section class="box" aria-label="Your leave"><header><h2 class="sub">Your leave</h2></header><ox-hrm-balances [person]="office.viewer()" /></section>
        <ox-hrm-away />
        <ox-hrm-coming />
      </div>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; max-width: 76rem; padding-bottom: 1.5rem; }
    .hello .grow { flex-basis: 14rem; }
    .parts { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; align-items: start; gap: 1.25rem; }
    .parts > .stack { gap: 1.25rem; container-type: inline-size; }
    .pad { padding: 1rem; }
    .thanks li { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.75rem 1rem; }
    .thanks li + li { border-top: 1px solid var(--p-content-border-color); }
    @container (max-width: 56rem) { .parts { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class HomePage {
  protected readonly office = inject(Office);
  protected readonly inbox = inject(Inbox);
  private readonly files = inject(Files);
  private readonly staff = inject(Staff);
  protected readonly hello = ((hour) => (hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'))(new Date().getHours());
  protected readonly date = `${weekdayName(today())}, ${longDay(today())}`;
  protected readonly name = computed(() => firstName(this.staff.me().name));
  protected readonly thanks = computed(() => [...this.files.thanks()].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 3));
}
