import { Component, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Select } from '@openng/optimus-ui/select';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Member, Person, Right } from './model';
import { Face } from './parts';

export const RIGHTS: readonly { readonly id: Right; readonly name: string }[] = [{ id: 'edit', name: 'Goes along' }, { id: 'look', name: 'Only looks' }];

/** Who is in a trip and what they may do, with a line to ask somebody else by their address. */
@Component({
  selector: 'ox-trips-invite-list',
  imports: [AutoComplete, Button, Face, FormsModule, Select],
  template: `
    @if (editable()) {
      <div class="ask">
        <div class="field who"><label for="trips-invite-email">Ask somebody</label>
          <p-autocomplete fluid appendTo="body" inputId="trips-invite-email" optionLabel="email" placeholder="Name or email address" [minLength]="1" [suggestions]="$any(found())" [ngModel]="email()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set($event)" (completeMethod)="typed.set({ text: $event.query })" (keydown.enter)="ready() && ask($event)">
            <ng-template #item let-own><span class="line"><ox-trips-face size="small" [id]="own.id" /><span class="names"><span>{{ own.name }}</span><small class="muted">{{ own.email }}</small></span></span></ng-template>
          </p-autocomplete>
        </div>
        <p-select ariaLabel="What they may do" appendTo="body" optionLabel="name" optionValue="id" [options]="$any(rights)" [ngModel]="right()" [ngModelOptions]="{ standalone: true }" (ngModelChange)="right.set($event)" />
        <p-button severity="secondary" label="Add" [disabled]="!ready()" (onClick)="ask()" />
      </div>
    }
    <ul>
      @for (own of rows(); track own.id) {
        <li>
          <ox-trips-face [id]="own.id" /><span class="names grow"><span class="cut">{{ own.name }}{{ own.id === desk.viewer() ? ' (you)' : '' }}</span><small class="muted cut">{{ own.email }}</small></span>
          @if (own.right === 'owner') { <span class="muted">Made the trip</span> }
          @else if (editable()) { <p-select size="small" appendTo="body" optionLabel="name" optionValue="id" [ariaLabel]="'What ' + own.name + ' may do'" [options]="$any(rights)" [ngModel]="own.right" [ngModelOptions]="{ standalone: true }" (ngModelChange)="onChange.emit({ person: own.id, right: $event })" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + own.name + ' out of the trip'" title="Take out of the trip" (onClick)="onRemove.emit(own.id)" /> }
          @else { <span class="muted">{{ own.right === 'edit' ? 'Goes along' : 'Only looks' }}</span> }
        </li>
      }
    </ul>
    @if (editable()) { <p class="small muted">Who goes along can change the plan and shares the costs. Who only looks can vote and write.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .ask { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.5rem; }
    .who { flex: 1 1 14rem; }
    .names { display: grid; min-width: 0; line-height: 1.35; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.5rem 0; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
  `],
})
export class InviteList {
  protected readonly desk = inject(Desk);
  readonly members = input.required<readonly Member[]>();
  readonly editable = input(true);
  readonly onInvite = output<{ readonly email: string; readonly right: Right }>();
  readonly onChange = output<{ readonly person: string; readonly right: Right }>();
  readonly onRemove = output<string>();
  private readonly field = viewChild(AutoComplete);
  protected readonly rights = RIGHTS;
  protected readonly email = signal('');
  /** What was typed. An object, so that every question gets a new answer: the field waits for one, also after the same words. */
  protected readonly typed = signal({ text: '' });
  protected readonly right = signal<Right>('edit');
  protected readonly rows = computed(() => this.members().map(({ person, right }) => ({ ...this.desk.person(person), right })));
  protected readonly ready = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email()));
  protected readonly found = computed<Person[]>(() => {
    const words = this.typed().text.toLowerCase();
    return this.desk.people().filter(({ id, name, email }) => !this.members().some(({ person }) => person === id) && `${name} ${email}`.toLowerCase().includes(words));
  });

  protected set(value: Person | string | null): void {
    this.email.set(typeof value === 'string' ? value.trim() : value?.email ?? '');
  }
  protected ask(event?: Event): void {
    event?.preventDefault();
    this.onInvite.emit({ email: this.email(), right: this.right() });
    this.email.set('');
    this.typed.set({ text: '' });
    this.field()?.hide();
  }
}
