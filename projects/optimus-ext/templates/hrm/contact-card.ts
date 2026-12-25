import { Component, computed, inject, input } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Card } from './card';
import { LOOK } from './look';
import type { OwnField, Person } from './model';
import { OWN_FIELDS } from './names';
import { Office } from './office';
import { Staff } from './staff';
import { ageOn, listed, longDay, shortDay, today } from './words';

const PRIVATE: readonly OwnField[] = ['privatePhone', 'privateEmail', 'address', 'emergency'];
const LANGUAGES = ['Arabic', 'Croatian', 'Czech', 'Dutch', 'English', 'French', 'German', 'Italian', 'Polish', 'Spanish', 'Swedish', 'Turkish', 'Urdu'];

/** How to reach somebody: at work for everybody, at home for themselves and the office. */
@Component({
  selector: 'ox-hrm-contact',
  imports: [Button, Card, FormsModule, OxInlineEdit, OxItemPicker],
  template: `
    @let own = person();
    <ox-hrm-card [title]="self() ? 'How to reach you' : 'How to reach them'">
      <dl>
        <dt>Work mail</dt><dd class="flat"><a class="link cut" [href]="'mailto:' + own.email">{{ own.email }}</a><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-copy" ariaLabel="Copy the work mail" title="Copy" (onClick)="copy(own.email)" /></dd>
        <dt>Work phone</dt><dd>@if (hr()) { <ox-inline-edit class="edit" size="small" ariaLabel="Work phone" [value]="own.phone" (onCommit)="staff.set([own.id], { phone: '' + $event }, 'The work phone is changed')" /> } @else if (own.phone) { <a class="link flat" [href]="'tel:' + own.phone.split(' ').join('')">{{ own.phone }}</a> } @else { <span class="flat muted">None</span> }</dd>
        <dt>Speaks</dt><dd class="flat"><span class="grow">{{ list(own.speaks) }}</span>@if (self()) { <ox-item-picker iconOnly label="Languages" icon="pi pi-pencil" multiple [items]="languages" [selected]="own.speaks" (selectedChange)="staff.own(own.id, { speaks: $event })" /> }</dd>
        <dt>Birthday</dt><dd class="flat">{{ birthday() }}</dd>
      </dl>
      @if (home()) {
        <h4 class="small muted"><i class="pi pi-lock" aria-hidden="true"></i>At home, only for {{ self() ? 'you' : 'them' }} and the office</h4>
        <dl>
          @for (field of fields; track field) {
            <dt>{{ names[field].name }}</dt>
            <dd>
              <ox-inline-edit class="edit" size="small" [ariaLabel]="names[field].name" [value]="own[field]" [display]="own[field] || 'Not known'" (onCommit)="staff.ask(own.id, field, '' + $event)" />
              @if (staff.requestOf(own.id, field); as asked) { <p class="small asked"><i class="pi pi-hourglass" aria-hidden="true"></i><span>{{ hr() ? 'Wants it to be' : 'Asked' }}: {{ asked.value }}</span>@if (hr()) { <p-button size="small" [text]="true" label="Agree" (onClick)="staff.decide(asked.id, true)" /><p-button size="small" severity="secondary" [text]="true" label="Refuse" (onClick)="staff.decide(asked.id, false)" /> }</p> }
            </dd>
          }
        </dl>
      }
    </ox-hrm-card>
  `,
  styles: [LOOK, `
    :host { display: block; }
    dl { display: grid; grid-template-columns: 7rem minmax(0, 1fr); align-items: start; gap: 0.125rem 0.5rem; }
    dt { padding-top: 0.3125rem; color: var(--p-text-muted-color); font-size: 0.875rem; line-height: 1.5rem; }
    dd { display: flex; flex-wrap: wrap; align-items: center; min-width: 0; min-height: 2.125rem; }
    .flat { flex-wrap: nowrap; gap: 0.25rem; padding-inline-start: 0.375rem; }
    .edit { flex: 1; min-width: 0; margin-inline-start: 0.375rem; }
    h4 { display: flex; align-items: center; gap: 0.375rem; margin: 0.75rem 0 0.5rem; padding-top: 0.875rem; border-top: 1px solid var(--p-content-border-color); font-weight: 400; }
    .asked { display: flex; flex-wrap: wrap; flex-basis: 100%; align-items: center; gap: 0.25rem 0.5rem; padding-inline-start: 0.375rem; color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
  `],
})
export class ContactCard {
  protected readonly staff = inject(Staff);
  private readonly office = inject(Office);
  readonly person = input.required<Person>();
  protected readonly names = OWN_FIELDS;
  protected readonly fields = PRIVATE;
  protected readonly languages = LANGUAGES.map((id) => ({ id, label: id }));
  protected readonly list = listed;
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly self = computed(() => this.person().id === this.office.viewer());
  protected readonly home = computed(() => this.staff.may('home', this.person().id));
  /** The year only for who may know the age. */
  protected readonly birthday = computed(() => {
    const { born } = this.person();
    if (!born) return 'Not known';
    return this.home() ? `${longDay(born)}, ${ageOn(born, today())} years old` : shortDay(born);
  });

  protected async copy(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.office.say('Copied');
    } catch {
      this.office.say('The browser does not allow copying');
    }
  }
}
