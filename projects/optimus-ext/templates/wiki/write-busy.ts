import { Component, computed, inject, input } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Face } from './parts';
import { firstName, since } from './words';
import { Writing } from './writing';

/** Somebody else began to change this page. Two drafts of one page would undo each other, so you choose. */
@Component({
  selector: 'ox-wiki-busy',
  imports: [Button, Face],
  template: `
    <ox-wiki-face size="large" [id]="who()" />
    <h1>{{ name() }} is changing this page</h1>
    <p class="muted">The last words came {{ when() }}. You can go on where {{ name() }} is, or wait until it is published.</p>
    <div class="line"><p-button severity="secondary" [outlined]="true" label="Back to the page" (onClick)="desk.page(doc().id)" /><p-button label="Go on with this draft" (onClick)="writing.takeOver(doc())" /></div>
  `,
  styles: [LOOK, `:host { display: grid; justify-items: center; gap: 0.75rem; max-width: 30rem; margin: 5rem auto 0; padding-inline: 1rem; text-align: center; } h1 { margin: 0; font-size: 1.25rem; font-weight: 600; } .line { margin-top: 0.5rem; }`],
})
export class WriteBusy {
  protected readonly desk = inject(Desk);
  protected readonly writing = inject(Writing);
  readonly doc = input.required<Doc>();
  readonly who = input.required<string>();
  protected readonly name = computed(() => firstName(this.desk.person(this.who()).name));
  protected readonly when = computed(() => since(this.doc().draft!.at));
}
