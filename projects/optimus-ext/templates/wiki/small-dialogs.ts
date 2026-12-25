import { Component, inject, linkedSignal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Desk } from './desk';
import { LOOK } from './look';
import { PageMenu } from './page-menu';
import { Pages } from './pages';
import { PageRef } from './parts';
import { Shelf } from './shelf';
import { SpaceForm } from './space-form';
import { count } from './words';
import { Writing } from './writing';

/** Three short questions: about a new space, about a page that becomes a template, and before links would break. */
@Component({
  selector: 'ox-wiki-dialogs',
  imports: [Button, Dialog, FormsModule, InputText, PageRef, SpaceForm],
  template: `
    <p-dialog modal header="New space" closeAriaLabel="Close" [draggable]="false" [visible]="desk.spacing() !== null" (visibleChange)="$event || desk.spacing.set(null)" [style]="{ width: 'min(28rem, 94vw)' }">
      @if (desk.spacing() !== null) { <ox-wiki-space-form (saved)="desk.spacing.set(null); desk.space($event)" /> }
    </p-dialog>
    <p-dialog modal header="Use as a template" closeAriaLabel="Close" [draggable]="false" [visible]="!!shaped()" (visibleChange)="$event || menu.shaping.set(null)" [style]="{ width: 'min(28rem, 94vw)' }">
      @if (shaped()) {
        <form class="stack" (submit)="$event.preventDefault(); shape()">
          <div class="field"><label for="shape-name">Name</label><input pInputText fluid id="shape-name" name="name" autocomplete="off" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
          <div class="field"><label for="shape-text">When do you use it?</label><input pInputText fluid id="shape-text" name="text" autocomplete="off" [ngModel]="text()" (ngModelChange)="text.set($event)" /></div>
          <p class="muted small">The page itself does not change. New pages begin with the text it has now.</p>
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="menu.shaping.set(null)" /><p-button label="Make the template" [disabled]="!name().trim()" (onClick)="shape()" /></ng-template>
    </p-dialog>
    <p-dialog modal closeAriaLabel="Close" [draggable]="false" [header]="going()" [visible]="!!menu.leaving()" (visibleChange)="$event || menu.leaving.set(null)" [style]="{ width: 'min(30rem, 94vw)' }">
      @if (menu.leaving(); as leaving) {
        <div class="stack tight"><p>{{ leaving.from.length === 1 ? 'One page links' : leaving.from.length + ' pages link' }} to it. {{ leaving.from.length === 1 ? 'That link' : 'Those links' }} would go nowhere:</p><ul class="stack tight">@for (own of leaving.from; track own.id) { <li><ox-wiki-link class="row" [id]="own.id" /></li> }</ul><p class="muted small">Archive it instead, and the links still work.</p></div>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Delete anyway" (onClick)="leave(true)" /><p-button label="Archive" (onClick)="leave(false)" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `li { display: flex; min-width: 0; }`],
})
export class SmallDialogs {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly menu = inject(PageMenu);
  private readonly shelf = inject(Shelf);
  private readonly writing = inject(Writing);
  protected readonly shaped = computed(() => this.pages.doc(this.menu.shaping()) ?? null);
  protected readonly name = linkedSignal(() => this.shaped()?.title ?? '');
  protected readonly text = linkedSignal({ source: this.shaped, computation: () => '' });
  protected readonly going = computed(() => {
    const ids = this.menu.leaving()?.ids ?? [];
    return ids.length === 1 ? `Delete ${this.pages.titleOf(ids[0])}?` : `Delete ${count(ids.length, 'page')}?`;
  });

  protected shape(): void {
    const doc = this.shaped();
    if (!doc || !this.name().trim()) return;
    this.writing.asForm(doc, this.name().trim(), this.text().trim());
    this.menu.shaping.set(null);
  }
  protected leave(gone: boolean): void {
    const { ids } = this.menu.leaving()!;
    this.menu.leaving.set(null);
    if (gone) this.shelf.remove(ids);
    else this.shelf.archive(ids);
  }
}
