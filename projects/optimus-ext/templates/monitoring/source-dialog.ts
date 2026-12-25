import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputNumber } from '@openng/optimus-ui/inputnumber';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Password } from '@openng/optimus-ui/password';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Source } from './model';
import { Sources, type Tested, probe } from './sources';
import { newId } from './words';

const NEW: Source = { id: '', name: '', kind: 'metrics', address: '', timeout: 30, user: '', secret: '', main: false };

/** Where to ask, and with which name. Test it before you save it. */
@Component({
  selector: 'ox-monitoring-source',
  imports: [Button, Checkbox, DIALOG, FormsModule, InputNumber, InputText, Password, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="source()?.id ? own().name : 'New data source'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="!!source()" (visibleChange)="$event || source.set(null)">
      @if (source()) {
        <form class="stack" autocomplete="off" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-source-name">Name</label><input pInputText id="monitoring-source-name" name="name" autocomplete="off" [ngModel]="own().name" (ngModelChange)="set({ name: $event })" /></div>
          <div class="field"><span class="label">What it has</span><p-selectbutton name="kind" ariaLabel="What it has" [options]="kinds" optionLabel="name" optionValue="id" [allowEmpty]="false" [disabled]="!!own().id" [ngModel]="own().kind" (ngModelChange)="set({ kind: $event })" /></div>
          <div class="field"><label for="monitoring-source-address">Address</label><input pInputText id="monitoring-source-address" name="address" autocomplete="off" placeholder="https://numbers.rowseven.example" [ngModel]="own().address" (ngModelChange)="set({ address: $event })" /></div>
          <div class="three">
            <div class="field"><label for="monitoring-source-timeout">Gives up after</label><p-inputnumber inputId="monitoring-source-timeout" name="timeout" fluid suffix=" s" [min]="1" [max]="300" [showButtons]="true" [ngModel]="own().timeout" (ngModelChange)="set({ timeout: $event ?? 30 })" /></div>
            <div class="field"><label for="monitoring-source-user">User</label><input pInputText id="monitoring-source-user" name="user" autocomplete="off" placeholder="Can stay empty" [ngModel]="own().user" (ngModelChange)="set({ user: $event })" /></div>
            <div class="field"><label for="monitoring-source-secret">Password</label><p-password inputId="monitoring-source-secret" name="secret" fluid autocomplete="new-password" [feedback]="false" [toggleMask]="true" [ngModel]="own().secret" (ngModelChange)="set({ secret: $event })" /></div>
          </div>
          <label class="line check"><p-checkbox name="main" [binary]="true" [disabled]="!!source()?.main" [ngModel]="own().main" (ngModelChange)="set({ main: $event })" />New panels ask this one</label>
          <div class="line wrap"><p-button type="button" size="small" severity="secondary" [outlined]="true" label="Test" (onClick)="tested.set(probe(own()))" />@if (tested(); as result) { <span class="small" role="status" [class.bad]="!result.good"><i [class]="result.good ? 'pi pi-check-circle' : 'pi pi-times-circle'" aria-hidden="true"></i>{{ result.text }}</span> }</div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="source.set(null)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.three { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: 1rem; } .check { cursor: pointer; } [role='status'] i { margin-inline-end: 0.375rem; }`],
})
export class SourceDialog {
  private readonly sources = inject(Sources);
  /** Without an id it is a new one. */
  readonly source = model<Source | null>(null);
  protected readonly probe = probe;
  protected readonly kinds = [{ id: 'metrics', name: 'Numbers' }, { id: 'logs', name: 'Log' }, { id: 'traces', name: 'Requests' }];
  protected readonly own = linkedSignal<Source>(() => this.source() ?? NEW);
  /** What the test said; another address makes it old. */
  protected readonly tested = linkedSignal<string, Tested | null>({ source: () => [this.source()?.id, this.own().address, this.own().kind].join(' '), computation: () => null });
  protected readonly ready = computed(() => !!this.own().name.trim() && !!this.own().address.trim());

  protected set(patch: Partial<Source>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected save(): void {
    if (!this.ready()) return;
    this.sources.save({ ...this.own(), name: this.own().name.trim(), address: this.own().address.trim(), id: this.own().id || newId('source') });
    this.source.set(null);
  }
}
