import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc, StatusId } from './model';
import { Pages } from './pages';
import { STATUSES } from './parts';
import { count } from './words';
import { Writing } from './writing';

/** The last step: what changed, how far the page is, and who hears it. */
@Component({
  selector: 'ox-wiki-publish',
  imports: [Button, Checkbox, Dialog, FormsModule, Select, Textarea],
  template: `
    <p-dialog modal closeAriaLabel="Close" [draggable]="false" [(visible)]="open" [header]="fresh() ? 'Publish the page' : 'Publish your changes'" [style]="{ width: 'min(28rem, 94vw)' }">
      @if (open()) {
        <form id="ox-wiki-publish" class="stack" (submit)="$event.preventDefault(); publish()">
          @if (fresh()) { <p>Everybody who can read {{ space() }} finds it from now on.</p> }
          @else { <div class="field"><label for="publish-note">What did you change?</label><textarea pTextarea id="publish-note" name="note" rows="2" fluid placeholder="Shorter steps, new oven times" [(ngModel)]="note"></textarea></div> }
          <div class="field"><label for="publish-status">How far is it?</label><p-select inputId="publish-status" name="status" fluid appendTo="body" optionLabel="name" optionValue="id" [options]="statuses" [(ngModel)]="status" /></div>
          @if (!fresh() && followers()) { <label class="line"><p-checkbox binary name="tell" [(ngModel)]="tell" /><span>Tell {{ followers() }} who follow{{ one() ? 's' : '' }} this page</span></label> }
        </form>
      }
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Go on writing" (onClick)="open.set(false)" /><p-button type="submit" label="Publish" (onClick)="publish()" /></ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class PublishDialog {
  private readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  private readonly writing = inject(Writing);
  readonly doc = input.required<Doc>();
  readonly open = model(false);
  protected readonly statuses = [...STATUSES];
  protected readonly note = linkedSignal({ source: this.open, computation: () => '' });
  protected readonly tell = linkedSignal({ source: this.open, computation: () => true });
  protected readonly fresh = computed(() => this.doc().state === 'new');
  protected readonly status = linkedSignal<StatusId>(() => (this.fresh() || !this.doc().status || this.doc().status === 'rough' ? 'ready' : this.doc().status!));
  protected readonly space = computed(() => this.pages.space(this.doc().space).name);
  private readonly many = computed(() => Object.entries(this.desk.followed()).filter(([who, pages]) => who !== this.desk.viewer() && pages.includes(this.doc().id) && this.pages.may(this.doc(), 'read', who)).length);
  protected readonly one = computed(() => this.many() === 1);
  protected readonly followers = computed(() => (this.many() ? count(this.many(), 'person', 'people') : ''));

  protected publish(): void {
    const { id } = this.doc();
    this.open.set(false);
    this.writing.publish(id, this.note().trim(), this.tell());
    this.pages.change(id, { status: this.status() });
  }
}
