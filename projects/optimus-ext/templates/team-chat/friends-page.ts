import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Badge } from '@openng/optimus-ui/badge';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { TabsModule } from '@openng/optimus-ui/tabs';
import { OxContextMenuTrigger } from 'optimus-ext/context-menu';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { ME, type Person, seenAs } from './model';
import { Menus } from './menus';
import { Face, Tool } from './parts';
import { Places } from './places';
import { View } from './view';

type Tab = 'online' | 'all' | 'pending' | 'add';

/** Your friends: who is there, who asked, and finding somebody. */
@Component({
  selector: 'ox-team-chat-friends',
  imports: [Badge, ButtonModule, Face, FormsModule, InputText, OxContextMenuTrigger, OxEmptyState, TabsModule, Tool],
  template: `
    <p-tabs [value]="tab()" (valueChange)="show($event)">
      <p-tablist>
        <p-tab value="online">Online</p-tab>
        <p-tab value="all">All</p-tab>
        <p-tab value="pending">Pending @if (incoming()) {<p-badge severity="danger" [value]="incoming()" />}</p-tab>
        <p-tab value="add">Add friend</p-tab>
      </p-tablist>
    </p-tabs>
    <div class="page">
      @if (tab() === 'add') {
        <form (ngSubmit)="ask()">
          <label for="friend-name">Add somebody by name</label>
          <div class="ask"><input pInputText id="friend-name" name="name" autocomplete="off" placeholder="Pim Hoekstra" [ngModel]="name()" (ngModelChange)="name.set($event); wrong.set('')" [attr.aria-describedby]="wrong() ? 'friend-wrong' : null" [invalid]="wrong() !== ''" /><p-button type="submit" label="Send request" [disabled]="!name().trim()" /></div>
          @if (wrong()) {
            <small id="friend-wrong" role="alert">{{ wrong() }}</small>
          }
        </form>
      } @else {
        <input pInputText class="find" placeholder="Search" aria-label="Search your friends" [ngModel]="words()" (ngModelChange)="words.set($event)" />
      }
      <h3>{{ heading() }} <span>{{ rows().length }}</span></h3>
      <ul>
        @for (row of rows(); track row.person.id) {
          <li [oxContextMenuTrigger]="row.menu">
            <button type="button" class="who" (click)="menus.write(row.person.id)">
              <ox-team-chat-face [id]="row.person.id" size="2.25rem" [presence]="true" />
              <span class="words"><span class="name">{{ row.person.name }}</span><span class="status">{{ row.says }}</span></span>
            </button>
            @switch (row.friend) {
              @case ('incoming') {
                <p-button size="small" label="Accept" [ariaLabel]="'Accept ' + row.person.name" (onClick)="accept(row.person)" />
                <p-button size="small" severity="secondary" label="Ignore" [ariaLabel]="'Ignore ' + row.person.name" (onClick)="drop(row.person, 'incoming', 'Request ignored')" />
              }
              @case ('outgoing') { <p-button size="small" severity="secondary" label="Take back" [ariaLabel]="'Take back the request to ' + row.person.name" (onClick)="drop(row.person, 'outgoing', 'Request taken back')" /> }
              @case ('friend') {
                <ox-team-chat-tool icon="pi pi-comment" [label]="'Message ' + row.person.name" (click)="menus.write(row.person.id)" />
                <ox-team-chat-tool icon="pi pi-phone" [label]="'Call ' + row.person.name" (click)="menus.call(row.person.id)" />
                <ox-team-chat-tool icon="pi pi-ellipsis-v" [label]="'More about ' + row.person.name" (click)="more(row.person.id, $event)" />
              }
              @default { <p-button size="small" severity="secondary" icon="pi pi-user-plus" label="Add" [ariaLabel]="'Add ' + row.person.name" (onClick)="menus.befriend(row.person.id)" /> }
            }
          </li>
        } @empty {
          <li class="none"><ox-empty-state icon="pi pi-users" [title]="words() ? 'Nobody found' : nobody()" [text]="words() ? 'Nobody here is called that.' : ''" /></li>
        }
      </ul>
    </div>
  `,
  styles: `
    :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
    p-badge { margin-inline-start: 0.375rem; }
    .page { box-sizing: border-box; flex: 1; width: 100%; max-width: 52rem; padding: 1.25rem 1.5rem; overflow-y: auto; }
    .find, .ask input { width: 100%; }
    .ask { display: flex; gap: 0.5rem; margin-top: 0.375rem; }
    .ask p-button { flex: none; }
    form { margin-bottom: 0.5rem; }
    label { font-weight: 500; }
    small { display: block; margin-top: 0.375rem; color: var(--p-form-field-invalid-border-color); }
    h3 { margin: 1.25rem 0 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 600; }
    h3 span { font-weight: 400; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.25rem; padding: 0.25rem 0; border-top: 1px solid var(--p-content-border-color); }
    li:not(.none) p-button + p-button { margin-inline-start: 0.25rem; }
    .none { justify-content: center; }
    .who { display: flex; flex: 1; align-items: center; gap: 0.75rem; min-width: 0; padding: 0.5rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
    .who:hover { background: var(--p-content-hover-background); }
    .who:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: -2px; }
    .words { display: grid; min-width: 0; }
    .name { font-weight: 600; }
    .name, .status { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .status { color: var(--p-text-muted-color); font-size: 0.875rem; }
    @media (max-width: 40rem) { .page { padding: 1rem; } }
  `,
})
export class FriendsPage {
  protected readonly places = inject(Places);
  protected readonly menus = inject(Menus);
  private readonly view = inject(View);
  protected readonly tab = signal<Tab>('online');
  protected readonly words = signal('');
  protected readonly name = signal('');
  protected readonly wrong = signal('');
  protected readonly incoming = computed(() => Object.values(this.places.friends()).filter((friend) => friend === 'incoming').length);
  protected readonly heading = computed(() => ({ online: 'Online', all: 'All friends', pending: 'Waiting for an answer', add: 'People you may know' })[this.tab()]);
  protected readonly nobody = computed(() => ({ online: 'Nobody is online', all: 'No friends yet', pending: 'Nobody is waiting', add: 'You know everybody' })[this.tab()]);
  protected readonly rows = computed(() => {
    const friends = this.places.friends();
    const tab = this.tab();
    const words = tab === 'add' ? '' : this.words().trim().toLowerCase();
    const shown = (person: Person): boolean => {
      const friend = friends[person.id];
      if (tab === 'add') return !friend && person.id !== ME;
      if (tab === 'pending') return friend === 'incoming' || friend === 'outgoing';
      return friend === 'friend' && (tab === 'all' || person.presence !== 'offline');
    };
    return this.places.people().filter((person) => shown(person) && person.name.toLowerCase().includes(words)).map((person) => ({ person, friend: friends[person.id], says: this.says(person), menu: this.menuOf(person.id) }));
  });

  protected show(tab: unknown): void {
    this.tab.set(tab as Tab);
    this.words.set('');
  }

  protected accept(person: Person): void {
    this.places.befriend(person.id, 'friend');
    this.view.say(`You and ${person.name} are friends`, { label: 'Say hello', run: () => this.menus.write(person.id) });
  }

  protected drop(person: Person, friend: 'incoming' | 'outgoing', said: string): void {
    this.places.befriend(person.id, null);
    this.view.undo(said, () => this.places.befriend(person.id, friend));
  }

  protected ask(): void {
    const name = this.name().trim();
    const person = this.places.people().find((own) => own.id !== ME && own.name.toLowerCase() === name.toLowerCase());
    if (!person) return this.wrong.set(`Nobody is called “${name}”. Look at the spelling, and use the whole name.`);
    if (this.places.friends()[person.id]) return this.wrong.set(this.places.friends()[person.id] === 'friend' ? `${person.name} is your friend already.` : `There is a request with ${person.name} already.`);
    this.name.set('');
    this.menus.befriend(person.id);
  }

  protected more(id: string, event: Event): void {
    this.view.menu.set({ items: this.menus.person(id), at: event.currentTarget as HTMLElement });
  }

  private says(person: Person): string {
    if (this.tab() === 'pending') return this.places.friends()[person.id] === 'incoming' ? 'Wants to be friends' : 'You asked';
    return this.tab() === 'add' ? person.about : (person.status ?? seenAs(person.presence));
  }

  private menuOf(id: string) {
    return {
      show: (at: MouseEvent) => {
        at.preventDefault();
        this.view.menu.set({ items: this.menus.person(id), at });
      },
    };
  }
}
