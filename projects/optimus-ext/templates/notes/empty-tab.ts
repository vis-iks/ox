import { Component, computed, inject } from '@angular/core';
import { OxKbd } from 'optimus-ext/kbd';
import { Commands } from './commands';
import { Desk } from './desk';
import { LOOK } from './look';
import { iconOf, titleOf } from './paths';
import { Vault } from './vault';
import { since } from './words';

/** A tab with nothing in it yet: what you can do, and the notes you had open last. */
@Component({
  selector: 'ox-notes-empty',
  imports: [OxKbd],
  template: `
    <div class="middle">
      <ul>
        @for (command of commands(); track command.id) {
          <li><button type="button" class="plain focus row" (click)="command.run()"><i [class]="command.icon" aria-hidden="true"></i><span class="grow">{{ command.name }}</span>@if (command.keys[0]; as keys) { <ox-kbd [keys]="keys" /> }</button></li>
        }
      </ul>
      <h2 class="muted">Changed last</h2>
      <ul>
        @for (file of last(); track file.id) {
          <li><button type="button" class="plain focus row" (click)="desk.openFile(file.id)"><i [class]="icon(file)" aria-hidden="true"></i><span class="grow cut">{{ title(file) }}</span><span class="muted tiny">{{ since(file.changed) }}</span></button></li>
        }
      </ul>
    </div>
  `,
  styles: [LOOK, `
    :host { display: grid; place-items: safe center; box-sizing: border-box; height: 100%; padding: 1.5rem; overflow: auto; }
    .middle { width: min(22rem, 100%); }
    h2 { margin: 1.5rem 0 0.375rem; padding-inline: 0.75rem; }
    .row { display: flex; align-items: center; gap: 0.75rem; min-height: 2.25rem; padding: 0.375rem 0.75rem; border-radius: var(--p-content-border-radius); }
    .row:hover { background: var(--p-content-hover-background); }
    .row .pi { color: var(--p-text-muted-color); }
  `],
})
export class EmptyTab {
  protected readonly desk = inject(Desk);
  private readonly all = inject(Commands);
  private readonly vault = inject(Vault);
  protected readonly since = since;
  protected readonly icon = iconOf;
  protected readonly title = titleOf;
  protected readonly commands = computed(() => ['new-note', 'switcher', 'today', 'search', 'graph', 'commands'].map((id) => this.all.get(id)));
  protected readonly last = computed(() => this.vault.files().filter(({ kind }) => kind !== 'picture').sort((a, b) => b.changed.localeCompare(a.changed)).slice(0, 6));
}
