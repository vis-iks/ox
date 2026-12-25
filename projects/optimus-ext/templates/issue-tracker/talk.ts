import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxReactionPicker, OxReactions } from 'optimus-ext/reactions';
import { OxTimeAgo } from 'optimus-ext/time-ago';
import { Editor } from './editor';
import { Issues } from './issues';
import { LOOK } from './look';
import { type Entry, type Issue, ME } from './model';
import { Face } from './parts';
import { Project } from './project';
import { TextView } from './text';
import { spell } from './words';

/** What was said about an issue, what changed in it, and how long people worked on it. */
@Component({
  selector: 'ox-tracker-talk',
  imports: [Button, Editor, Face, FormsModule, OxReactionPicker, OxReactions, OxTimeAgo, SelectButton, TextView],
  template: `
    <div class="line wrap">
      <h3 class="grow">Activity</h3>
      <p-selectbutton size="small" ariaLabel="What to show" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="kinds" [ngModel]="kind()" (ngModelChange)="kind.set($event)" />
    </div>
    <ol>
      @for (entry of entries(); track entry.id) {
        <li [class.event]="entry.kind !== 'comment'">
          @if (entry.kind === 'comment') {
            <ox-tracker-face size="small" [id]="entry.author" />
            <div class="grow stack tight">
              <div class="line small">
                <span class="strong cut">{{ nameOf(entry) }}</span><span class="muted grow"><ox-time-ago [at]="entry.at" />{{ entry.edited ? ', changed' : '' }}</span>
                <span class="line acts">
                  <ox-reaction-picker [reactions]="entry.reactions ?? []" (onReact)="issues.react(issue().key, entry.id, $event)" />
                  @if (entry.author === me) {
                    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change your comment" title="Change" (onClick)="editing.set(entry.id)" />
                    <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete your comment" title="Delete" (onClick)="issues.drop(issue().key, entry.id)" />
                  }
                </span>
              </div>
              @if (editing() === entry.id) {
                <ox-tracker-editor closable focused send="Save" label="Change your comment" [key]="'edit-' + entry.id" [start]="entry.html!" (sent)="issues.edit(issue().key, entry.id, $event); editing.set(null)" (left)="editing.set(null)" />
              } @else { <ox-tracker-text [html]="entry.html!" /> }
              <ox-reactions [reactions]="entry.reactions ?? []" (onReact)="issues.react(issue().key, entry.id, $event)" />
            </div>
          } @else {
            <i [class]="entry.kind === 'work' ? 'pi pi-stopwatch' : entry.icon" aria-hidden="true"></i>
            <span class="grow small"><span class="name">{{ nameOf(entry) }}</span> {{ entry.kind === 'work' ? 'worked ' + spelled(entry.spent!) + ' on this' : entry.text }}, <ox-time-ago [at]="entry.at" /></span>
            @if (entry.kind === 'work' && entry.author === me) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Delete this time" title="Delete" (onClick)="issues.drop(issue().key, entry.id)" /> }
          }
        </li>
      } @empty { <li class="muted small">{{ none[kind()] }}</li> }
    </ol>
    <div class="answer"><ox-tracker-face size="small" [id]="me" /><ox-tracker-editor class="grow" [key]="'talk-' + issue().key" (sent)="say($event)" /></div>
  `,
  styles: [
    LOOK,
    `
      :host, ol { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
      li { display: flex; align-items: flex-start; gap: 0.75rem; min-width: 0; }
      .event { align-items: center; color: var(--p-text-muted-color); }
      .event > i { width: 1.5rem; text-align: center; }
      .name { color: var(--p-text-color); font-weight: 500; }
      .acts { gap: 0; margin-block: -0.375rem; }
      ox-reactions:empty { display: none; }
      .answer { display: flex; gap: 0.75rem; }
    `,
  ],
})
export class Talk {
  protected readonly issues = inject(Issues);
  private readonly project = inject(Project);
  readonly issue = input.required<Issue>();
  protected readonly me = ME;
  protected readonly spelled = spell;
  protected readonly editing = signal<string | null>(null);
  protected readonly kinds = [{ value: 'all', label: 'All' }, { value: 'comment', label: 'Comments' }, { value: 'event', label: 'History' }, { value: 'work', label: 'Time' }];
  protected readonly none: Readonly<Record<'all' | Entry['kind'], string>> = { all: 'Nothing happened yet.', comment: 'Nobody said anything yet.', event: 'Nothing changed yet.', work: 'Nobody wrote down time yet.' };
  protected readonly kind = signal<'all' | Entry['kind']>('all');
  protected readonly entries = computed(() => this.issue().entries.filter((entry) => this.kind() === 'all' || entry.kind === this.kind()));
  private readonly editor = viewChild.required<Editor>(Editor);

  protected nameOf(entry: Entry): string {
    return this.project.person(entry.author).name;
  }
  protected say(html: string): void {
    this.issues.comment(this.issue().key, html);
    // What you just said has to be on the screen.
    if (this.kind() !== 'comment') this.kind.set('all');
  }
  focus(): void {
    this.editor().focus();
  }
}
