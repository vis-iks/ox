import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { OxSwatches } from 'optimus-ext/swatches';
import { LABEL_COLORS } from './data-people';
import { LOOK } from './look';
import type { Label } from './model';
import { Go, LabelTag } from './parts';
import { Repo } from './repo';
import { count } from './text-tools';
import { Topics } from './topics';

const NEW: Label = { id: '', label: '', detail: '', color: LABEL_COLORS[0].value };

/** The labels: how many open issues each has, and a form to make or change one. */
@Component({
  selector: 'ox-code-host-labels',
  imports: [Button, FormsModule, Go, InputText, LabelTag, NgTemplateOutlet, OxEmptyState, OxSwatches],
  template: `
    <div class="line wrap"><h2 class="grow">Labels</h2><p-button icon="pi pi-plus" label="New label" (onClick)="edit(fresh)" /></div>
    @if (draft()?.id === '') { <ng-container [ngTemplateOutlet]="form" /> }
    <ul class="box rows">
      @for (label of topics.labels(); track label.id) {
        <li [class.open]="draft()?.id === label.id">
          @if (draft()?.id === label.id) { <ng-container [ngTemplateOutlet]="form" /> } @else {
            <span class="name"><ox-code-host-label [id]="label.id" /></span>
            <span class="muted small grow detail">{{ label.detail }}</span>
            <a class="link small muted many" [oxGo]="{ tab: 'issues', section: 'label:' + label.id }">{{ words(many()[label.id] ?? 0, 'open issue') }}</a>
            <span class="line buttons"><p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + label.label" title="Change" (onClick)="edit(label)" /><p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + label.label" title="Delete" (onClick)="topics.removeLabel(label)" /></span>
          }
        </li>
      } @empty { <li><ox-empty-state class="grow" icon="pi pi-tag" title="No labels yet" text="A label groups issues that belong together." actionLabel="New label" (onAction)="edit(fresh)" /></li> }
    </ul>
    <ng-template #form>
      @if (draft(); as own) {
        <form class="form" (ngSubmit)="save()" (keydown.escape)="draft.set(null)">
          <div class="field"><label for="label-name">Name</label><input pInputText id="label-name" name="name" autocomplete="off" autofocus [ngModel]="own.label" (ngModelChange)="draft.set({ id: own.id, label: $event, detail: own.detail, color: own.color })" /></div>
          <div class="field"><label for="label-detail">What it is for</label><input pInputText id="label-detail" name="detail" autocomplete="off" [ngModel]="own.detail" (ngModelChange)="draft.set({ id: own.id, label: own.label, detail: $event, color: own.color })" /></div>
          <div class="field wide"><span class="small strong">Colour</span><ox-swatches name="color" ariaLabel="Colour" [options]="colors" [ngModel]="own.color" (ngModelChange)="draft.set({ id: own.id, label: own.label, detail: own.detail, color: $event })" /></div>
          <div class="line end wide"><p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="draft.set(null)" /><p-button type="submit" size="small" [label]="own.id ? 'Save' : 'Create'" [disabled]="!own.label.trim() || taken()" [title]="taken() ? 'There is a label with this name' : ''" /></div>
        </form>
      }
    </ng-template>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .name { flex: 0 0 13rem; }
      .many { width: 7rem; }
      .buttons { gap: 0; }
      .form { display: grid; flex: 1; grid-template-columns: 1fr 2fr; gap: 1rem; padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
      .open .form { padding: 0.25rem 0; border: 0; }
      .rows .open:hover { background: none; }
      .wide { grid-column: 1 / -1; }
      @media (max-width: 40rem) { .rows > li { flex-wrap: wrap; } .name { flex: 1; } .detail { order: 1; flex-basis: 100%; } .many { width: auto; } .form { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class LabelsPage {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  protected readonly words = count;
  protected readonly colors = LABEL_COLORS;
  protected readonly fresh = NEW;
  /** The label in the form; without an id it is a new one. */
  protected readonly draft = signal<Label | null>(null);
  protected readonly taken = computed(() => this.topics.labels().some((own) => own.id !== this.draft()?.id && own.label.toLowerCase() === this.draft()?.label.trim().toLowerCase()));
  protected readonly many = computed(() => {
    const out: Record<string, number> = {};
    for (const topic of this.topics.issues()) if (topic.state === 'open') for (const id of topic.labels) out[id] = (out[id] ?? 0) + 1;
    return out;
  });

  protected edit(label: Label): void {
    this.draft.set(label);
  }
  protected save(): void {
    const own = this.draft();
    if (!own?.label.trim() || this.taken()) return;
    if (own.id) this.topics.saveLabel({ ...own, label: own.label.trim() });
    else this.topics.createLabel(own.label.trim(), own.detail.trim(), own.color);
    this.draft.set(null);
    this.repo.say(own.id ? 'The label is changed' : 'The label is there');
  }
}
