import { Component } from '@angular/core';
import { LOOK } from './look';

type Seen = 'yes' | 'own' | 'no';
const SEEN: Readonly<Record<Seen, { readonly icon: string; readonly name: string }>> = {
  yes: { icon: 'pi pi-check', name: 'Yes' },
  own: { icon: 'pi pi-user', name: 'Only when they share it' },
  no: { icon: 'pi pi-minus', name: 'No' },
};
/** What `Staff.may` and the pages decide, in a table. */
const RIGHTS: readonly { readonly name: string; readonly them: Seen; readonly lead: Seen; readonly office: Seen; readonly all: Seen }[] = [
  { name: 'Work mail and phone, teams, places and work until now', them: 'yes', lead: 'yes', office: 'yes', all: 'yes' },
  { name: 'Skills', them: 'yes', lead: 'yes', office: 'yes', all: 'yes' },
  { name: 'Allergies and food', them: 'yes', lead: 'own', office: 'own', all: 'own' },
  { name: 'Why somebody is away', them: 'yes', lead: 'yes', office: 'yes', all: 'no' },
  { name: 'Hours, reviews and papers', them: 'yes', lead: 'yes', office: 'yes', all: 'no' },
  { name: 'How somebody can grow', them: 'no', lead: 'yes', office: 'yes', all: 'no' },
  { name: 'Private phone, mail and address', them: 'yes', lead: 'no', office: 'yes', all: 'no' },
  { name: 'Pay', them: 'yes', lead: 'no', office: 'yes', all: 'no' },
  { name: 'What two people write about their 1-on-1s', them: 'yes', lead: 'yes', office: 'no', all: 'no' },
];

/** Who sees what about somebody. */
@Component({
  selector: 'ox-hrm-settings-rights',
  template: `
    <div class="box scroll">
      <table>
        <thead><tr><th scope="col">About somebody</th><th scope="col">They</th><th scope="col">Their lead</th><th scope="col">The office</th><th scope="col">Colleagues</th></tr></thead>
        <tbody>@for (own of rights; track own.name) { <tr><th scope="row">{{ own.name }}</th>@for (seen of [own.them, own.lead, own.office, own.all]; track $index) { <td><i [class]="names[seen].icon + ' ' + seen" role="img" [attr.aria-label]="names[seen].name" [title]="names[seen].name"></i></td> }</tr> }</tbody>
      </table>
    </div>
    <p class="muted small line"><i class="pi pi-user own" aria-hidden="true"></i>Only when they share it</p>
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; }
    .scroll { overflow-x: auto; }
    table { width: 100%; min-width: 34rem; border-collapse: collapse; }
    th, td { padding: 0.625rem 0.5rem; text-align: center; }
    th:first-child { padding-inline-start: 1rem; text-align: start; }
    thead th { color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    tbody th { font-weight: 400; }
    tbody :is(th, td) { border-top: 1px solid var(--p-content-border-color); }
    .yes { color: var(--p-primary-color); }
    .own { color: var(--p-text-color); }
    .no { color: var(--p-text-muted-color); opacity: 0.6; }
  `],
})
export class SettingsRights {
  protected readonly rights = RIGHTS;
  protected readonly names = SEEN;
}
