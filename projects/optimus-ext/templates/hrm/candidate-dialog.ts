import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Hiring } from './hiring';
import { LOOK } from './look';
import { SOURCES } from './names';
import { Office } from './office';

/** Somebody who wrote, called or was named by a colleague. */
@Component({
  selector: 'ox-hrm-candidate-dialog',
  imports: [Button, Dialog, FormsModule, InputText, Select, Textarea],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'New candidate for ' + title()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [focusOnShow]="false" [style]="{ width: 'min(36rem, calc(100vw - 2rem))' }" [(visible)]="visible" (onShow)="first.focus()">
      <form class="form" (ngSubmit)="save()">
        <div class="field wide"><label for="hrm-cand-name">Name</label><input #first pInputText id="hrm-cand-name" name="name" autocomplete="off" [ngModel]="own().name" (ngModelChange)="set('name', $event)" /></div>
        <div class="field"><label for="hrm-cand-mail">Email</label><input pInputText type="email" id="hrm-cand-mail" name="email" autocomplete="off" [ngModel]="own().email" (ngModelChange)="set('email', $event)" /></div>
        <div class="field"><label for="hrm-cand-phone">Phone</label><input pInputText type="tel" id="hrm-cand-phone" name="phone" autocomplete="off" [ngModel]="own().phone" (ngModelChange)="set('phone', $event)" /></div>
        <div class="field wide"><label for="hrm-cand-source">Found us by</label><p-select inputId="hrm-cand-source" name="source" fluid appendTo="body" [options]="sources" [ngModel]="own().source" (ngModelChange)="set('source', $event)" /></div>
        <div class="field wide"><label for="hrm-cand-letter">What they wrote</label><textarea pTextarea id="hrm-cand-letter" name="letter" rows="5" [ngModel]="own().letter" (ngModelChange)="set('letter', $event)"></textarea></div>
        <button type="submit" hidden></button>
      </form>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="visible.set(false)" /><p-button label="Add" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; } .wide { grid-column: 1 / -1; } @media (max-width: 40rem) { .form { grid-template-columns: minmax(0, 1fr); } }`],
})
export class CandidateDialog {
  private readonly hiring = inject(Hiring);
  private readonly office = inject(Office);
  readonly job = input.required<string>();
  readonly visible = model(false);
  protected readonly sources = [...SOURCES];
  protected readonly own = linkedSignal({ source: () => this.visible(), computation: () => ({ name: '', email: '', phone: '', source: SOURCES[0] as string, letter: '' }) });
  protected readonly title = computed(() => this.hiring.job(this.job()).title);
  protected readonly ready = computed(() => !!this.own().name.trim() && (!this.own().email || /^\S+@\S+\.\S+$/.test(this.own().email)));

  protected set(key: 'name' | 'email' | 'phone' | 'source' | 'letter', value: string): void {
    this.own.update((own) => ({ ...own, [key]: value }));
  }
  protected save(): void {
    if (!this.ready()) return;
    const id = this.hiring.add(this.job(), { ...this.own(), name: this.own().name.trim() });
    this.visible.set(false);
    this.office.say(`${this.hiring.candidate(id)!.name} is on the board`, { label: 'Open', run: () => this.office.candidate(id) });
  }
}
