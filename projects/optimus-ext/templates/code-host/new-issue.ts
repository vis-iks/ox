import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OX_ROW_LIST_IMPORTS } from 'optimus-ext/row-list';
import { Editor } from './editor';
import { LOOK } from './look';
import { Go, StateIcon } from './parts';
import { Pickers } from './pickers';
import { Repo } from './repo';
import { Topics } from './topics';

/** A start for each kind of issue. Yours are probably files in the repository. */
const KINDS = [
  { id: 'bug', name: 'Something is broken', meta: 'What you did, what you expected and what you saw', icon: 'pi pi-exclamation-circle', labels: ['bug'], html: '<h3>What happens</h3><p></p><h3>What you expected</h3><p></p><h3>How to get there</h3><ol><li><p></p></li></ol>' },
  { id: 'idea', name: 'An idea', meta: 'What you would like to do, and why', icon: 'pi pi-lightbulb', labels: ['feature'], html: '<h3>What would you like to do?</h3><p></p><h3>How do you do it now?</h3><p></p>' },
  { id: 'question', name: 'A question', meta: 'When the docs do not answer it', icon: 'pi pi-question-circle', labels: ['question'], html: '' },
  { id: 'blank', name: 'Something else', meta: 'Start with an empty page', icon: 'pi pi-file', labels: [], html: '' },
] as const;

/** A new issue: what kind it is, then the title and text. While you type the title it shows what is there already. */
@Component({
  selector: 'ox-code-host-new-issue',
  imports: [Editor, FormsModule, Go, InputText, OX_ROW_LIST_IMPORTS, Pickers, StateIcon],
  template: `
    @if (!kind()) {
      <h2>What is it about?</h2>
      <ul oxRowList class="box kinds">@for (own of kinds; track own.id) { <li><button type="button" oxRow [icon]="own.icon" [name]="own.name" [meta]="own.meta" (click)="choose(own.id)"><i class="pi pi-chevron-right muted" aria-hidden="true"></i></button></li> }</ul>
    } @else {
      <h2>New issue</h2>
      <div class="columns">
        <div class="stack">
          <div class="field"><label for="issue-title">Title</label><input pInputText id="issue-title" autocomplete="off" autofocus [ngModel]="title()" (ngModelChange)="name($event)" /></div>
          @if (similar().length) {
            <section class="box" aria-label="Maybe this is there already">
              <header class="small strong">Maybe this is there already</header>
              <ul class="rows">@for (topic of similar(); track topic.number) { <li><ox-code-host-state [topic]="topic" /><a class="link grow cut" [oxGo]="{ tab: 'issues', topic: topic.number }">{{ topic.title }}</a><span class="muted small">#{{ topic.number }}</span></li> }</ul>
            </section>
          }
          <ox-code-host-editor key="new-issue" send="Create issue" label="Text" placeholder="Tell us more" optional closable [start]="kind()!.html" [busy]="busy() || !title().trim()" (sent)="create($event)" (left)="leave()" />
        </div>
        <ox-code-host-pickers [(assignees)]="assignees" [(labels)]="labels" [(milestone)]="milestone" />
      </div>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .kinds { max-width: 40rem; }
      .columns { display: grid; grid-template-columns: minmax(0, 1fr) 16rem; gap: 2rem; }
      .rows > li { padding-block: 0.5rem; }
      header.small { min-height: 2.25rem; }
      @media (max-width: 56rem) { .columns { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class NewIssue {
  protected readonly repo = inject(Repo);
  private readonly topics = inject(Topics);
  protected readonly kinds = KINDS;
  /** Somebody who was writing goes on where they were. */
  private readonly picked = signal<string | null>(this.repo.drafts.has('new-issue') || this.repo.drafts.has('new-issue-title') ? (this.repo.drafts.get('new-issue-kind') ?? 'blank') : null);
  protected readonly kind = computed(() => KINDS.find(({ id }) => id === this.picked()) ?? null);
  protected readonly title = signal(this.repo.drafts.get('new-issue-title') ?? '');
  protected readonly labels = linkedSignal<readonly string[]>(() => this.kind()?.labels ?? []);
  protected readonly assignees = signal<readonly string[]>([]);
  protected readonly milestone = signal<string | null>(null);
  protected readonly busy = signal(false);
  /** Issues that share the longer words of the title, the best first. */
  protected readonly similar = computed(() => {
    const words = this.title().toLowerCase().split(/\W+/).filter((word) => word.length > 3);
    const score = (title: string) => words.filter((word) => title.toLowerCase().includes(word)).length;
    return this.topics.issues().map((topic) => ({ topic, score: score(topic.title) })).filter((own) => own.score > (words.length > 3 ? 1 : 0)).sort((a, b) => b.score - a.score).slice(0, 3).map(({ topic }) => topic);
  });

  protected choose(id: string): void {
    this.repo.drafts.set('new-issue-kind', id);
    this.picked.set(id);
  }
  protected name(title: string): void {
    this.title.set(title);
    this.repo.drafts.set('new-issue-title', title);
  }
  private forget(): void {
    for (const key of ['new-issue', 'new-issue-kind', 'new-issue-title']) this.repo.drafts.delete(key);
  }
  protected leave(): void {
    this.forget();
    this.repo.go({ tab: 'issues' });
  }
  protected async create(html: string): Promise<void> {
    this.busy.set(true);
    await this.repo.wait();
    this.forget();
    this.topics.open(this.topics.create({ title: this.title().trim(), html, labels: this.labels(), assignees: this.assignees(), milestone: this.milestone() }));
  }
}
