import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Popover } from '@openng/optimus-ui/popover';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { OxDurationInput } from 'optimus-ext/duration-input';
import { OxFocusBack } from 'optimus-ext/focus-back';
import { OxItemPicker, OxPickerButton } from 'optimus-ext/item-picker';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import type { Field } from './options';
import { Face, LabelTag } from './parts';
import { Pick } from './pick';
import { Project } from './project';
import { dueLook, isoDay, shortDay, spell } from './words';

/** Everything about an issue that is not its text. Press a value to change it. */
@Component({
  selector: 'ox-tracker-fields',
  imports: [Button, DatePicker, Face, FormsModule, LabelTag, OxDurationInput, OxFocusBack, OxItemPicker, OxPickerButton, OxTimeAgo, Pick, Popover, ProgressBar],
  template: `
    @let own = issue();
    <dl>
      @for (field of fields(); track field.id) { <dt>{{ field.name }}</dt><dd><ox-tracker-pick named [field]="field.id" [issue]="own" /></dd> }
      <dt>Labels</dt>
      <dd>
        <ox-item-picker multiple creatable [label]="'Labels: ' + (own.labels.length || 'none')" [items]="project.labels()" [selected]="own.labels" (selectedChange)="issues.change([own.key], { labels: $event })" (onCreate)="issues.change([own.key], { labels: own.labels.concat(issues.createLabel($event)) })">
          <ng-template oxPickerButton><span class="line wrap labels">@for (id of own.labels; track id) { <ox-tracker-label [id]="id" /> } @empty { <span class="muted">None</span> }</span></ng-template>
        </ox-item-picker>
      </dd>
      @if (own.kind === 'epic') {
        <dt>Planned</dt><dd class="flat">{{ own.from && own.to ? day(own.from) + ' to ' + day(own.to) : 'Not on the timeline' }}</dd>
      } @else {
        <dt><label [for]="'due-' + own.key">Ready by</label></dt>
        <dd [class]="look()"><p-datepicker [inputId]="'due-' + own.key" size="small" appendTo="body" dateFormat="d M yy" placeholder="No date" [showClear]="true" [ngModel]="due()" (ngModelChange)="setDue($event)" /></dd>
        <dt>Time</dt>
        <dd class="flat">
          <button type="button" class="time" aria-haspopup="dialog" (click)="time.toggle($event)">
            <span>{{ spent() ? spelled(spent()) + ' worked' : 'Nothing yet' }}@if (own.estimate) {<span class="muted"> of {{ spelled(own.estimate) }}</span>}</span>
            @if (own.estimate) { <p-progressbar aria-label="Time worked" [class.over]="spent() > own.estimate" [value]="share()" [showValue]="false" /> }
          </button>
          <p-popover #time appendTo="body" ariaLabel="Time">
            <form class="stack form" (ngSubmit)="log(); time.hide()">
              <div class="field"><label for="tracker-worked">How long did you work on it?</label><ox-duration-input inputId="tracker-worked" name="worked" placeholder="1h 30m" [ngModel]="worked()" (ngModelChange)="worked.set($event)" /></div>
              <div class="field"><label for="tracker-estimate">How long will it take in all?</label><ox-duration-input inputId="tracker-estimate" name="estimate" placeholder="2h" [ngModel]="own.estimate" (ngModelChange)="issues.change([own.key], { estimate: $event })" /></div>
              <p-button type="submit" size="small" label="Write it down" [disabled]="!worked()" />
            </form>
          </p-popover>
        </dd>
      }
      <dt>Made by</dt><dd class="flat"><ox-tracker-face size="small" [id]="own.author" /><span class="cut">{{ project.person(own.author).name }}</span></dd>
      <dt>Made</dt><dd class="flat"><ox-time-ago [at]="own.made" /></dd>
      @if (own.done) { <dt>Finished</dt><dd class="flat"><ox-time-ago [at]="own.done" /></dd> }
    </dl>
  `,
  styles: [
    LOOK,
    `
      :host { display: block; }
      dl { display: grid; grid-template-columns: 6.5rem minmax(0, 1fr); align-items: center; gap: 0.25rem 0.5rem; }
      dt { color: var(--p-text-muted-color); font-size: 0.875rem; }
      dd { display: flex; align-items: center; min-width: 0; min-height: 2.125rem; }
      .flat { gap: 0.5rem; padding-inline: 0.375rem; }
      .labels { gap: 0.25rem; }
      .late ::ng-deep input { color: var(--p-red-500); font-weight: 500; }
      .soon ::ng-deep input { color: var(--p-orange-500); font-weight: 500; }
      p-datepicker { width: 9rem; --p-inputtext-background: transparent; --p-inputtext-border-color: transparent; --p-inputtext-sm-padding-x: 0.375rem; --p-inputtext-shadow: none; }
      .time { display: grid; flex: 1; gap: 0.375rem; margin-inline: -0.375rem; padding: 0.25rem 0.375rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
      .time:hover { background: var(--p-content-hover-background); }
      p-progressbar { --p-progressbar-height: 0.25rem; }
      .over { --p-progressbar-value-background: var(--p-orange-500); }
      .form { width: 15rem; }
    `,
  ],
})
export class Fields {
  protected readonly project = inject(Project);
  protected readonly issues = inject(Issues);
  readonly issue = input.required<Issue>();
  protected readonly day = shortDay;
  protected readonly spelled = spell;
  protected readonly worked = signal<number | null>(null);
  protected readonly fields = computed<readonly { readonly id: Field; readonly name: string }[]>(() => {
    const { kind } = this.issue();
    const all = [{ id: 'assignee', name: 'Who does it' }, { id: 'priority', name: 'Priority' }, { id: 'points', name: 'Points' }, { id: 'epic', name: 'Epic' }, { id: 'sprint', name: 'Sprint' }] as const;
    // A part goes along with its issue, and an epic is larger than a sprint.
    return kind === 'epic' || kind === 'part' ? all.slice(0, 2) : all;
  });
  protected readonly spent = computed(() => this.issues.spent(this.issue()));
  protected readonly share = computed(() => Math.min(100, (this.spent() / (this.issue().estimate ?? 1)) * 100));
  protected readonly look = computed(() => dueLook(this.issue().due, this.issues.isDone(this.issue())) ?? '');
  protected readonly due = computed(() => {
    const { due } = this.issue();
    return due ? new Date(`${due}T00:00`) : null;
  });

  protected setDue(date: Date | null): void {
    this.issues.change([this.issue().key], { due: date ? isoDay(date) : null });
  }
  protected log(): void {
    const worked = this.worked();
    if (!worked) return;
    this.issues.log(this.issue().key, worked);
    this.worked.set(null);
  }
}
