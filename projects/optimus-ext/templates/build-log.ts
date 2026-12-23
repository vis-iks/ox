import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccordionModule } from '@openng/optimus-ui/accordion';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { type LogViewerEntry, OxLogViewer, logFieldText, matchesQuery } from 'optimus-ext/log-viewer';

type Status = 'pending' | 'running' | 'success' | 'failed';

interface Step {
  readonly id: string;
  readonly name: string;
  readonly status: Status;
  /** How long it ran, or has run so far; `null` before it starts. */
  readonly durationMs: number | null;
  readonly lines: readonly LogViewerEntry[];
}

const STATUS = {
  pending: { text: 'Pending', severity: 'secondary' },
  running: { text: 'Running', severity: 'info' },
  success: { text: 'Succeeded', severity: 'success' },
  failed: { text: 'Failed', severity: 'danger' },
} as const;

/** Lines `seconds` apart; a message may hold ANSI colours, as build tools write them. */
const output = (step: string, start: string, seconds: number, messages: readonly string[]): readonly LogViewerEntry[] =>
  messages.map((message, i) => ({ id: `${step}-${i}`, time: new Date(Date.parse(start) + i * seconds * 1000).toISOString().replace('.000', ''), message }));

const STEPS: readonly Step[] = [
  {
    id: 'install',
    name: 'Install dependencies',
    status: 'success',
    durationMs: 12_400,
    lines: output('install', '2026-10-10T09:41:02Z', 4, ['\u001b[2m$ npm ci\u001b[0m', 'added 1284 packages, and audited 1285 packages in 12s', '\u001b[32mfound 0 vulnerabilities\u001b[0m']),
  },
  {
    id: 'build',
    name: 'Build',
    status: 'success',
    durationMs: 41_800,
    lines: output('build', '2026-10-10T09:41:15Z', 13, ['\u001b[2m$ ng build\u001b[0m', '\u001b[33mwarning\u001b[0m main.js is 12 kB over its budget of 500 kB', '\u001b[32mApplication bundle generation complete.\u001b[0m [41.8 seconds]']),
  },
  {
    id: 'test',
    name: 'Run the tests',
    status: 'failed',
    durationMs: 187_000,
    lines: output('test', '2026-10-10T09:41:57Z', 9, [
      '\u001b[2m$ vitest run\u001b[0m',
      ...['cart', 'catalogue', 'address', 'delivery', 'invoice', 'discount', 'account', 'returns'].map((name, i) => `\u001b[32m✓\u001b[0m ${name}.spec.ts (${(i * 5) % 13 + 4} tests)`),
      '\u001b[31m✗ FAIL\u001b[0m checkout.spec.ts > pays an order',
      '\u001b[33mAssertionError:\u001b[0m expected 3 to be 4',
      '  at checkout.spec.ts:48:31',
      '\u001b[1mTests\u001b[0m \u001b[31m1 failed\u001b[0m | 93 passed (94)',
    ]),
  },
  { id: 'deploy', name: 'Deploy to staging', status: 'pending', durationMs: null, lines: [] },
];

/** `12.4 s`, `3 m 07 s`. */
export function durationText(ms: number): string {
  const seconds = ms / 1000;
  return seconds < 60 ? `${seconds.toFixed(1)} s` : `${Math.floor(seconds / 60)} m ${String(Math.floor(seconds % 60)).padStart(2, '0')} s`;
}

/**
 * The log of a build: a `p-accordion` with a step in each panel and a small `ox-log-viewer` for its
 * output. Running and failed steps start open; a search opens the steps it finds something in and
 * leaves only those lines. Replace `STEPS` with your own; new lines keep coming in where you left off.
 */
@Component({
  selector: 'ox-build-log-page',
  imports: [AccordionModule, FormsModule, IconField, InputIcon, InputText, OxLogViewer, Tag],
  styles: `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; overflow: auto; padding: 1.5rem; box-sizing: border-box; }
    header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 1rem; }
    h2 { margin: 0; font-size: 1.25rem; font-weight: 600; }
    header p { margin: 0.125rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    /* The columns have a width of their own, so the statuses and times line up from step to step. */
    .step { display: grid; flex: 1 1 auto; grid-template-columns: minmax(0, 1fr) 6rem 4.5rem; align-items: center; gap: 0.75rem; min-width: 0; padding-inline-end: 1rem; }
    .step p-tag { justify-self: start; }
    .step small { text-align: end; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; font-variant-numeric: tabular-nums; }
    @media (max-width: 40rem) {
      .step { grid-template-columns: minmax(0, 1fr) auto; row-gap: 0.5rem; }
      .step p-tag { grid-area: 2 / 1; }
    }
    .none { margin: 0; color: var(--p-text-muted-color); }
  `,
  template: `
    <header>
      <div>
        <h2>Build 4812</h2>
        <p>main, 10 October 2026, 11:41</p>
      </div>
      <p-iconfield>
        <p-inputicon class="pi pi-search" />
        <input pInputText type="search" placeholder="Search the output" aria-label="Search the output" [ngModel]="search()" (ngModelChange)="find($event)" />
      </p-iconfield>
    </header>
    <p-accordion [multiple]="true" [value]="open()" (valueChange)="open.set($any($event))">
      @for (step of steps(); track step.id) {
        <p-accordion-panel [value]="step.id">
          <p-accordion-header>
            <span class="step">
              {{ step.name }}
              <p-tag [severity]="status[step.status].severity" [value]="status[step.status].text" />
              @if (step.durationMs !== null) { <small>{{ duration(step.durationMs) }}</small> }
            </span>
          </p-accordion-header>
          <p-accordion-content>
            @if (step.lines.length) {
              <ox-log-viewer [entries]="step.lines" [search]="search()" [height]="height(step.lines.length)" [showToolbar]="false" [showHeadings]="false" timeZone="Europe/Amsterdam" [ariaLabel]="'Output of ' + step.name" />
            } @else {
              <p class="none">{{ search().trim() ? 'Nothing found in this step.' : 'No output yet.' }}</p>
            }
          </p-accordion-content>
        </p-accordion-panel>
      }
    </p-accordion>
  `,
})
export class BuildLogPage {
  readonly status = STATUS;
  readonly duration = durationText;
  readonly search = signal('');
  readonly open = signal<string[]>(this.openByThemselves());

  /** The steps with the lines the search leaves. */
  readonly steps = computed(() => {
    const query = this.search().trim();
    return query ? STEPS.map((step) => ({ ...step, lines: step.lines.filter((line) => matchesQuery(logFieldText(line, 'message', []), query)) })) : STEPS;
  });

  find(text: string): void {
    this.search.set(text);
    this.open.set(text.trim() ? this.steps().flatMap((step) => (step.lines.length ? [step.id] : [])) : this.openByThemselves());
  }

  /** Every line in view up to twelve, and scrolling after that. */
  height(lines: number): string {
    return `${Math.min(lines, 12) * 1.75}rem`;
  }

  private openByThemselves(): string[] {
    return STEPS.filter((step) => step.status === 'running' || step.status === 'failed').map((step) => step.id);
  }
}
