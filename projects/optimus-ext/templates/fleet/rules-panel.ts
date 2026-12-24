import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { ALARM_KINDS, type AlarmKind, Alarms, PEOPLE } from './alarms';
import { Fleet } from './fleet-store';
import { LOOK } from './look';

const SAYS: Readonly<Record<AlarmKind, readonly [before: string, after: string]>> = {
  speed: ['Over the limit by', ''], area: ['', ''], stop: ['Stands still for', ''], silent: ['Not heard for', ''], level: ['Below', ''], warm: ['Above', ''], care: ['', 'before it is due'],
};

/** When to raise an alarm, and who hears it. */
@Component({
  selector: 'ox-fleet-rules',
  imports: [Button, FormsModule, InputNumber, OxItemPicker, ToggleSwitch],
  template: `
    <ul>
      @for (rule of alarms.rules(); track rule.id) {
        <li [class.off]="!rule.on">
          <label class="line between tight"><span class="line tight"><i [class]="kinds[rule.kind].icon" [style.color]="kinds[rule.kind].color" aria-hidden="true"></i><strong>{{ kinds[rule.kind].label }}</strong></span><p-toggleswitch [ariaLabel]="kinds[rule.kind].label" [ngModel]="rule.on" (ngModelChange)="alarms.change(rule.id, { on: $event })" /></label>
          @if (rule.on) {
            @if (rule.kind === 'area') {
              <p class="muted">Each area says for itself whether going in or out counts. <button type="button" class="link" (click)="fleet.panel.set('areas')">See the areas</button></p>
            } @else {
              <div class="line value">{{ says[rule.kind][0] }}<p-inputnumber size="small" [ariaLabel]="kinds[rule.kind].label + ', ' + kinds[rule.kind].unit" [suffix]="' ' + kinds[rule.kind].unit" [min]="1" [max]="20000" [ngModel]="rule.value" (ngModelChange)="$event && alarms.change(rule.id, { value: $event })" />{{ says[rule.kind][1] }}</div>
            }
            <div class="line between tight"><span class="muted">Tells {{ rule.who.length ? rule.who.join(', ') : 'nobody' }}</span><ox-item-picker label="Who is told" icon="pi pi-user-edit" iconOnly multiple [searchable]="false" [items]="people" [selected]="rule.who" (selectedChange)="alarms.change(rule.id, { who: $event })" /></div>
          }
        </li>
      }
    </ul>
    <p-button class="back" size="small" severity="secondary" [text]="true" icon="pi pi-bell" label="Send a test" (onClick)="test()" />
  `,
  styles: [LOOK, `
    li { display: grid; gap: 0.5rem; padding-block: 0.875rem; border-bottom: 1px solid var(--p-content-border-color); }
    li:first-child { padding-top: 0.25rem; }
    label { cursor: pointer; }
    label i { width: 1.25rem; text-align: center; }
    strong { font-weight: 500; }
    .off :is(strong, i) { opacity: 0.6; }
    li > :not(label) { padding-inline-start: 1.75rem; }
    .value { font-size: 0.875rem; }
    .value ::ng-deep input { width: 6.5rem; }
    .link { padding: 0; border: 0; background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
    .link:hover { text-decoration: underline; }
  `],
})
export class RulesPanel {
  protected readonly alarms = inject(Alarms);
  protected readonly fleet = inject(Fleet);
  protected readonly kinds = ALARM_KINDS;
  protected readonly says = SAYS;
  protected readonly people = PEOPLE.map((name) => ({ id: name, label: name, icon: name === 'Planning desk' ? 'pi pi-users' : 'pi pi-user' }));

  protected test(): void {
    this.alarms.test();
  }
}
