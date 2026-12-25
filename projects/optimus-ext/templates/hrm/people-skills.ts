import { Component, computed, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Select } from '@openng/optimus-ui/select';
import { PROFILES } from './data';
import { LOOK } from './look';
import type { Person } from './model';
import { LEVELS } from './names';
import { PersonLink } from './parts';
import { byName, listed } from './words';

/** From here on somebody can do it without help. */
const ALONE = 3;

/** Who can do what, and what only one person can. */
@Component({
  selector: 'ox-hrm-skills-table',
  imports: [FormsModule, PersonLink, Select],
  template: `
    <div class="line wrap">
      <p-select size="small" ariaLabel="Sort by" placeholder="Best at…" [showClear]="true" [options]="$any(skills())" [ngModel]="by()" (ngModelChange)="by.set($event)" />
      <ul class="line legend small muted" aria-label="What the numbers say">@for (level of [1, 2, 3, 4, 5]; track level) { <li class="line"><span class="cell" [style.--level]="level" aria-hidden="true">{{ level }}</span>{{ levels[level] }}</li> }</ul>
    </div>
    @if (thin().length) { <p class="small warn"><i class="pi pi-exclamation-triangle" aria-hidden="true"></i>{{ warning() }}</p> }
    <div class="scroll box">
      <table>
        <thead><tr><th scope="col" class="first">Name</th>@for (skill of skills(); track skill) { <th scope="col" [class.on]="by() === skill"><button type="button" [attr.aria-pressed]="by() === skill" (click)="by.set(by() === skill ? null : skill)">{{ skill }}</button></th> }</tr></thead>
        <tbody>@for (own of rows(); track own.id) { <tr><th scope="row" class="first"><ox-hrm-person small [id]="own.id" /></th>@for (skill of skills(); track skill) { <td>@if (own.skills[skill]; as level) { <span class="cell" [style.--level]="level" [title]="skill + ': ' + levels[level]">{{ level }}</span> }</td> }</tr> }</tbody>
        <tfoot><tr><th scope="row" class="first">Can do it alone</th>@for (skill of skills(); track skill) { <td class="number strong" [class.few]="many()[skill] < 2">{{ many()[skill] }}</td> }</tr></tfoot>
      </table>
    </div>
  `,
  styles: [LOOK, `
    :host { display: flex; flex-direction: column; gap: 0.75rem; flex: 1; min-height: 0; padding-bottom: 1rem; }
    p-select { width: 13rem; }
    .legend { flex-wrap: wrap; gap: 0.25rem 1rem; }
    .warn { display: flex; align-items: baseline; gap: 0.5rem; }
    .warn i { color: var(--p-orange-500); }
    .scroll { flex: 0 1 auto; min-height: 0; overflow: auto; }
    table { border-collapse: separate; border-spacing: 0; width: 100%; }
    th, td { box-sizing: border-box; padding: 0.3125rem 0.5rem; border-bottom: 1px solid var(--p-content-border-color); font-weight: 400; text-align: center; }
    .first { position: sticky; inset-inline-start: 0; z-index: 1; min-width: 12rem; background: var(--p-content-background); text-align: start; white-space: nowrap; }
    thead th { position: sticky; top: 0; z-index: 1; min-width: 5.5rem; background: var(--p-content-background); font-weight: 600; vertical-align: bottom; }
    thead .first { z-index: 2; }
    thead button { padding: 0.25rem; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.8125rem; line-height: 1.2; cursor: pointer; }
    thead button:hover, thead .on button { color: var(--p-primary-color); }
    tfoot > tr > * { position: sticky; bottom: 0; border-bottom: 0; border-top: 1px solid var(--p-content-border-color); background: color-mix(in srgb, var(--p-content-hover-background) 45%, var(--p-content-background)); }
    .few { color: light-dark(var(--p-orange-700), var(--p-orange-300)); }
    /* The more somebody can, the stronger the ground. */
    .cell { display: inline-grid; width: 2rem; height: 1.625rem; place-items: center; border-radius: var(--p-border-radius-sm, 4px); background: color-mix(in srgb, var(--p-primary-color) calc(var(--level) * 13% - 5%), var(--p-content-background)); color: var(--p-text-color); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }
    .legend .cell { width: 1.5rem; height: 1.25rem; font-size: 0.75rem; }
  `],
})
export class PeopleSkills {
  readonly people = input.required<readonly Person[]>();
  protected readonly levels = LEVELS;
  protected readonly by = signal<string | null>(null);
  protected readonly skills = computed(() => [...new Set(this.people().flatMap((own) => [...Object.keys(own.skills), ...Object.keys(PROFILES[own.role] ?? {})]))].sort());
  protected readonly rows = computed(() => {
    const by = this.by();
    return [...this.people()].sort((a, b) => (by ? (b.skills[by] ?? 0) - (a.skills[by] ?? 0) : 0) || byName(a, b));
  });
  protected readonly many = computed(() => Object.fromEntries(this.skills().map((skill) => [skill, this.people().filter((own) => (own.skills[skill] ?? 0) >= ALONE).length])));
  /** What stands or falls with one person. */
  protected readonly thin = computed(() => this.skills().filter((skill) => this.many()[skill] < 2));
  protected readonly warning = computed(() => `${listed(this.thin())}: only one person here can do that alone, or nobody.`);
}
