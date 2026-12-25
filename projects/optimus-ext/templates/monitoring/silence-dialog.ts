import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Alerts } from './alerts';
import { DIALOG } from './dialog';
import { LabelMatchers } from './label-matchers';
import { LOOK } from './look';
import type { Matcher } from './model';
import { HOUR } from './noise';
import { StateTag } from './parts';
import { count, toField } from './words';

const LENGTHS = [{ id: 1, name: '1 h' }, { id: 4, name: '4 h' }, { id: 12, name: '12 h' }, { id: 24, name: '1 day' }, { id: 168, name: '1 week' }];

/** Keeps alerts quiet for a while. It shows which ones that are before you say yes. */
@Component({
  selector: 'ox-monitoring-silence',
  imports: [Button, DIALOG, FormsModule, InputText, LabelMatchers, OxDatetimePicker, SelectButton, StateTag],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="alerts.silencing()?.id ? 'Change the silence' : 'New silence'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(40rem, calc(100vw - 2rem))' }" [visible]="!!alerts.silencing()" (visibleChange)="$event || alerts.silencing.set(null)">
      @if (alerts.silencing()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-silence-why">Why</label><input pInputText id="monitoring-silence-why" name="why" autocomplete="off" placeholder="Moving to a new version" [(ngModel)]="why" /></div>
          <div class="field"><span class="label">Quiet are alerts where</span><ox-monitoring-label-matchers none="Choose at least one label" [(matchers)]="matchers" /></div>
          <div class="field"><span class="label">For how long</span><p-selectbutton size="small" name="length" ariaLabel="For how long" [options]="lengths" optionLabel="name" optionValue="id" [allowEmpty]="false" [ngModel]="length()" (ngModelChange)="lasts($event)" /></div>
          <div class="two">
            <div class="field"><label for="monitoring-silence-from">From</label><ox-datetime-picker inputId="monitoring-silence-from" name="from" [clearable]="false" [(ngModel)]="from" /></div>
            <div class="field"><label for="monitoring-silence-to">Until</label><ox-datetime-picker inputId="monitoring-silence-to" name="to" [clearable]="false" [min]="from()" [(ngModel)]="to" /></div>
          </div>
          @if (matchers().length) {
            <div class="field"><span class="label" role="status">{{ many() }}</span><ul class="box">@for (own of fits().slice(0, 6); track own.id) { <li class="line"><span class="grow cut">{{ own.rule.name }} <span class="muted">{{ own.name }}</span></span><ox-monitoring-state [state]="own.state" /></li> }</ul></div>
          }
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="alerts.silencing.set(null)" /><p-button [label]="alerts.silencing()?.id ? 'Save' : 'Keep quiet'" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    ul:empty { display: none; }
    li { min-height: 2.25rem; padding: 0.125rem 0.75rem; font-size: 0.875rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    li .muted { margin-inline-start: 0.375rem; }
  `],
})
export class SilenceDialog {
  protected readonly alerts = inject(Alerts);
  protected readonly lengths = LENGTHS;
  protected readonly why = linkedSignal(() => this.alerts.silencing()?.why ?? '');
  protected readonly matchers = linkedSignal<readonly Matcher[]>(() => this.alerts.silencing()?.matchers ?? []);
  protected readonly from = linkedSignal(() => this.at(this.alerts.silencing()?.from, 0));
  protected readonly to = linkedSignal(() => this.at(this.alerts.silencing()?.to, 4 * HOUR));
  /** The button that is down: whatever lies between the two moments. */
  protected readonly length = computed(() => (Date.parse(this.to()) - Date.parse(this.from())) / HOUR);
  protected readonly fits = computed(() => (this.alerts.silencing() && this.matchers().length ? this.alerts.quieted(this.matchers()) : []));
  protected readonly many = computed(() => (this.fits().length ? `That is ${count(this.fits().length, 'alert')} now` : 'No alert has these labels now'));
  protected readonly ready = computed(() => this.matchers().length > 0 && this.matchers().every(({ value }) => value) && Date.parse(this.to()) > Date.parse(this.from()));

  private at(own: string | undefined, later: number): string {
    return toField(own ? Date.parse(own) : Date.now() + later);
  }
  protected lasts(hours: number): void {
    this.to.set(toField(Date.parse(this.from()) + hours * HOUR));
  }
  protected save(): void {
    if (!this.ready()) return;
    this.alerts.saveSilence({ id: this.alerts.silencing()!.id, matchers: this.matchers(), why: this.why().trim(), from: new Date(this.from()).toISOString(), to: new Date(this.to()).toISOString() });
    this.alerts.silencing.set(null);
  }
}
