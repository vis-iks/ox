import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxKbd } from 'optimus-ext/kbd';
import { OxShortcutsList, type Shortcut } from 'optimus-ext/shortcuts';
import { Commands, type ShownCommand } from './commands';
import { Desk } from './desk';
import { keep } from './keep';
import { chordOf, chordText, isFree } from './keys';
import { LOOK } from './look';
import { Options } from './options';

/** What the editor does with keys by itself. */
const WRITING: readonly Shortcut[] = [
  { keys: ['Mod', 'B'], label: 'Bold' },
  { keys: ['Mod', 'I'], label: 'Italic' },
  { keys: ['Mod', 'Shift', 'S'], label: 'Struck through' },
  { keys: ['Mod', 'Shift', 'H'], label: 'Marked' },
  { keys: ['Mod', 'Enter'], label: 'Tick the task, or make one' },
  { keys: ['Tab'], label: 'Deeper in a list' },
  { keys: ['Shift', 'Tab'], label: 'Less deep in a list' },
  { keys: ['Mod', 'Alt', '1'], label: 'Heading, 1 to 3' },
  { keys: ['[', '['], label: 'Link to a note' },
  { keys: ['/'], label: 'Put something in' },
  { keys: ['#'], label: 'Tag' },
];

/** All commands with their keys. Press on one to give it other keys. */
@Component({
  selector: 'ox-notes-keys',
  imports: [Button, FormsModule, InputText, OxKbd, OxShortcutsList],
  template: `
    <input pInputText pSize="small" type="search" placeholder="Search a command or a key" aria-label="Search a command or a key" [ngModel]="query()" (ngModelChange)="query.set($event)" />
    @for (group of groups(); track group.name) {
      <section [attr.aria-label]="group.name">
        <h3>{{ group.name }}</h3>
        <ul>
          @for (command of group.commands; track command.id) {
            <li>
              <span class="grow">{{ command.name }}</span>
              @if (asking() === command.id) {
                <span class="press focus" tabindex="0" role="textbox" aria-readonly="true" [attr.aria-label]="'New keys for ' + command.name" (keydown)="press($event, command)" (blur)="asking.set('')">{{ wrong() || 'Press the keys' }}</span>
              } @else {
                <button type="button" class="plain focus keys" [attr.aria-label]="'Change the keys of ' + command.name + (command.chords.length ? ', now ' + text(command) : '')" (click)="ask(command.id)">
                  @for (keys of command.keys; track $index) { <ox-kbd [keys]="keys" /> } @empty { <span class="muted small">Add keys</span> }
                </button>
                @if (command.chords.length) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'No keys for ' + command.name" (onClick)="set(command.id, [])" /> }
                @if (options.keys()[command.id]) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" [ariaLabel]="'The keys that ' + command.name + ' had'" (onClick)="set(command.id)" /> }
              }
            </li>
          }
        </ul>
      </section>
    }
    @if (!query()) { <section aria-label="While you write"><h3>While you write</h3><ox-shortcuts-list [shortcuts]="writing" /></section> }
    @else if (!groups().length) { <p class="muted">Nothing is called “{{ query() }}”.</p> }
  `,
  styles: [LOOK, `
    :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; padding-block: 0.75rem 1.5rem; }
    h3 { margin-block-end: 0.25rem; color: var(--p-text-muted-color); }
    li { display: flex; align-items: center; gap: 0.25rem; min-height: 2.5rem; }
    li + li { border-top: 1px solid var(--p-content-border-color); }
    .keys { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 0.5rem; width: auto; min-height: 2rem; align-items: center; padding: 0.125rem 0.5rem; border-radius: var(--p-content-border-radius); }
    .keys:hover { background: var(--p-content-hover-background); }
    .press { padding: 0.25rem 0.75rem; border: 1px solid var(--p-primary-color); border-radius: var(--p-content-border-radius); font-size: 0.875rem; }
  `],
})
export class KeysPage {
  private readonly commands = inject(Commands);
  private readonly desk = inject(Desk);
  protected readonly options = inject(Options);
  protected readonly writing = WRITING;
  protected readonly query = signal('');
  /** The command that waits for its new keys. */
  protected readonly asking = signal('');
  protected readonly wrong = signal('');
  protected readonly groups = computed(() => {
    const asked = this.query().trim().toLowerCase();
    const all = this.commands.all().filter((own) => !asked || own.name.toLowerCase().includes(asked) || own.chords.some((chord) => chordText(chord).toLowerCase().includes(asked)));
    return [...new Set(all.map(({ group }) => group))].map((name) => ({ name, commands: all.filter(({ group }) => group === name) }));
  });

  protected text({ chords }: ShownCommand): string {
    return chords.map(chordText).join(' or ');
  }
  protected ask(id: string): void {
    this.wrong.set('');
    this.asking.set(id);
    setTimeout(() => document.querySelector<HTMLElement>('ox-notes-keys .press')?.focus());
  }
  protected press(event: KeyboardEvent, command: ShownCommand): void {
    if (event.key === 'Tab') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') return this.asking.set('');
    const chord = chordOf(event);
    if (!chord) return;
    if (!isFree(chord)) return this.wrong.set('Hold Ctrl or Alt with it');
    const other = this.commands.withKeys(chord);
    const undo = keep(this.options.keys);
    if (other && other.id !== command.id) {
      this.set(other.id, other.chords.filter((own) => own !== chord));
      this.desk.undoable(`${chordText(chord)} was for “${other.name}”`, undo);
    }
    this.set(command.id, [chord]);
    this.asking.set('');
  }
  /** Without keys the command has its own again. */
  protected set(id: string, chords?: readonly string[]): void {
    this.options.keys.update((all) => {
      const { [id]: _, ...rest } = all;
      return chords ? { ...rest, [id]: chords } : rest;
    });
  }
}
