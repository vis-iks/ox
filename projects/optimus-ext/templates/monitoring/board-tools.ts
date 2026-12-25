import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Popover } from '@openng/optimus-ui/popover';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { MARK_LOOKS } from './chart';
import { Clock } from './clock';
import { Current } from './current';
import { Desk } from './desk';
import type { Mark, MarkKind } from './model';
import { MINUTE } from './noise';
import { TimeTools } from './time-tools';
import { VariablePicker } from './variable-picker';
import { HERE, dayWord } from './words';

/** The line above a dashboard: what it is about, what is drawn over the charts, and when. */
@Component({
  selector: 'ox-monitoring-board-tools',
  imports: [Button, Checkbox, FormsModule, OxFocusBack, Popover, SelectButton, TimeTools, VariablePicker],
  template: `
    <div class="variables">@for (own of variables(); track own.name) { <ox-monitoring-variable [variable]="own" /> }</div>
    <div class="end">
      <p-button size="small" severity="secondary" [text]="true" icon="pi pi-flag" ariaLabel="Marks and time zone" title="Marks and time zone" (onClick)="over.toggle($event)" />
      <p-popover #over ariaLabel="Marks and time zone" appendTo="body">
        <div class="over">
          <p class="head">Marks on the charts</p>
          @for (own of kinds; track own.id) { <label><p-checkbox [binary]="true" [inputId]="'mark-' + own.id" [ngModel]="current.kinds().includes(own.id)" (ngModelChange)="current.toggleMarks(own.id)" /><i [class]="own.icon" [style.color]="own.colour" aria-hidden="true"></i>{{ own.name }}</label> }
          @if (latest().length) {
            <ul>
              @for (own of latest(); track own.id) {
                <li><button type="button" class="mark" [title]="'Look at it'" (click)="over.hide(); look(own)"><span>{{ own.text }}</span><small>{{ dayWord(own.at, clock.zone()) }}</small></button>@if (desk.edits()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove ' + own.text" (onClick)="current.removeMark(own.id)" /> }</li>
              }
            </ul>
          }
          @if (desk.edits()) { <div><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a mark" (onClick)="over.hide(); current.marking.set({ at: clock.now() })" /></div> }
          <p class="head">Times are those of</p>
          <p-selectbutton size="small" [options]="zones" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="Time zone" [ngModel]="clock.zone()" (ngModelChange)="clock.setZone($event)" />
        </div>
      </p-popover>
      <ox-monitoring-time />
    </div>
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem 1rem; min-width: 0; }
    .variables { display: flex; flex-wrap: wrap; gap: 0.25rem 0.5rem; min-width: 0; }
    .variables:empty { display: none; }
    .end { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; min-width: 0; margin-inline-start: auto; }
    p-popover { display: contents; }
    @container (max-width: 30rem) { .variables { flex: 1; } .end { display: contents; } }
    .over { display: grid; gap: 0.625rem; width: min(17rem, 80vw); }
    .over ul { display: grid; margin: 0 -0.5rem; padding: 0; list-style: none; }
    .over li { display: flex; align-items: center; }
    .mark { display: flex; flex: 1; align-items: baseline; justify-content: space-between; gap: 0.5rem; min-width: 0; padding: 0.25rem 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; text-align: start; cursor: pointer; }
    .mark:hover { background: var(--p-content-hover-background); }
    .mark span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mark small { flex: none; color: var(--p-text-muted-color); font-size: 0.8125rem; }
    .over label { display: flex; align-items: center; gap: 0.5rem; cursor: pointer; }
    .head { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    .head ~ .head { margin-top: 0.375rem; }
  `,
})
export class BoardTools {
  protected readonly clock = inject(Clock);
  protected readonly current = inject(Current);
  protected readonly desk = inject(Desk);
  protected readonly kinds = (['deploy', 'incident', 'note'] as const satisfies readonly MarkKind[]).map((id) => ({ id, ...MARK_LOOKS[id] }));
  protected readonly zones = [{ id: HERE, name: 'This computer' }, { id: 'UTC', name: 'UTC' }];
  protected readonly dayWord = dayWord;
  /** The last few of what is drawn, to go there. */
  protected readonly latest = computed(() => [...this.current.marks()].sort((a, b) => b.at - a.at).slice(0, 5));
  protected readonly variables = computed(() => this.current.board()?.variables ?? []);

  /** Goes to the time around a mark. */
  protected look({ at, until }: Mark): void {
    this.clock.zoom(at - 45 * MINUTE, Math.min(this.clock.now(), (until ?? at) + 45 * MINUTE));
  }
}
