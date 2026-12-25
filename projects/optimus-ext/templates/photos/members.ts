import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { Albums } from './albums';
import { LOOK } from './look';
import type { Album, Contact, Member } from './model';
import { Face } from './parts';
import { People } from './people';

/** Who is in an album with you, and whether they only look or add photos too. */
@Component({
  selector: 'ox-photos-members',
  imports: [AutoComplete, Button, Face, FormsModule, Select, ToggleSwitch],
  template: `
    <p-autocomplete inputId="photos-invite" fluid appendTo="body" optionLabel="name" ariaLabel="Add somebody by name" placeholder="Add somebody by name" [autoOptionFocus]="true" [completeOnFocus]="true" [minQueryLength]="0" emptyMessage="Nobody else to add" [suggestions]="found()" (completeMethod)="look($event.query)" [ngModel]="text()" (ngModelChange)="text.set($event)" (onSelect)="add($event.value)">
      <ng-template #item let-own><span class="line"><ox-photos-face [contact]="own.id" /><span class="stacked"><span>{{ own.name }}</span><span class="muted small">{{ own.email }}</span></span></span></ng-template>
    </p-autocomplete>
    <ul>
      <li class="line"><ox-photos-face [contact]="album().owner" /><span class="grow cut">{{ people.contact(album().owner).name }}{{ album().owner === 'me' ? ' (you)' : '' }}</span><span class="muted small">Owner</span></li>
      @for (own of members(); track own.who) {
        <li class="line"><ox-photos-face [contact]="own.who" /><span class="grow cut">{{ own.name }}</span><p-select size="small" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'What ' + own.name + ' may do'" [options]="rights" [ngModel]="own.may" (ngModelChange)="may(own.who, $event)" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + own.name + ' out'" title="Take out" (onClick)="remove(own.who)" /></li>
      }
    </ul>
    <label class="line" for="photos-talk"><span class="grow">Everybody may comment and like</span><p-toggleswitch inputId="photos-talk" [ngModel]="album().talk" (ngModelChange)="albums.change(album().id, { talk: $event })" /></label>
  `,
  styles: [LOOK, `:host, ul { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; } ul { gap: 0.5rem; } .stacked { display: grid; } label { cursor: pointer; }`],
})
export class Members {
  protected readonly albums = inject(Albums);
  protected readonly people = inject(People);
  readonly album = input.required<Album>();
  protected readonly rights: { id: Member['may']; name: string }[] = [{ id: 'see', name: 'Can look' }, { id: 'add', name: 'Can add' }];
  protected readonly text = signal<string | Contact>('');
  protected readonly found = signal<Contact[]>([]);
  protected readonly members = computed(() => this.album().members.map((own) => ({ ...own, name: this.people.contact(own.who).name })));

  protected look(words: string): void {
    const inside = this.album().members.map(({ who }) => who);
    this.found.set(this.people.contacts.filter(({ id, name, email }) => !inside.includes(id) && `${name} ${email}`.toLowerCase().includes(words.toLowerCase())));
  }
  protected add({ id }: Contact): void {
    this.albums.setMembers(this.album().id, [...this.album().members, { who: id, may: 'see' }]);
    // The field shows the choice for a moment; then it is ready for the next name.
    setTimeout(() => this.text.set(''));
  }
  protected may(who: string, may: Member['may']): void {
    this.albums.setMembers(this.album().id, this.album().members.map((own) => (own.who === who ? { who, may } : own)));
  }
  protected remove(who: string): void {
    this.albums.setMembers(this.album().id, this.album().members.filter((own) => own.who !== who));
  }
}
