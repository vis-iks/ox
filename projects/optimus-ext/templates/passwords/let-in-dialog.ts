import { Component, computed, inject } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { DIALOG } from './dialog';
import { LOOK } from './look';
import { Sharing } from './sharing';
import { firstName } from './words';

/** The last step before somebody can open what you share: are the words on their screen the same? */
@Component({
  selector: 'ox-passwords-let-in',
  imports: [Button, DIALOG],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Let ' + first() + ' in'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(26rem, calc(100vw - 2rem))' }" [visible]="!!member()" (visibleChange)="sharing.form.set(null)">
      @if (member(); as own) {
        <div class="stack">
          <p>Call {{ first() }}, or look at their screen. Do they see these four words?</p>
          <ul class="words" [attr.aria-label]="'The words of ' + own.name">@for (word of own.words.split(' '); track $index) { <li>{{ word }}</li> }</ul>
          <p class="muted small">The words come from their key. Other words mean that somebody else is answering for them.</p>
        </div>
      }
      <ng-template #footer><p-button severity="danger" [text]="true" label="They are different" (onClick)="refuse()" /><p-button label="They are the same" (onClick)="letIn()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `.words { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; } .words li { padding: 0.75rem; border-radius: var(--p-content-border-radius); background: var(--p-content-hover-background); font-weight: 600; text-align: center; }`],
})
export class LetInDialog {
  protected readonly sharing = inject(Sharing);
  private readonly form = computed(() => this.sharing.formOf('letIn'));
  protected readonly member = computed(() => this.sharing.circle(this.form()?.circle)?.members.find(({ id }) => id === this.form()!.id));
  protected readonly first = computed(() => firstName(this.member()?.name ?? ''));

  protected letIn(): void {
    this.sharing.letIn(this.form()!.circle, this.member()!);
    this.sharing.form.set(null);
  }
  protected refuse(): void {
    this.sharing.remove(this.form()!.circle, this.member()!);
    this.sharing.form.set(null);
  }
}
