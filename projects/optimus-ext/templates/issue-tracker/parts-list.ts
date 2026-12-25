import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue } from './model';
import { IssueLinkTo, KindIcon } from './parts';
import { Pick } from './pick';

/** The pieces of an issue, or the issues of an epic: how far they are, and a field for the next one. */
@Component({
  selector: 'ox-tracker-parts',
  imports: [Button, FormsModule, InputText, IssueLinkTo, KindIcon, Pick, ProgressBar],
  template: `
    <div class="line"><h3 class="grow">{{ epic() ? 'Issues in this epic' : 'Parts' }}</h3>@if (parts().length) { <span class="muted small number">{{ done() }} of {{ parts().length }} finished</span> }</div>
    @if (parts().length) {
      <p-progressbar [value]="(done() / parts().length) * 100" [showValue]="false" aria-label="Finished" />
      <ul class="box">
        @for (part of parts(); track part.key) {
          <li>
            @if (epic()) { <ox-tracker-kind [kind]="part.kind" /> }
            <span class="muted small key">{{ part.key }}</span>
            <a class="link grow cut" [oxIssue]="part.key" [title]="part.title">{{ part.title }}</a>
            <ox-tracker-pick field="status" [issue]="part" /><ox-tracker-pick field="assignee" [issue]="part" />
          </li>
        }
      </ul>
    }
    <form class="line" (ngSubmit)="add()">
      <input pInputText pSize="small" class="grow" name="part" autocomplete="off" [attr.aria-label]="epic() ? 'New issue in this epic' : 'New part'" [placeholder]="epic() ? 'What else has to be done?' : 'What is the next piece?'" [ngModel]="title()" (ngModelChange)="title.set($event)" />
      <p-button type="submit" size="small" severity="secondary" [outlined]="true" label="Add" [disabled]="!title().trim()" />
    </form>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.625rem; }
      p-progressbar { --p-progressbar-height: 0.375rem; }
      li { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.5rem 0.25rem 0.75rem; }
      li + li { border-top: 1px solid var(--p-content-border-color); }
      .key { white-space: nowrap; }
    `,
  ],
})
export class PartsList {
  private readonly issues = inject(Issues);
  readonly issue = input.required<Issue>();
  protected readonly title = signal('');
  protected readonly epic = computed(() => this.issue().kind === 'epic');
  protected readonly parts = computed(() => this.issues.under(this.issue().key));
  protected readonly done = computed(() => this.parts().filter((own) => this.issues.isDone(own)).length);

  protected add(): void {
    const title = this.title().trim();
    if (!title) return;
    this.issues.create(this.epic() ? { kind: 'task', title, epic: this.issue().key } : { kind: 'part', title, parent: this.issue().key });
    this.title.set('');
  }
}
