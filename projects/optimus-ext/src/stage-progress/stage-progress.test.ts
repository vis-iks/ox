import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxStageContent, OxStageMarker, OxStageProgress } from './stage-progress';
import { type Stage, type StageStatus, stageDuration, stageSummary } from './stage-progress-model';

const of = (...statuses: StageStatus[]): Stage[] => statuses.map((status, i) => ({ id: `s${i}`, label: `S${i}`, status }));
const STAGES: readonly Stage[] = [
  { id: 'build', label: 'Build', status: 'succeeded', durationMs: 84_000 },
  { id: 'roll', label: 'Rollout', status: 'running', attempt: 2, maxAttempts: 3, detail: '25 %' },
  { id: 'verify', label: 'Verify', status: 'pending' },
];

describe('stage progress model', () => {
  it('finds the stage that matters and the outcome', () => {
    expect(stageSummary(of('succeeded', 'running', 'pending'))).toEqual({ current: 1, done: 1, total: 3, outcome: 'running' });
    expect(stageSummary(of('succeeded', 'failed', 'skipped'))).toEqual({ current: 1, done: 2, total: 3, outcome: 'failed' });
    expect(stageSummary(of('succeeded', 'succeeded'))).toEqual({ current: 1, done: 2, total: 2, outcome: 'succeeded' });
    expect(stageSummary(of('pending', 'pending')).outcome).toBe('pending');
    expect(stageSummary([]).outcome).toBe('pending');
  });

  it('writes durations short', () => {
    expect([400, 42_000, 95_000, 3_725_000].map(stageDuration)).toEqual(['0.4s', '42s', '1m 35s', '1h 02m']);
  });
});

@Component({
  imports: [OxStageProgress, OxStageMarker, OxStageContent],
  template: `
    <ox-stage-progress [stages]="stages">
      <ng-template oxStageMarker let-view>{{ view.index + 1 }}</ng-template>
      <ng-template oxStageContent let-view><em>{{ view.stage.label }} {{ view.status }} {{ view.attempt }}</em></ng-template>
    </ox-stage-progress>
  `,
})
class Templates {
  readonly stages = STAGES;
}

@Component({ imports: [OxStageProgress], template: `<ox-stage-progress [stages]="stages" selectable [(selectedId)]="selected" />` })
class Selectable {
  readonly stages = STAGES;
  readonly selected = signal<string | null>(null);
}

describe('OxStageProgress', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxStageProgress);
    for (const [name, value] of Object.entries({ stages: STAGES, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('is an ordered list that says each status in words and marks the current stage', () => {
    const host = render({ pt: { root: { 'data-x': 'y' } } });
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('ol')?.getAttribute('aria-label')).toBe('Stages');
    expect(host.querySelector('[role="tab"], button')).toBeNull();
    expect([...host.querySelectorAll('.ox-stage-progress-meta')].map((e) => e.textContent?.trim())).toEqual(['Succeeded · 1m 24s', 'Running · Attempt 2 of 3', 'Pending']);
    expect(host.querySelector('[aria-current="step"]')?.getAttribute('data-status')).toBe('running');
    expect(host.querySelector('.ox-stage-progress-summary')?.textContent).toBe('Stage 2 of 3: Rollout, Running');
    expect(host.querySelector('.ox-stage-progress-retry')?.textContent).toContain('Attempt 2 of 3');
    expect(host.classList).not.toContain('ox-stage-progress-summarized');
    expect(host.querySelector('.ox-stage-progress-detail')).toBeNull();
    expect(render({ mode: 'expanded' }).querySelector('.ox-stage-progress-summary')).toBeNull();
    expect(render({ mode: 'expanded', showSummary: true }).querySelector('.ox-stage-progress-summary')).not.toBeNull();
    expect(render({ mode: 'expanded' }).querySelector('.ox-stage-progress-detail')?.textContent).toBe('25 %');
  });

  it('is pressable only when selectable', () => {
    const fixture = TestBed.createComponent(Selectable);
    fixture.detectChanges();
    const buttons = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    expect(buttons).toHaveLength(3);
    buttons[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('verify');
    expect(buttons.map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'false', 'true']);
  });

  it('draws the marker and content you give it, with the words resolved', () => {
    const fixture = TestBed.createComponent(Templates);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.ox-stage-progress-marker')].map((e) => e.textContent?.trim())).toEqual(['1', '2', '3']);
    expect(host.querySelectorAll('em')[1].textContent).toBe('Rollout Running Attempt 2 of 3');
    expect(host.querySelector('.ox-stage-progress-label')).toBeNull();
  });

  it('takes its words from the translation, also when it changes', () => {
    const host = render();
    TestBed.inject(Optimus).setTranslation({ oxStageProgressPending: 'Wacht' } as never);
    TestBed.tick();
    expect(host.querySelectorAll('.ox-stage-progress-meta')[2].textContent?.trim()).toBe('Wacht');
  });
});
