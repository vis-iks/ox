import { Component, computed, inject, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { Alerts } from './alerts';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import type { Contact, Way } from './model';
import { newId } from './words';

export const WAYS: Readonly<Record<Way, { readonly name: string; readonly icon: string; readonly hint: string; readonly fits: RegExp }>> = {
  pager: { name: 'Phone', icon: 'pi pi-phone', hint: '+31 6 555 0100', fits: /^\+[\d ]{8,}$/ },
  chat: { name: 'Chat', icon: 'pi pi-hashtag', hint: '#shop', fits: /^#\S+$/ },
  mail: { name: 'Mail', icon: 'pi pi-envelope', hint: 'shop@rowseven.example', fits: /^\S+@\S+\.\S+$/ },
  web: { name: 'Address', icon: 'pi pi-globe', hint: 'https://status.rowseven.example/hooks', fits: /^https?:\/\/\S+$/ },
};

/** Somebody to tell: a name, and one way or more to reach them. */
@Component({
  selector: 'ox-monitoring-contact',
  imports: [Button, DIALOG, FormsModule, InputText, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="contact()?.id ? 'Change the contact' : 'New contact'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(32rem, calc(100vw - 2rem))' }" [visible]="!!contact()" (visibleChange)="$event || contact.set(null)">
      @if (contact()) {
        <form class="stack" (ngSubmit)="save()">
          <div class="field"><label for="monitoring-contact-name">Name</label><input pInputText id="monitoring-contact-name" name="name" autocomplete="off" [ngModel]="own().name" (ngModelChange)="set({ name: $event })" /></div>
          <div class="field"><span class="label">How to reach them</span>
            @for (way of own().ways; track $index) {
              <div class="line">
                <p-select [name]="'kind-' + $index" appendTo="body" [ariaLabel]="'Way ' + ($index + 1)" optionLabel="name" optionValue="id" [options]="kinds" [ngModel]="way.kind" (ngModelChange)="change($index, { kind: $event })" />
                <input class="grow" pInputText [name]="'to-' + $index" autocomplete="off" [attr.aria-label]="'Where, for way ' + ($index + 1)" [placeholder]="ways[way.kind].hint" [invalid]="!!way.to && !ways[way.kind].fits.test(way.to)" [ngModel]="way.to" (ngModelChange)="change($index, { to: $event })" />
                <p-button type="button" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Remove way ' + ($index + 1)" [disabled]="own().ways.length === 1" (onClick)="change($index, null)" />
              </div>
            }
            <div><p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Another way" (onClick)="add()" /></div>
          </div>
          <button type="submit" hidden></button>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="contact.set(null)" /><p-button label="Save" [disabled]="!ready()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `p-select { width: 7.5rem; flex: none; }`],
})
export class ContactDialog {
  private readonly alerts = inject(Alerts);
  /** Without an id it is a new one. */
  readonly contact = model<Contact | null>(null);
  protected readonly ways = WAYS;
  protected readonly kinds = (Object.keys(WAYS) as Way[]).map((id) => ({ id, name: WAYS[id].name }));
  protected readonly own = linkedSignal<Contact>(() => this.contact() ?? { id: '', name: '', ways: [] });
  protected readonly ready = computed(() => !!this.own().name.trim() && this.own().ways.every(({ kind, to }) => WAYS[kind].fits.test(to.trim())));

  protected set(patch: Partial<Contact>): void {
    this.own.update((own) => ({ ...own, ...patch }));
  }
  protected change(at: number, patch: Partial<Contact['ways'][number]> | null): void {
    this.set({ ways: this.own().ways.flatMap((own, one) => (one !== at ? [own] : patch ? [{ ...own, ...patch }] : [])) });
  }
  protected add(): void {
    this.set({ ways: [...this.own().ways, { kind: 'mail', to: '' }] });
  }
  protected save(): void {
    if (!this.ready()) return;
    this.alerts.saveContact({ ...this.own(), name: this.own().name.trim(), id: this.own().id || newId('contact') });
    this.contact.set(null);
  }
}
