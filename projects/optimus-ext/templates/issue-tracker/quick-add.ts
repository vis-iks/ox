import { Component, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Issues } from './issues';
import type { Kind } from './model';
import { KINDS, WORK_KINDS } from './names';

/** A new issue with only a title: type, Enter, and the next one. */
@Component({
  selector: 'ox-tracker-quick-add',
  imports: [Button, FormsModule, InputText],
  template: `
    @if (open()) {
      <form (ngSubmit)="add()" (keydown.escape)="open.set(false)">
        <p-button type="button" size="small" severity="secondary" [text]="true" [icon]="kinds[kind()].icon" [style.color]="kinds[kind()].color" [ariaLabel]="kinds[kind()].name + ', press for another kind'" [title]="kinds[kind()].name" (onClick)="next()" />
        <input pInputText pSize="small" name="title" autocomplete="off" autofocus aria-label="What has to be done?" placeholder="What has to be done?" [ngModel]="title()" (ngModelChange)="title.set($event)" />
        <p-button type="submit" size="small" label="Add" [disabled]="!title().trim()" />
        <p-button type="button" size="small" severity="secondary" [text]="true" icon="pi pi-times" ariaLabel="Close" (onClick)="open.set(false)" />
      </form>
    } @else { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New issue" (onClick)="open.set(true)" /> }
  `,
  styles: `
    :host { display: block; padding: 0.375rem 0.5rem; }
    form { display: flex; align-items: center; gap: 0.5rem; }
    input { flex: 1; min-width: 0; }
  `,
})
export class QuickAdd {
  private readonly issues = inject(Issues);
  readonly sprint = input<string | null>(null);
  protected readonly kinds = KINDS;
  protected readonly open = signal(false);
  protected readonly title = signal('');
  protected readonly kind = signal<Kind>('story');

  protected next(): void {
    this.kind.update((kind) => WORK_KINDS[(WORK_KINDS.indexOf(kind) + 1) % WORK_KINDS.length]);
  }
  protected add(): void {
    const title = this.title().trim();
    if (!title) return;
    this.issues.create({ kind: this.kind(), title, sprint: this.sprint() });
    this.title.set('');
  }
}
