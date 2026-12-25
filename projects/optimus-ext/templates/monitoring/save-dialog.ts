import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ChangeList } from './change-list';
import { Clock } from './clock';
import { Current } from './current';
import { DIALOG } from './dialog';
import { LOOK } from './look';

/** Saves a dashboard: says what is different, and asks for a word about why. */
@Component({
  selector: 'ox-monitoring-save',
  imports: [Button, ChangeList, Checkbox, DIALOG, FormsModule, InputText],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Save ' + (current.board()?.title ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="current.saving()" (visibleChange)="current.saving.set($event)">
      @if (current.saving()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-save-note">What did you change, and why?</label><input pInputText id="monitoring-save-note" name="note" placeholder="Can stay empty" autocomplete="off" [ngModel]="own().note" (ngModelChange)="set({ note: $event })" /></div>
          <ox-monitoring-changes class="box" [changes]="current.changes()" />
          @if (otherTime()) { <label class="line"><p-checkbox [binary]="true" name="time" [ngModel]="own().time" (ngModelChange)="set({ time: $event })" />Open it with this time and refresh from now on</label> }
          @if (otherValues()) { <label class="line"><p-checkbox [binary]="true" name="values" [ngModel]="own().values" (ngModelChange)="set({ values: $event })" />Open it with what is picked at the top now</label> }
          @if (trouble(); as text) { <p class="small bad" role="status">{{ text }}</p> }
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="current.saving.set(false)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `ox-monitoring-changes { max-height: 16rem; overflow: auto; } label.line { cursor: pointer; }`],
})
export class SaveDialog {
  protected readonly current = inject(Current);
  private readonly clock = inject(Clock);
  protected readonly own = linkedSignal(() => ({ note: '', time: false, values: false, open: this.current.saving() }));
  protected readonly otherTime = computed(() => { const [own, { from, to }] = [this.current.board(), this.clock.range()]; return !!own && (own.from !== from || own.to !== to || own.refresh !== this.clock.refresh()); });
  protected readonly otherValues = computed(() => Object.entries(this.current.picked()).some(([name, values]) => this.current.board()?.variables.some((own) => own.name === name && own.value.join() !== values.join())));
  protected readonly trouble = computed(() => (this.current.board()?.title.trim() ? null : 'A dashboard needs a name'));
  protected readonly ready = computed(() => !this.trouble() && (this.current.dirty() || this.own().time || this.own().values));

  protected set(patch: Partial<{ note: string; time: boolean; values: boolean }>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (this.ready()) this.current.save(this.own().note, this.own());
  }
}
