import { Component, computed, inject, model } from '@angular/core';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { LOOK } from './look';
import { ME } from './model';
import { Face, LabelTag } from './parts';
import { Repo } from './repo';
import { Topics } from './topics';

/** Who does it, with which labels, and by when: beside an issue, a pull request, and the forms for a new one. */
@Component({
  selector: 'ox-code-host-pickers',
  imports: [Face, LabelTag, OxItemPicker],
  template: `
    <section>
      <div class="line"><h3 class="grow">Assignees</h3><ox-item-picker label="Change assignees" iconOnly multiple [items]="people" [selected]="assignees()" (selectedChange)="assignees.set($event)" /></div>
      @for (id of assignees(); track id) { <div class="line small"><ox-code-host-face size="small" [id]="id" /><span class="cut">{{ repo.person(id).name }}</span></div> }
      @empty { <span class="muted small">Nobody yet, <button type="button" class="self" (click)="assignees.set([me])">take it yourself</button></span> }
    </section>
    <section>
      <div class="line"><h3 class="grow">Labels</h3><ox-item-picker label="Change labels" iconOnly multiple creatable [items]="topics.labels()" [selected]="labels()" (selectedChange)="labels.set($event)" (onCreate)="labels.set(labels().concat(topics.createLabel($event)))" /></div>
      <div class="line wrap">@for (id of labels(); track id) { <ox-code-host-label [id]="id" /> } @empty { <span class="muted small">None yet</span> }</div>
    </section>
    <section>
      <div class="line"><h3 class="grow">Milestone</h3><ox-item-picker label="Change milestone" iconOnly [items]="milestones()" [selected]="milestone() ? [milestone()!] : []" (selectedChange)="milestone.set($event[0] ?? null)" /></div>
      @if (planned(); as planned) { <div class="line small"><i class="pi pi-flag muted" aria-hidden="true"></i><span class="grow">{{ planned.title }}</span><button type="button" class="self" [attr.aria-label]="'Take out of ' + planned.title" (click)="milestone.set(null)">Take out</button></div> }
      @else { <span class="muted small">Not planned</span> }
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
      section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; padding-block: 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
      section:first-child { padding-top: 0; }
      h3 { color: var(--p-text-muted-color); font-size: 0.875rem; }
      .self { padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: var(--p-primary-color); font: inherit; cursor: pointer; }
      .self:hover { text-decoration: underline; }
    `,
  ],
})
export class Pickers {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  protected readonly me = ME;
  readonly assignees = model<readonly string[]>([]);
  readonly labels = model<readonly string[]>([]);
  readonly milestone = model<string | null>(null);
  protected readonly people = this.repo.people.map(({ id, name, role }) => ({ id, label: name, detail: role }));
  protected readonly milestones = computed(() => this.topics.milestones().filter((own) => !own.closed || own.id === this.milestone()).map(({ id, title, text }) => ({ id, label: title, detail: text })));
  protected readonly planned = computed(() => this.topics.milestones().find(({ id }) => id === this.milestone()));
}
