import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Alerts } from './alerts';
import { ContactDialog, WAYS } from './contact-dialog';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Contact } from './model';
import { count, listed } from './words';

/** Who can be told, and how to reach them. */
@Component({
  selector: 'ox-monitoring-contacts',
  imports: [Button, ContactDialog],
  template: `
    <div class="cards">
      @for (own of rows(); track own.contact.id) {
        <section class="box" [attr.aria-label]="own.contact.name">
          <header><h2 class="sub grow">{{ own.contact.name }}</h2>
            @if (desk.edits()) {
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + own.contact.name" title="Change" (onClick)="editing.set(own.contact)" />
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.contact.name" [title]="own.routes ? 'A route goes here: change that first' : 'Delete'" [disabled]="own.routes > 0" (onClick)="alerts.removeContact(own.contact.id)" />
            }
          </header>
          <ul>@for (way of own.contact.ways; track $index) { <li class="line"><i [class]="ways[way.kind].icon" aria-hidden="true"></i><span class="muted small kind">{{ ways[way.kind].name }}</span><span class="cut">{{ way.to }}</span></li> }</ul>
          <footer class="line"><span class="muted small grow">{{ own.said }}</span>@if (desk.edits()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-send" label="Send a test" [ariaLabel]="'Send a test to ' + own.contact.name" (onClick)="test(own.contact)" /> }</footer>
        </section>
      }
    </div>
    @if (desk.edits()) { <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="New contact" (onClick)="editing.set({ id: '', name: '', ways: [{ kind: 'mail', to: '' }] })" /></div> }
    <ox-monitoring-contact [(contact)]="editing" />
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(20rem, 100%), 1fr)); gap: 1rem; }
    section { display: flex; flex-direction: column; }
    ul { flex: 1; padding: 0.625rem 1rem; }
    li { min-height: 2rem; }
    li i { color: var(--p-text-muted-color); }
    .kind { width: 4.5rem; }
    footer { min-height: 3rem; padding: 0.375rem 1rem; border-top: 1px solid var(--p-content-border-color); }
  `],
})
export class ContactsTab {
  protected readonly alerts = inject(Alerts);
  protected readonly desk = inject(Desk);
  protected readonly ways = WAYS;
  protected readonly editing = signal<Contact | null>(null);
  protected readonly rows = computed(() => this.alerts.contacts().map((contact) => {
    const routes = this.alerts.routes().filter((own) => own.contact === contact.id).length;
    return { contact, routes, said: routes ? `${count(routes, 'route')} ${routes === 1 ? 'goes' : 'go'} here` : 'No route goes here' };
  }));

  /** Nothing is sent here: ask your server to do it. */
  protected test({ ways }: Contact): void {
    this.desk.say(`A test is on its way to ${listed(ways.map(({ to }) => to))}`);
  }
}
