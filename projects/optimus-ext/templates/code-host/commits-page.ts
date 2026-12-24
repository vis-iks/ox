import { Component, computed, inject, linkedSignal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { Code } from './code';
import { CodeBar } from './code-bar';
import { CommitList } from './commit-list';
import { LOOK } from './look';
import { Repo } from './repo';

/** The commits of a branch, or of one file or folder, by day. */
@Component({
  selector: 'ox-code-host-commits-page',
  imports: [Button, CodeBar, CommitList, OxEmptyState, OxItemPicker],
  template: `
    <h2 class="sr">Commits</h2>
    <ox-code-host-bar [path]="place().path ?? ''">
      <ox-item-picker [label]="person() ? repo.person(person()!).name : 'Everyone'" icon="pi pi-user" [items]="people" [selected]="person() ? [person()!] : []" (selectedChange)="repo.go({ tab: 'code', view: 'commits', ref: place().ref, path: place().path, section: $event[0] })" />
      @if (person()) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Show the commits of everyone" (onClick)="repo.go({ tab: 'code', view: 'commits', ref: place().ref, path: place().path })" /> }
    </ox-code-host-bar>
    @if (found().length) {
      <ox-code-host-commits [commits]="found().slice(0, many())" />
      @if (found().length > many()) { <p-button class="more" size="small" severity="secondary" [outlined]="true" label="Show older commits" (onClick)="many.set(many() + 20)" /> }
    } @else {
      <ox-empty-state kind="no-results" title="No commits" text="This person changed nothing here." actionLabel="Show everyone" (onAction)="repo.go({ tab: 'code', view: 'commits', ref: place().ref, path: place().path })" />
    }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; } .more { justify-self: center; } .sr { position: absolute; clip-path: inset(50%); }`],
})
export class CommitsPage {
  protected readonly repo = inject(Repo);
  private readonly code = inject(Code);
  protected readonly place = this.repo.place;
  protected readonly person = computed(() => this.place().section);
  protected readonly people = this.repo.people.map(({ id, name, role }) => ({ id, label: name, detail: role }));
  protected readonly many = linkedSignal({ source: this.place, computation: () => 20 });
  protected readonly found = computed(() => this.code.commits(this.code.ref(), this.place().path).filter(({ author }) => !this.person() || author === this.person()));
}
