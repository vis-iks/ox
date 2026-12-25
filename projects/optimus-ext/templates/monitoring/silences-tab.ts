import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { Alerts } from './alerts';
import { Clock } from './clock';
import { Desk } from './desk';
import { LOOK } from './look';
import { MatcherList } from './matcher-list';
import type { Silence } from './model';
import { Face } from './parts';
import { isOn } from './watch';
import { dayWord, lasting, listed } from './words';

/** What is kept quiet: now, later, and before. */
@Component({
  selector: 'ox-monitoring-silences',
  imports: [Button, Face, MatcherList, OxEmptyState],
  template: `
    @for (group of groups(); track group.name) {
      <section class="box">
        <header><h2 class="sub">{{ group.name }}</h2><span class="muted small">{{ group.all.length }}</span></header>
        <ul>
          @for (own of group.all; track own.id) {
            <li>
              <ox-monitoring-face [id]="own.by" />
              <div class="text">
                <strong>{{ own.why || 'Without a reason' }}</strong>
                <ox-monitoring-matchers [matchers]="own.matchers" />
                <span class="muted small">{{ when(own) }}{{ group.id === 'now' ? '. ' + holds(own) : '' }}</span>
              </div>
              @if (desk.edits()) {
                <div class="line">
                  @if (group.id === 'past') { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-refresh" label="Again" (onClick)="again(own)" /> }
                  @else {
                    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change: ' + own.why" title="Change" (onClick)="alerts.silencing.set(own)" />
                    <p-button size="small" severity="secondary" [outlined]="true" label="End it" [ariaLabel]="'End it: ' + own.why" (onClick)="alerts.endSilence(own.id)" />
                  }
                </div>
              }
            </li>
          }
        </ul>
      </section>
    } @empty { <ox-empty-state title="Nothing is kept quiet" text="A silence keeps alerts from telling anybody, while you work on something." /> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    li { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: start; gap: 0.75rem; padding: 0.75rem 1rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .text { display: grid; gap: 0.25rem; }
    .text strong { font-weight: 500; overflow-wrap: anywhere; }
    @container (max-width: 34rem) { li > .line { grid-column: 2; } }
  `],
})
export class SilencesTab {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  private readonly clock = inject(Clock);
  protected readonly groups = computed(() => {
    const now = this.clock.now();
    const all = this.alerts.silences();
    return [
      { id: 'now', name: 'Quiet now', all: all.filter((own) => isOn(own, now)) },
      { id: 'later', name: 'Later', all: all.filter(({ from }) => Date.parse(from) > now) },
      { id: 'past', name: 'Over', all: all.filter(({ to }) => Date.parse(to) <= now) },
    ].filter((own) => own.all.length);
  });

  protected when({ from, to }: Silence): string {
    const now = this.clock.now();
    const say = (at: number): string => dayWord(at, this.clock.zone());
    const [begin, end] = [Date.parse(from), Date.parse(to)];
    return begin <= now && now < end ? `Until ${say(end).replace('Today, ', '')}, ${lasting(end - now)} more` : `${say(begin)} – ${say(end)}`;
  }
  protected holds({ matchers }: Silence): string {
    const names = [...new Set(this.alerts.quieted(matchers).filter(({ state }) => state === 'firing' || state === 'waiting').map(({ rule }) => rule.name))];
    return names.length ? `Keeps ${listed(names)} quiet` : 'Nothing that it keeps quiet is going off';
  }
  protected again({ matchers, why }: Silence): void {
    this.alerts.silencing.set({ matchers, why });
  }
}
