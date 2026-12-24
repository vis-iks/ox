import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxCopyField } from 'optimus-ext/copy-field';
import { FORM_STYLES } from './form-styles';
import { ME } from './model';
import { Menus } from './menus';
import { Messages } from './messages';
import { Face } from './parts';
import { Places } from './places';
import { View } from './view';

/** Makes a space, or joins one with a link somebody sent you. */
@Component({
  selector: 'ox-team-chat-space-form',
  imports: [ButtonModule, FormsModule, InputText, SelectButton],
  template: `
    <form (ngSubmit)="save()">
      <p-selectbutton ariaLabel="Make or join" name="way" [allowEmpty]="false" [options]="ways" [ngModel]="way()" (ngModelChange)="way.set($event)" />
      @if (way() === 'Make one') {
        <div class="field"><label for="space-name">Name</label><input pInputText id="space-name" name="name" autocomplete="off" data-first maxlength="40" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
        <div class="field"><label for="space-about">What is it for?</label><input pInputText id="space-about" name="about" autocomplete="off" maxlength="120" [ngModel]="about()" (ngModelChange)="about.set($event)" /><span class="hint">You start with one text and one voice channel.</span></div>
      } @else {
        <div class="field"><label for="space-link">Invite link</label><input pInputText id="space-link" name="link" autocomplete="off" data-first placeholder="chat.example.test/garden-4k" [invalid]="wrong()" [ngModel]="link()" (ngModelChange)="link.set($event); wrong.set(false)" /><span [class]="wrong() ? 'wrong' : 'hint'">{{ wrong() ? 'This does not look like an invite link.' : 'Whoever is in the space can send you one.' }}</span></div>
      }
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" [label]="way() === 'Make one' ? 'Make space' : 'Join'" [disabled]="!(way() === 'Make one' ? name() : link()).trim()" /></div>
    </form>
  `,
  styles: FORM_STYLES,
})
export class SpaceForm {
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly view = inject(View);
  readonly done = output<void>();
  protected readonly ways = ['Make one', 'Join one'];
  protected readonly way = signal('Make one');
  protected readonly name = signal('');
  protected readonly about = signal('');
  protected readonly link = signal('');
  protected readonly wrong = signal(false);

  protected save(): void {
    const joins = this.way() === 'Join one';
    // `chat.example.test/garden-4k`: your server knows which space the code is for.
    const code = /\/([a-z]+)-\w{2,}$/i.exec(this.link().trim())?.[1];
    if (joins && !code) return this.wrong.set(true);
    const name = joins ? `${code!.charAt(0).toUpperCase()}${code!.slice(1)}` : this.name().trim();
    if (!name) return;
    const room = this.places.addSpace(name, this.about().trim());
    if (joins) {
      const id = this.places.spaceOf(room);
      this.places.edit((space) => ({ ...space, ownerId: 'cleo', members: { ...space.members, cleo: [], iris: [] } }), id);
      this.messages.hear(room, 'cleo', '<p>There you are! Welcome.</p>');
    }
    this.view.go(room);
    this.done.emit();
  }
}

const LASTS = ['in 30 minutes', 'in a day', 'in a week', 'never'];

/** A link to bring somebody in, and your friends to send it to at once. */
@Component({
  selector: 'ox-team-chat-invite',
  imports: [ButtonModule, Face, FormsModule, InputText, OxCopyField, Select],
  template: `
    <form (submit)="$event.preventDefault()">
      <div class="field"><span class="label">Link</span><ox-copy-field ariaLabel="Invite link" [value]="address()" /></div>
      <div class="switch"><label for="invite-lasts">Link ends</label><p-select inputId="invite-lasts" name="lasts" appendTo="body" size="small" [options]="lasts" [ngModel]="last()" (ngModelChange)="last.set($event); renew()" /></div>
      <div class="field">
        <label for="invite-find">Or send it to a friend</label>
        <input pInputText id="invite-find" name="find" autocomplete="off" placeholder="Search" [ngModel]="words()" (ngModelChange)="words.set($event)" />
        <ul>
          @for (person of friends(); track person.id) {
            <li><ox-team-chat-face [id]="person.id" [presence]="true" /><span>{{ person.name }}</span>
              @if (person.id in members()) { <span class="hint">Is here</span> } @else { <p-button size="small" severity="secondary" [label]="sent().includes(person.id) ? 'Sent' : 'Invite'" [ariaLabel]="'Invite ' + person.name" [disabled]="sent().includes(person.id)" (onClick)="invite(person.id)" /> }
            </li>
          } @empty { <li class="hint">Nobody is called that.</li> }
        </ul>
      </div>
    </form>
  `,
  styles: [FORM_STYLES, `ul { display: grid; max-height: 15rem; margin: 0.25rem 0 0; padding: 0; overflow-y: auto; list-style: none; } li { display: flex; align-items: center; gap: 0.75rem; min-height: 2.75rem; } li > span:not(.hint) { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`],
})
export class InviteForm {
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  protected readonly lasts = LASTS;
  protected readonly last = signal('in a week');
  protected readonly words = signal('');
  protected readonly sent = signal<readonly string[]>([]);
  private readonly code = signal('');
  protected readonly address = computed(() => `https://chat.example.test/${this.code()}`);
  protected readonly members = computed(() => this.places.space()?.members ?? {});
  protected readonly friends = computed(() => this.places.people().filter((person) => person.id !== ME && person.name.toLowerCase().includes(this.words().trim().toLowerCase())));

  constructor() {
    this.code.set(this.places.space()?.invites[0]?.code ?? this.make());
  }

  protected renew(): void {
    this.code.set(this.make());
  }

  protected invite(id: string): void {
    this.sent.update((ids) => [...ids, id]);
    this.messages.send(id, { html: `<p>Come and join us in ${this.places.space()?.name}: <a href="${this.address()}">${this.address()}</a></p>` });
  }

  private make(): string {
    const code = `${(this.places.spaceId() || 'space').replace(/\W/g, '')}-${Math.random().toString(36).slice(2, 6)}`;
    this.places.edit((space) => ({ ...space, invites: [{ code, uses: 0, expires: this.last() }, ...space.invites] }));
    return code;
  }
}

/** Asks before you leave a space, or delete your own. */
@Component({
  selector: 'ox-team-chat-leave',
  imports: [ButtonModule, FormsModule, InputText],
  template: `
    <form (ngSubmit)="leave()">
      @if (mine()) {
        <p>{{ name() }} goes away {{ size() > 1 ? 'for all ' + size() + ' people in it' : 'for good' }}, with every channel and message.</p>
        <div class="field"><label for="leave-name">Type the name of the space</label><input pInputText id="leave-name" name="typed" autocomplete="off" autofocus [ngModel]="typed()" (ngModelChange)="typed.set($event)" /></div>
      } @else {
        <p>You no longer see the channels of {{ name() }}. To come back, somebody has to invite you.</p>
      }
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" severity="danger" [label]="mine() ? 'Delete space' : 'Leave'" [disabled]="mine() && typed().trim() !== name()" /></div>
    </form>
  `,
  styles: FORM_STYLES,
})
export class LeaveForm {
  private readonly places = inject(Places);
  private readonly view = inject(View);
  protected readonly menus = inject(Menus);
  readonly done = output<void>();
  protected readonly typed = signal('');
  private readonly space = this.places.space();
  protected readonly name = signal(this.space?.name ?? '');
  protected readonly mine = signal(this.space?.ownerId === ME);
  protected readonly size = signal(Object.keys(this.space?.members ?? {}).length);

  protected leave(): void {
    if (this.mine() && this.typed().trim() !== this.name()) return;
    const undo = this.places.leave();
    this.done.emit();
    this.view.close();
    this.view.undo(this.mine() ? `${this.name()} was deleted` : `You left ${this.name()}`, undo);
  }
}
