import { Component, computed, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AccordionModule } from '@openng/optimus-ui/accordion';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxLogViewer, logFieldText, matchesQuery } from 'optimus-ext/log-viewer';
import { logOf } from './data-runs';
import { LOOK } from './look';
import type { Job, Run } from './model';
import { RunIcon, runLook } from './parts';
import { took } from './text-tools';

/** What a job wrote, step by step. The step that runs or failed is open. */
@Component({
  selector: 'ox-code-host-log',
  imports: [AccordionModule, FormsModule, IconField, InputIcon, InputText, OxLogViewer, RunIcon],
  template: `
    @let own = job();
    <div class="line wrap">
      <ox-code-host-run-icon [status]="own.status" /><h3>{{ own.name }}</h3>
      <span class="muted small grow">{{ look().text }}{{ own.detail ? ', ' + own.detail : '' }}{{ own.durationMs ? ', ' + took(own.durationMs) : '' }}</span>
      <p-iconfield><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" placeholder="Search the log" aria-label="Search the log" [ngModel]="query()" (ngModelChange)="query.set($event)" /></p-iconfield>
    </div>
    <p-accordion [multiple]="true" [value]="open()" (valueChange)="open.set($any($event))">
      @for (step of steps(); track step.name) {
        <p-accordion-panel [value]="step.name">
          <p-accordion-header><span class="line grow step"><ox-code-host-run-icon [status]="step.status" /><span class="grow cut">{{ step.name }}</span>@if (step.durationMs) { <span class="muted small">{{ took(step.durationMs) }}</span> }</span></p-accordion-header>
          <p-accordion-content>
            @if (step.lines.length) { <ox-log-viewer [entries]="step.lines" [search]="query()" [height]="step.lines.length * 1.75 + 0.25 + 'rem'" [showToolbar]="false" [showHeadings]="false" [ariaLabel]="'Output of ' + step.name" /> }
            @else { <p class="muted small">{{ query().trim() ? 'Nothing found in this step.' : 'No output yet.' }}</p> }
          </p-accordion-content>
        </p-accordion-panel>
      }
    </p-accordion>
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 0.75rem; } .step { padding-inline-end: 0.75rem; font-weight: 400; } @media (max-width: 40rem) { p-iconfield { flex: 1 0 100%; } p-iconfield input { width: 100%; } } p-accordion { --p-accordion-header-padding: 0.75rem 1rem; --p-accordion-content-padding: 0 1rem 1rem; }`],
})
export class JobLog {
  readonly run = input.required<Run>();
  readonly job = input.required<Job>();
  protected readonly took = took;
  protected readonly look = computed(() => runLook(this.job().status));
  protected readonly query = signal('');
  protected readonly steps = computed(() => {
    const query = this.query().trim();
    const steps = logOf(this.run(), this.job());
    return query ? steps.map((step) => ({ ...step, lines: step.lines.filter((line) => matchesQuery(logFieldText(line, 'message', []), query)) })) : steps;
  });
  /** What opens by itself; it follows the job until you open or close something. */
  private readonly needed = computed(() => {
    if (this.query().trim()) return this.steps().filter((step) => step.lines.length).map(({ name }) => name).join('\n');
    const own = this.job().steps.filter(({ status }) => status === 'running' || status === 'failed').map(({ name }) => name);
    return (own.length ? own : [this.job().steps.at(-1)!.name]).join('\n');
  });
  protected readonly open = linkedSignal(() => this.needed().split('\n').filter(Boolean));
}
