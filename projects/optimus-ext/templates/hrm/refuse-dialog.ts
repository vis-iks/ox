import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Editor } from './editor';
import { Hiring } from './hiring';
import { LOOK } from './look';
import { REASONS } from './names';
import { Staff } from './staff';
import { firstName } from './words';

/** Saying no to a candidate: why, for ourselves, and a mail to them that is written already. */
@Component({
  selector: 'ox-hrm-refuse-dialog',
  imports: [Button, Dialog, Editor, FormsModule, Select, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'No to ' + (own()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(38rem, calc(100vw - 2rem))' }" [visible]="!!own()" (visibleChange)="hiring.refusing.set(null)">
      @if (own(); as own) {
        <div class="stack">
          <div class="field"><label for="hrm-no-why">Why, only for us</label><p-select inputId="hrm-no-why" fluid appendTo="body" [editable]="true" [options]="reasons" [ngModel]="why()" (ngModelChange)="why.set($event ?? '')" /></div>
          <div class="line"><p-toggleswitch inputId="hrm-no-mail" [ngModel]="mailing()" (ngModelChange)="mailing.set($event)" /><label for="hrm-no-mail">Write to {{ own.email }}</label></div>
          @if (mailing()) { <ox-hrm-editor [key]="'no-' + own.id" [label]="'Mail to ' + own.name" [start]="start()" (typed)="html.set($event)" /> }
        </div>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="hiring.refusing.set(null)" /><p-button severity="danger" [label]="mailing() ? 'Say no and send' : 'Say no'" [disabled]="!why().trim()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class RefuseDialog {
  protected readonly hiring = inject(Hiring);
  private readonly staff = inject(Staff);
  protected readonly reasons = [...REASONS];
  protected readonly own = computed(() => this.hiring.candidate(this.hiring.refusing()));
  protected readonly why = linkedSignal<string | undefined, string>({ source: () => this.own()?.id, computation: () => '' });
  protected readonly mailing = linkedSignal<string | undefined, boolean>({ source: () => this.own()?.id, computation: () => true });
  protected readonly start = computed(() => {
    const own = this.own();
    return own ? `<p>Hello ${firstName(own.name)},</p><p>Thank you for your time and for your interest in the job of ${this.hiring.job(own.job).title.toLowerCase()}. We chose somebody else this time.</p><p>If you want to know why, call me: I am happy to tell you.</p><p>${this.staff.me().name}</p>` : '';
  });
  protected readonly html = linkedSignal(() => this.start());

  protected save(): void {
    if (this.why().trim()) this.hiring.refuse(this.own()!.id, this.why().trim(), this.mailing() ? this.html() : '');
  }
}
