import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Right } from './model';
import { RightSelect } from './right-select';
import { Sharing, atLeast } from './sharing';
import { people } from './words';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** An invitation by mail to one person or many, with what they can open from the start. */
@Component({
  selector: 'ox-passwords-invite',
  imports: [Button, Checkbox, DIALOG, FormsModule, RightSelect, Textarea, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Invite to ' + (circle()?.name ?? '')" [modal]="true" [draggable]="false" [resizable]="false" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!circle()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="sharing.form.set(null)">
      @if (circle(); as own) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field">
            <label for="passwords-invite">Their mail addresses</label>
            <textarea #field pTextarea fluid id="passwords-invite" name="emails" rows="2" autocomplete="off" aria-describedby="passwords-invite-help" [ngModel]="text()" (ngModelChange)="text.set($event)" (keydown.control.enter)="save()"></textarea>
            <span id="passwords-invite-help" class="small" [class.muted]="!wrong()" [class.bad]="wrong()">{{ wrong() ? wrong() + ' is not a mail address' : 'More than one? Put a comma or a new line between them.' }}</span>
          </div>
          @if (own.groups.length) {
            <div class="field" role="group" aria-label="Groups"><span class="label">Groups</span><div class="line wrap picks">@for (group of own.groups; track group.id) { <span class="line"><p-checkbox name="groups" [inputId]="'passwords-invite-' + group.id" [value]="group.id" [ngModel]="groups()" (ngModelChange)="groups.set($event)" /><label [for]="'passwords-invite-' + group.id">{{ group.name }}</label></span> }</div></div>
          }
          <div class="field" role="group" aria-label="Vaults"><span class="label">{{ own.groups.length ? 'Vaults, beside those of their groups' : 'Vaults' }}</span>
            @for (vault of vaults(); track vault.id) { <div class="line"><i [class]="vault.icon + ' muted'" aria-hidden="true"></i><span class="grow cut">{{ vault.name }}</span><ox-passwords-right [label]="'What they may do in ' + vault.name" [value]="rights()[vault.id] ?? null" (change)="setRight(vault.id, $event)" /></div> }
          </div>
          <div class="line"><p-toggleswitch inputId="passwords-invite-runs" name="runs" [ngModel]="runs()" (ngModelChange)="runs.set($event)" /><label for="passwords-invite-runs">They look after {{ own.name }} too</label></div>
          <p class="muted small">They get a mail. After they said yes you let them in, so you can be sure it is them.</p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="sharing.form.set(null)" /><p-button [label]="emails().length > 1 ? 'Invite ' + many(emails().length) : 'Invite'" [disabled]="!emails().length || !!wrong()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.picks { gap: 0.5rem 1.25rem; }`],
})
export class InviteDialog {
  protected readonly sharing = inject(Sharing);
  protected readonly field = viewChild<ElementRef<HTMLTextAreaElement>>('field');
  protected readonly many = people;
  protected readonly circle = computed(() => this.sharing.circle(this.sharing.formOf('invite')?.circle));
  protected readonly vaults = computed(() => this.sharing.vaultsOf(this.circle()?.id ?? '').filter(({ id }) => atLeast(this.sharing.myRight(id), 'manage')));
  protected readonly text = linkedSignal<unknown, string>({ source: this.sharing.form, computation: () => '' });
  protected readonly runs = linkedSignal<unknown, boolean>({ source: this.sharing.form, computation: () => false });
  protected readonly groups = linkedSignal<unknown, readonly string[]>({ source: this.sharing.form, computation: () => [] });
  protected readonly rights = linkedSignal<unknown, Readonly<Record<string, Right>>>({ source: this.sharing.form, computation: () => ({}) });
  protected readonly emails = computed(() => this.text().split(/[\s,;]+/).filter(Boolean));
  protected readonly wrong = computed(() => this.emails().find((email) => !EMAIL.test(email)));

  protected setRight(vault: string, right: Right | null): void {
    this.rights.update(({ [vault]: _, ...rest }) => (right ? { ...rest, [vault]: right } : rest));
  }
  protected save(): void {
    const circle = this.circle();
    if (!circle || !this.emails().length || this.wrong()) return;
    this.sharing.invite(circle.id, this.emails(), this.runs(), this.groups(), this.rights());
    this.sharing.form.set(null);
  }
}
