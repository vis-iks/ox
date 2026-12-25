import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Desk } from './desk';
import { Editor } from './editor';
import { LOOK } from './look';
import type { Template } from './model';

/** The texts for mails: press one to change it. */
@Component({
  selector: 'ox-crm-templates',
  imports: [Button, Editor, FormsModule, InputText, NgTemplateOutlet],
  template: `
    <div class="box">
      @for (own of desk.templates(); track own.id) {
        <div class="own">
          @if (open()?.id === own.id) { <ng-container [ngTemplateOutlet]="form" /> }
          @else {
            <button type="button" class="show" (click)="open.set(own)"><span class="strong">{{ own.name }}</span><span class="muted small cut">{{ own.subject }}</span></button>
            <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + own.name" title="Delete" (onClick)="remove(own)" />
          }
        </div>
      }
      @if (open(); as own) { @if (!known(own.id)) { <div class="own"><ng-container [ngTemplateOutlet]="form" /></div> } }
    </div>
    <ng-template #form>
      @if (open(); as own) {
        <form class="stack grow" (ngSubmit)="save()">
          <div class="field"><label for="crm-template-name">Name</label><input pInputText id="crm-template-name" name="name" autocomplete="off" [ngModel]="own.name" (ngModelChange)="set({ name: $event })" /></div>
          <div class="field"><label for="crm-template-subject">Subject</label><input pInputText id="crm-template-subject" name="subject" autocomplete="off" [ngModel]="own.subject" (ngModelChange)="set({ subject: $event })" /></div>
          <ox-crm-editor label="The text" placeholder="What do you want to say?" [key]="'template-' + own.id" [start]="own.html" />
          <footer class="line end"><p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="close()" /><p-button type="submit" size="small" label="Save" [disabled]="!own.name.trim() || !own.subject.trim()" /></footer>
        </form>
      }
    </ng-template>
    @if (!open()) { <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-plus" label="New template" (onClick)="add()" /></div> }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.5rem; } .box:empty { display: none; } .own { display: flex; align-items: center; gap: 0.5rem; padding-inline-end: 0.5rem; } .own + .own { border-top: 1px solid var(--p-content-border-color); } .show { display: grid; flex: 1; min-width: 0; padding: 0.5rem 1rem; border: 0; background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; } .show:hover { background: var(--p-content-hover-background); } form { padding: 1rem 0.5rem 1rem 1rem; } .end { justify-content: flex-end; }`],
})
export class TemplateEditor {
  protected readonly desk = inject(Desk);
  protected readonly open = signal<Template | null>(null);
  private readonly editor = viewChild(Editor);

  protected known(id: string): boolean {
    return this.desk.templates().some((own) => own.id === id);
  }
  protected add(): void {
    this.open.set({ id: `own${Date.now()}`, name: '', subject: '', html: '' });
  }
  protected set(patch: Partial<Template>): void {
    this.open.update((own) => own && { ...own, ...patch });
  }
  protected save(): void {
    const own = { ...this.open()!, html: this.editor()!.html() };
    if (!own.name.trim() || !own.subject.trim()) return;
    this.desk.templates.update((all) => (this.known(own.id) ? all.map((other) => (other.id === own.id ? own : other)) : [...all, own]));
    this.close();
  }
  protected close(): void {
    this.desk.drafts.delete(`template-${this.open()?.id}`);
    this.open.set(null);
  }
  protected remove(own: Template): void {
    const before = this.desk.templates();
    this.desk.templates.set(before.filter(({ id }) => id !== own.id));
    this.desk.undoable(`“${own.name}” is deleted`, () => this.desk.templates.set(before));
  }
}
