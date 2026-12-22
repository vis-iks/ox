import { Component, signal } from '@angular/core';
import { Tag } from '@openng/optimus-ui/tag';
import { type ConsoleStep, OxLogConsole, OxLogConsoleHead, OxLogConsoleLine, OxLogConsoleState } from 'optimus-ext/log-console';

const STEPS: readonly ConsoleStep[] = [
  {
    id: 'install',
    name: 'Install dependencies',
    status: 'success',
    durationMs: 12_400,
    lines: [{ time: '2026-10-10T09:41:02Z', text: '\u001b[2mnpm ci\u001b[0m' }, { time: '2026-10-10T09:41:14Z', text: '\u001b[32m✓\u001b[0m added 1284 packages in 12s' }],
  },
  {
    id: 'test',
    name: 'Run the tests',
    status: 'failed',
    durationMs: 187_000,
    lines: [
      { time: '2026-10-10T09:41:15Z', text: '\u001b[1m\u001b[34mRUN\u001b[0m v4.1.11' },
      { time: '2026-10-10T09:41:31Z', text: '\u001b[32m✓\u001b[0m cart.spec.ts (12 tests)' },
      { time: '2026-10-10T09:44:20Z', text: '\u001b[31m✗ FAIL\u001b[0m checkout.spec.ts > pays an order' },
      { time: '2026-10-10T09:44:20Z', text: '\u001b[33mAssertionError:\u001b[0m expected 3 to be 4' },
    ],
  },
  { id: 'deploy', name: 'Deploy to staging', status: 'pending', durationMs: null, lines: [] },
];

/**
 * Basic
 * Steps that fold open and shut; running and failed ones are open. ANSI colours in the output become tones, and a step shows its status in words, an icon and its duration.
 */
@Component({
  selector: 'ox-demo-log-console-basic',
  imports: [OxLogConsole],
  template: `<ox-log-console [steps]="steps" height="18rem" />`,
})
export class LogConsoleBasicDemo {
  readonly steps = STEPS;
}

/**
 * Search and auto-scroll
 * `search` opens the steps it matches and marks the lines; `autoScroll` keeps to the newest line and turns itself off when you scroll up.
 */
@Component({
  selector: 'ox-demo-log-console-search',
  imports: [OxLogConsole],
  template: `<ox-log-console [steps]="steps" height="14rem" [(search)]="search" [(autoScroll)]="follow" />`,
})
export class LogConsoleSearchDemo {
  readonly steps = STEPS;
  readonly search = signal('spec');
  readonly follow = signal(false);
}

/**
 * Template
 * `oxLogConsoleHead` draws what is in a step's header and `oxLogConsoleLine` a line; the folding and the keys stay.
 */
@Component({
  selector: 'ox-demo-log-console-template',
  imports: [OxLogConsole, OxLogConsoleHead, OxLogConsoleLine, Tag],
  template: `
    <ox-log-console [steps]="steps" height="16rem">
      <ng-template oxLogConsoleHead let-view>
        <strong>{{ view.step.name }}</strong>
        <p-tag [value]="view.status" [severity]="view.step.status === 'failed' ? 'danger' : view.step.status === 'success' ? 'success' : 'secondary'" />
      </ng-template>
      <ng-template oxLogConsoleLine let-view>
        <code>{{ view.number }} | {{ view.line.plain }}</code>
      </ng-template>
    </ox-log-console>
  `,
})
export class LogConsoleTemplateDemo {
  readonly steps = STEPS;
}

/**
 * Loading state
 * `oxLogConsoleState` stands in place of the steps (a skeleton, an error message); the search and the auto-scroll button stay.
 */
@Component({
  selector: 'ox-demo-log-console-state',
  imports: [OxLogConsole, OxLogConsoleState],
  template: `
    <ox-log-console [steps]="[]" height="10rem">
      <ng-template oxLogConsoleState><p>Waiting for the first output…</p></ng-template>
    </ox-log-console>
  `,
})
export class LogConsoleStateDemo {}
