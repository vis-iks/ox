import { Component } from '@angular/core';
import { OxStatusChecks, type StatusCheck } from 'optimus-ext/status-checks';

/**
 * Basic
 * One line for all of them, and what failed comes first. Press the line to fold the list.
 */
@Component({
  selector: 'ox-demo-status-checks-basic',
  imports: [OxStatusChecks],
  template: `<ox-status-checks [checks]="checks" (onLink)="$event.originalEvent.preventDefault()" />`,
})
export class StatusChecksBasicDemo {
  readonly checks: readonly StatusCheck[] = [
    { id: 'build', name: 'Build', status: 'passed', durationMs: 48_000, href: '#build' },
    { id: 'unit', name: 'Unit tests', status: 'failed', detail: '3 of 214 failed', durationMs: 127_000, href: '#unit' },
    { id: 'e2e', name: 'Browser tests', status: 'running', durationMs: 61_000, href: '#e2e' },
    { id: 'deploy', name: 'Preview', status: 'skipped', detail: 'Waits for the tests' },
  ];
}
