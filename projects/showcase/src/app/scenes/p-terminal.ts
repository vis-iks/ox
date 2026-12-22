import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Terminal } from '@openng/optimus-ui/terminal';
import { TerminalService } from '@openng/optimus-ui/terminal';

@Component({
  selector: 'sc-scene-p-terminal',
  imports: [Terminal],
  providers: [TerminalService],
  template: `
    <p-terminal welcomeMessage="Type a harbour for its next sailing." prompt="ferry $" />
  `,
})
export class TerminalScene {
  private readonly terminal = inject(TerminalService);

  constructor() {
    const next: Record<string, string> = { vlieland: '09:15, Eider', terschelling: '09:40, Scholekster', ameland: '10:05, Grutto' };
    this.terminal.commandHandler.pipe(takeUntilDestroyed()).subscribe((harbour) => this.terminal.sendResponse(next[harbour.trim().toLowerCase()] ?? 'No sailings there.'));
  }
}
