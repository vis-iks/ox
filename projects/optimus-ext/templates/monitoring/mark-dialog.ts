import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDatetimePicker } from 'optimus-ext/datetime-picker';
import { Current } from './current';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { MarkKind } from './model';
import { MINUTE } from './noise';
import { toField } from './words';

/** Writes something on the charts: a deploy, an incident or a note, at a moment or for a while. */
@Component({
  selector: 'ox-monitoring-mark',
  imports: [Button, Checkbox, DIALOG, FormsModule, InputText, OxDatetimePicker, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Add a mark" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!current.marking()" (visibleChange)="$event || current.marking.set(null)">
      @if (current.marking()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-mark-text">What happened</label><input pInputText id="monitoring-mark-text" name="text" autocomplete="off" [placeholder]="own().kind === 'deploy' ? 'payments 3.18.1' : ''" [ngModel]="own().text" (ngModelChange)="set({ text: $event })" /></div>
          <p-selectbutton name="kind" [options]="kinds" optionLabel="name" optionValue="id" [allowEmpty]="false" ariaLabel="Kind of mark" [ngModel]="own().kind" (ngModelChange)="set({ kind: $event })" />
          <div class="two">
            <div class="field"><label for="monitoring-mark-at">{{ own().kind === 'incident' ? 'From' : 'When' }}</label><ox-datetime-picker inputId="monitoring-mark-at" name="at" [clearable]="false" [minuteStep]="1" [ngModel]="own().at" (ngModelChange)="$event && set({ at: $event })" /></div>
            @if (own().kind === 'incident') { <div class="field"><label for="monitoring-mark-to">Until</label><ox-datetime-picker inputId="monitoring-mark-to" name="to" [minuteStep]="1" placeholder="Still going on" [min]="own().at" [ngModel]="own().to" (ngModelChange)="set({ to: $event })" /></div> }
          </div>
          <label class="line"><p-checkbox [binary]="true" name="here" [ngModel]="own().here" (ngModelChange)="set({ here: $event })" />Only on this dashboard</label>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="current.marking.set(null)" /><p-button label="Add" [disabled]="!own().text.trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `label.line { cursor: pointer; }`],
})
export class MarkDialog {
  protected readonly current = inject(Current);
  protected readonly kinds = (['note', 'deploy', 'incident'] as const).map((id) => ({ id, name: { note: 'Note', deploy: 'Deploy', incident: 'Incident' }[id] }));
  private readonly begin = computed(() => this.current.marking());
  protected readonly own = linkedSignal(() => ({ text: '', kind: 'note' as MarkKind, at: toField(this.begin()?.at ?? Date.now()), to: this.begin()?.until ? toField(this.begin()!.until!) : null as string | null, here: false }));

  protected set(patch: Partial<{ text: string; kind: MarkKind; at: string; to: string | null; here: boolean }>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    const { text, kind, at, to, here } = this.own();
    if (!text.trim()) return;
    const from = Date.parse(at);
    const until = kind === 'incident' ? (to ? Math.max(from + MINUTE, Date.parse(to)) : Date.now()) : undefined;
    this.current.addMark({ kind, at: from, text: text.trim(), ...(until ? { until } : {}), ...(here ? { board: this.current.id()! } : {}) });
    this.current.marking.set(null);
  }
}
