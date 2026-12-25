import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Select } from '@openng/optimus-ui/select';
import { Tag } from '@openng/optimus-ui/tag';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { CandidateDialog } from './candidate-dialog';
import { Hiring } from './hiring';
import { HiringBoard } from './hiring-board';
import { HiringTable } from './hiring-table';
import { JobDialog } from './job-dialog';
import { LOOK } from './look';
import { Office } from './office';
import { PersonLink } from './parts';
import { count, daysBetween, today } from './words';

/** One job at a time: who wants it, and how far they are. */
@Component({
  selector: 'ox-hrm-hiring',
  imports: [Button, CandidateDialog, FormsModule, HiringBoard, HiringTable, IconField, InputIcon, InputText, JobDialog, OxEmptyState, PersonLink, Select, SelectButton, Tag],
  template: `
    @if (hiring.current(); as job) {
      <div class="line wrap">
        <p-select size="small" class="jobs" ariaLabel="Job" optionLabel="title" optionValue="id" appendTo="body" [options]="$any(hiring.mine())" [ngModel]="job.id" (ngModelChange)="hiring.shown.set($event)">
          <ng-template #item let-own><span class="line"><span class="grow">{{ own.title }}</span><span class="muted small">{{ own.open ? words(many(own.id), 'candidate') : 'Closed' }}</span></span></ng-template>
        </p-select>
        <p-iconfield><p-inputicon class="pi pi-search" /><input pInputText pSize="small" type="search" aria-label="Find a candidate" placeholder="Name, job or word" [ngModel]="text()" (ngModelChange)="text.set($event)" /></p-iconfield>
        <span class="grow"></span>
        <p-selectbutton size="small" ariaLabel="How to show them" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(views)" [ngModel]="view()" (ngModelChange)="view.set($event)" />
        @if (hr()) { <p-button size="small" severity="secondary" [outlined]="true" label="New job" (onClick)="editing.set({})" /> }
      </div>
      <div class="line wrap small facts">
        @if (!job.open) { <p-tag severity="secondary" value="Closed" /> }
        <span>{{ office.team(job.team).name }}</span><span>{{ office.where(job.place)?.name }}</span><span>{{ job.hours }} hours</span><span>Open for {{ words(days(), 'day') }}</span><span class="line lead"><span class="muted">Lead:</span><ox-hrm-person small [id]="job.lead" /></span>
        @if (hr()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" label="Change the job" (onClick)="editing.set(job)" /> }
      </div>
      @if (!hiring.of(job.id).length) { <ox-empty-state icon="pi pi-user-plus" title="Nobody yet" text="People who write to you about this job come in here. You can add them yourself as well." actionLabel="Add a candidate" [showActionButton]="job.open" (onAction)="hiring.adding.set(true)" /> }
      @else if (view() === 'board') { <ox-hrm-hiring-board [candidates]="found()" /> }
      @else { <ox-hrm-hiring-table [candidates]="found()" /> }
      <ox-hrm-candidate-dialog [job]="job.id" [(visible)]="hiring.adding" />
    } @else {
      <ox-empty-state icon="pi pi-user-plus" title="No jobs open" text="Open a job to collect the people who want it." actionLabel="New job" [showActionButton]="hr()" (onAction)="editing.set({})" />
    }
    <ox-hrm-job-dialog [(job)]="editing" />
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 1rem; height: 100%; }
    .jobs { min-width: 13rem; }
    .facts { gap: 0.25rem 1.25rem; margin-top: -0.25rem; }
    .lead { gap: 0.375rem; }
    @media (max-width: 40rem) { :host { height: auto; } ox-hrm-hiring-board { height: 34rem; flex: none; } }
  `],
})
export class HiringPage {
  protected readonly hiring = inject(Hiring);
  protected readonly office = inject(Office);
  protected readonly words = count;
  protected readonly views = [{ id: 'board', name: 'Board' }, { id: 'list', name: 'List' }];
  protected readonly view = signal<'board' | 'list'>('board');
  protected readonly text = signal('');
  /** The job to change; `{}` is a new one. */
  protected readonly editing = signal<{ readonly id?: string } | null>(null);
  protected readonly hr = computed(() => this.office.access() === 'hr');
  protected readonly days = computed(() => daysBetween(this.hiring.current()!.made, today()));
  protected readonly found = computed(() => {
    const text = this.text().trim().toLowerCase();
    return this.hiring.of(this.hiring.current()!.id).filter((own) => !text || [own.name, own.letter, own.source, ...own.past.flatMap(({ role, at }) => [role, at])].join(' ').toLowerCase().includes(text));
  });

  /** Those who still wait for an answer. */
  protected many(job: string): number {
    return this.hiring.of(job).filter(({ step }) => step !== 'no' && step !== 'hired').length;
  }
}
