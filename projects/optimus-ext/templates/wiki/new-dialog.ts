import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Desk } from './desk';
import { LOOK } from './look';
import { Pages } from './pages';
import { UnderSelect } from './under-select';
import { Writing } from './writing';

/** A new page: what it is called, where it comes, and what it begins with. */
@Component({
  selector: 'ox-wiki-new',
  imports: [Button, Dialog, FormsModule, InputText, UnderSelect],
  template: `
    <p-dialog modal header="New page" closeAriaLabel="Close" [draggable]="false" [visible]="!!desk.making()" (visibleChange)="$event || desk.making.set(null)" [style]="{ width: 'min(44rem, 94vw)' }">
      @if (desk.making()) {
        <form class="stack" (submit)="$event.preventDefault(); begin()">
          <div class="field"><label for="new-title">Title</label><input pInputText fluid id="new-title" name="title" autocomplete="off" placeholder="You can also do this later" [ngModel]="title()" (ngModelChange)="title.set($event)" /></div>
          <ox-wiki-under key="new" [(space)]="space" [(under)]="under" />
          <fieldset>
            <legend>Begin with</legend>
            <div class="forms">
              <button type="button" [attr.aria-pressed]="!form()" (click)="form.set('')"><span class="icon" aria-hidden="true">📄</span><span><strong>An empty page</strong><span class="muted small">Just begin</span></span></button>
              @for (own of writing.forms(); track own.id) { <button type="button" [attr.aria-pressed]="form() === own.id" (click)="form.set(own.id)"><span class="icon" aria-hidden="true">{{ own.icon }}</span><span><strong>{{ own.name }}</strong><span class="muted small">{{ own.text }}</span></span></button> }
            </div>
          </fieldset>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="desk.making.set(null)" /><p-button label="Begin to write" (onClick)="begin()" /></ng-template>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
      legend { margin-bottom: 0.375rem; padding: 0; font-size: 0.875rem; font-weight: 500; }
      .forms { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(13rem, 100%), 1fr)); gap: 0.5rem; }
      .forms button { display: flex; align-items: flex-start; gap: 0.625rem; padding: 0.625rem 0.75rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; text-align: start; cursor: pointer; }
      .forms button:hover { background: var(--p-content-hover-background); }
      .forms button[aria-pressed='true'] { border-color: var(--p-primary-color); background: var(--p-highlight-background); color: var(--p-highlight-color); }
      .forms button[aria-pressed='true'] .muted { color: inherit; }
      .forms button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
      .icon { font-size: 1.25rem; line-height: 1.2; }
      strong { display: block; font-weight: 600; }
    `,
  ],
})
export class NewDialog {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly writing = inject(Writing);
  protected readonly title = linkedSignal(() => this.desk.making()?.title ?? '');
  protected readonly form = linkedSignal(() => this.desk.making()?.form ?? '');
  protected readonly space = linkedSignal(() => {
    const asked = this.desk.making()?.space;
    return asked && this.pages.mayAdd(asked) ? asked : (this.pages.writable()[0]?.id ?? '');
  });
  /** By default under the page the space opens with, as the others are. */
  protected readonly under = linkedSignal<string | null>(() => {
    const making = this.desk.making();
    const front = this.pages.spaces().find(({ id }) => id === this.space())?.front;
    return making?.under !== undefined && making.under !== null ? making.under : front && this.pages.doc(front)?.state === 'live' && this.pages.may(this.pages.doc(front)!, 'write') ? front : null;
  });
  protected readonly ready = computed(() => !!this.space());

  protected begin(): void {
    if (!this.ready()) return;
    const [space, under, form, title] = [this.space(), this.under(), this.form() || undefined, this.title().trim()];
    this.desk.making.set(null);
    this.writing.begin({ space, under, form, title });
  }
}
