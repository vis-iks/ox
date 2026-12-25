import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Tooltip } from '@openng/optimus-ui/tooltip';
import { Commands, type ShownCommand } from './commands';
import { chordText } from './keys';

/** The narrow strip at the edge with what you do most. On a phone it is a bar at the bottom. */
@Component({
  selector: 'ox-notes-ribbon',
  imports: [Button, Tooltip],
  template: `
    @for (command of top(); track command.id) { <p-button size="small" severity="secondary" [text]="true" [icon]="command.icon" [ariaLabel]="command.name" [pTooltip]="hint(command)" (onClick)="command.run()" /> }
    <span class="room"></span>
    @for (command of end(); track command.id) { <p-button size="small" severity="secondary" [text]="true" [icon]="command.icon" [ariaLabel]="command.name" [pTooltip]="hint(command)" (onClick)="command.run()" /> }
  `,
  styles: `
    :host { display: flex; flex: none; flex-direction: column; align-items: center; gap: 0.125rem; box-sizing: border-box; width: 2.75rem; padding-block: 0.1875rem 0.5rem; border-inline-end: 1px solid var(--p-content-border-color); background: var(--p-content-background); }
    .room { flex: 1; }
    p-button { --p-button-icon-only-width: 2.25rem; }
  `,
  host: { role: 'toolbar', 'aria-label': 'What you do most', 'aria-orientation': 'vertical' },
})
export class Ribbon {
  private readonly commands = inject(Commands);
  protected readonly top = computed(() => ['left', 'switcher', 'graph', 'new-canvas', 'today', 'template', 'commands'].map((id) => this.commands.get(id)));
  protected readonly end = computed(() => ['keys', 'settings'].map((id) => this.commands.get(id)));
  protected hint({ name, chords }: ShownCommand): string {
    return chords[0] ? `${name}, ${chordText(chords[0])}` : name;
  }
}
