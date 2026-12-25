import { Component, ElementRef, computed, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { MultiSelect } from '@openng/optimus-ui/multiselect';
import { Select } from '@openng/optimus-ui/select';
import { Editor } from './editor';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Issue, Kind } from './model';
import { KINDS, WORK_KINDS } from './names';
import { type Field, FIELD_NAMES, NONE, Options } from './options';
import { IssueLinkTo, KindIcon, StatusTag } from './parts';
import { Project } from './project';

const FIELDS: readonly Field[] = ['assignee', 'priority', 'sprint', 'epic', 'points', 'status'];
/** A bug is easier to find with these three. */
const BUG = '<h3>What happens</h3><p></p><h3>What should happen</h3><p></p><h3>How to get there</h3><ol><li><p></p></li></ol>';
type Values = Readonly<Record<Field, string>>;

/** A new issue with everything about it. What you typed is still there when you close it by accident. */
@Component({
  selector: 'ox-tracker-create',
  imports: [Button, Checkbox, Dialog, Editor, FormsModule, InputText, IssueLinkTo, KindIcon, MultiSelect, Select, StatusTag],
  template: `
    <p-dialog closeAriaLabel="Close" header="New issue" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(46rem, calc(100vw - 2rem))' }" [focusOnShow]="false" [visible]="!!project.creating()" (onShow)="field()?.nativeElement?.focus()" (visibleChange)="project.creating.set(null)">
      @if (project.creating()) {
        <div class="stack">
          <div class="kinds" role="radiogroup" aria-label="What kind">
            @for (own of kinds; track own) {
              <button type="button" role="radio" [attr.aria-checked]="kind() === own" (click)="kind.set(own)"><ox-tracker-kind [kind]="own" /><span><span class="strong">{{ names[own].name }}</span><span class="muted small about">{{ names[own].about }}</span></span></button>
            }
          </div>
          <div class="field"><label for="tracker-title">Title</label><input #field pInputText id="tracker-title" autocomplete="off" [ngModel]="title()" (ngModelChange)="name($event)" (keydown.enter)="create()" /></div>
          @if (similar().length) {
            <div class="small similar"><span class="muted">Maybe it is there already:</span>@for (issue of similar(); track issue.key) { <span class="line"><a class="link cut" [oxIssue]="issue.key" (click)="project.creating.set(null)">{{ issue.key }} {{ issue.title }}</a><ox-tracker-status [id]="issue.status" /></span> }</div>
          }
          @for (own of [kind()]; track own) { <ox-tracker-editor [send]="null" label="Text" placeholder="What is it about, and when is it ready?" [key]="'new-' + own" [start]="own === 'bug' ? bug : ''" /> }
          <div class="fields">
            @for (field of fields; track field) {
              <div class="field"><label [for]="'tracker-new-' + field">{{ labels[field] }}</label><p-select [inputId]="'tracker-new-' + field" fluid appendTo="body" optionLabel="label" optionValue="id" [options]="$any(options.of(field))" [ngModel]="values()[field]" (ngModelChange)="set(field, $event)" /></div>
            }
            <div class="field wide"><label for="tracker-new-labels">Labels</label><p-multiselect inputId="tracker-new-labels" fluid appendTo="body" display="chip" placeholder="None" optionLabel="label" optionValue="id" [showToggleAll]="false" [options]="$any(project.labels())" [ngModel]="tags()" (ngModelChange)="tags.set($event)" /></div>
          </div>
        </div>
      }
      <ng-template #footer>
        <span class="line another"><p-checkbox inputId="tracker-another" [binary]="true" [ngModel]="another()" (ngModelChange)="another.set($event)" /><label for="tracker-another">Another one after this</label></span>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="project.creating.set(null)" />
        <p-button label="Create" [disabled]="!title().trim()" (onClick)="create()" />
      </ng-template>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      .kinds { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem; }
      .kinds button { display: flex; align-items: flex-start; gap: 0.625rem; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
      .kinds button:hover { background: var(--p-content-hover-background); }
      .kinds button[aria-checked='true'] { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
      .kinds ox-tracker-kind { margin-top: 0.1875rem; }
      .about { display: block; }
      .similar { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.25rem; }
      .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
      .wide { grid-column: 1 / -1; }
      .another { margin-inline-end: auto; }
      @media (max-width: 40rem) { .kinds button { padding: 0.5rem; } .fields { grid-template-columns: minmax(0, 1fr); } .about { display: none; } }
    `,
  ],
})
export class CreateDialog {
  protected readonly project = inject(Project);
  private readonly issues = inject(Issues);
  protected readonly options = inject(Options);
  protected readonly kinds = WORK_KINDS;
  protected readonly names = KINDS;
  protected readonly labels = FIELD_NAMES;
  protected readonly fields = FIELDS;
  protected readonly bug = BUG;
  protected readonly kind = signal<Kind>('story');
  protected readonly title = signal(this.project.drafts.get('new-title') ?? '');
  protected readonly tags = signal<readonly string[]>([]);
  protected readonly another = signal(false);
  private readonly editor = viewChild(Editor);
  protected readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly values = linkedSignal<Values>(() => {
    const start = this.project.creating();
    return { assignee: start?.assignee ?? NONE, priority: 'normal', points: NONE, sprint: start?.sprint ?? NONE, epic: start?.epic ?? NONE, status: start?.status ?? this.project.statuses()[0].id };
  });
  /** Issues that share the longer words of the title, the best first. */
  protected readonly similar = computed(() => {
    const words = this.title().toLowerCase().split(/\W+/).filter((word) => word.length > 3);
    const score = ({ title }: Issue) => words.filter((word) => title.toLowerCase().includes(word)).length;
    return this.issues.work().map((issue) => ({ issue, score: score(issue) })).filter((own) => own.score > (words.length > 2 ? 1 : 0)).sort((a, b) => b.score - a.score).slice(0, 3).map(({ issue }) => issue);
  });

  protected set(field: Field, id: string): void {
    this.values.update((values) => ({ ...values, [field]: id }));
  }
  protected name(title: string): void {
    this.title.set(title);
    this.project.drafts.set('new-title', title);
  }
  protected create(): void {
    const title = this.title().trim();
    if (!title) return;
    const editor = this.editor();
    const fields = FIELDS.map((field) => this.options.patch(field, this.values()[field]));
    const key = this.issues.create(Object.assign({ kind: this.kind(), title, labels: this.tags(), html: editor && !editor.empty() ? editor.html() : '' }, ...fields));
    editor?.clear();
    this.name('');
    if (!this.another()) this.project.creating.set(null);
    this.project.say(`${key} is made`, { label: 'Open', run: () => { this.project.creating.set(null); this.project.open(key); } });
  }
}
