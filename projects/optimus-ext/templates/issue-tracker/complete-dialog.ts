import { Component, computed, inject, input, linkedSignal, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { Select } from '@openng/optimus-ui/select';
import { Issues } from './issues';
import { LOOK } from './look';
import type { Sprint } from './model';
import { pointsOf } from './names';
import { NONE } from './options';
import { Project } from './project';
import { Sprints } from './sprints';
import { count } from './words';

/** The end of a sprint: what is finished, and where the rest goes. */
@Component({
  selector: 'ox-tracker-complete',
  imports: [Button, Dialog, FormsModule, Select],
  template: `
    <p-dialog closeAriaLabel="Close" [header]="'Complete ' + sprint().name" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="visible()" (visibleChange)="visible.set($event)">
      <div class="stack">
        <p><span class="strong">{{ words(done().length, 'issue') }}</span> finished, {{ points(done()) }} points.</p>
        @if (rest().length) {
          <p><span class="strong">{{ words(rest().length, 'issue') }}</span> not finished, {{ points(rest()) }} points.</p>
          <div class="field"><label for="tracker-rest">Where do they go?</label><p-select inputId="tracker-rest" fluid appendTo="body" optionLabel="label" optionValue="value" [options]="places()" [ngModel]="to()" (ngModelChange)="to.set($event)" /></div>
        } @else { <p>Everything is finished.</p> }
      </div>
      <ng-template #footer>
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="visible.set(false)" />
        <p-button label="Complete sprint" (onClick)="complete()" />
      </ng-template>
    </p-dialog>
  `,
  styles: LOOK,
})
export class CompleteDialog {
  private readonly issues = inject(Issues);
  private readonly sprints = inject(Sprints);
  private readonly project = inject(Project);
  readonly sprint = input.required<Sprint>();
  readonly visible = model(false);
  protected readonly words = count;
  protected readonly points = pointsOf;
  private readonly own = computed(() => this.issues.work().filter(({ sprint }) => sprint === this.sprint().id));
  protected readonly done = computed(() => this.own().filter((issue) => this.issues.isDone(issue)));
  protected readonly rest = computed(() => this.own().filter((issue) => !this.issues.isDone(issue)));
  protected readonly places = computed(() => [...this.sprints.open().filter(({ id }) => id !== this.sprint().id).map(({ id, name }) => ({ value: id, label: name })), { value: NONE, label: 'The backlog' }]);
  protected readonly to = linkedSignal(() => this.places()[0].value);

  protected complete(): void {
    const sprint = this.sprint();
    const [planned, finished] = [pointsOf(this.own()), pointsOf(this.done())];
    this.visible.set(false);
    this.issues.change(this.rest().map(({ key }) => key), { sprint: this.to() === NONE ? null : this.to() });
    this.sprints.save({ ...sprint, state: 'closed', planned, finished });
    this.project.say(`${sprint.name} is complete: ${finished} of ${planned} points`, { label: 'See the report', run: () => this.project.show('reports') });
  }
}
