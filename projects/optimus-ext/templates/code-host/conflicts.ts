import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxDiff } from 'optimus-ext/diff';
import { Code } from './code';
import { LOOK } from './look';
import { Pulls } from './pulls';
import { Repo } from './repo';
import { Topics } from './topics';

/** Files that both branches changed on the same lines: compare them, and pick per file whose version stays. */
@Component({
  selector: 'ox-code-host-conflicts',
  imports: [Button, FormsModule, OxDiff, SelectButton],
  template: `
    <div class="line wrap part">
      <i class="pi pi-exclamation-triangle warn" aria-hidden="true"></i>
      <span class="grow"><span class="strong">Both branches changed the same lines.</span>&ngsp;<span class="muted small">{{ files().join(', ') }}</span></span>
      <p-button size="small" severity="secondary" [outlined]="true" [label]="open() ? 'Hide' : 'Resolve'" (onClick)="open.set(!open())" />
    </div>
    @if (open()) {
      <div class="stack part">
        @for (file of sides(); track file.path) {
          <section class="box">
            <header class="wrap"><code class="grow">{{ file.path }}</code><p-selectbutton size="small" [ariaLabel]="'Which version of ' + file.path" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="options()" [ngModel]="keep()[file.path]" (ngModelChange)="pick(file.path, $event)" /></header>
            <ox-diff flush [showBar]="false" [oldText]="file.theirs" [newText]="file.ours" [oldLabel]="into()" [newLabel]="from()" [ariaLabel]="'The two versions of ' + file.path" />
          </section>
        }
        <div class="line end"><span class="muted small grow">Red is on <code>{{ into() }}</code>, green on <code>{{ from() }}</code>.</span><p-button size="small" label="Commit this" [disabled]="!ready()" [loading]="busy()" (onClick)="save()" /></div>
      </div>
    }
  `,
  styles: [LOOK, `:host { display: block; } .part { padding: 0.875rem 1rem; } .part + .part { padding-top: 0; }`],
})
export class Conflicts {
  private readonly pulls = inject(Pulls);
  private readonly topics = inject(Topics);
  private readonly code = inject(Code);
  private readonly repo = inject(Repo);
  readonly number = input.required<number>();
  readonly files = input.required<readonly string[]>();
  protected readonly open = signal(false);
  protected readonly busy = signal(false);
  protected readonly keep = signal<Readonly<Record<string, 'ours' | 'theirs'>>>({});
  private readonly change = computed(() => this.topics.get(this.number())!.change!);
  protected readonly from = computed(() => this.change().from);
  protected readonly into = computed(() => this.change().into);
  protected readonly options = computed(() => [{ label: `Keep ${this.from()}`, value: 'ours' }, { label: `Keep ${this.into()}`, value: 'theirs' }]);
  protected readonly sides = computed(() => this.files().map((path) => ({ path, ours: this.code.filesOf(this.from()).get(path) ?? '', theirs: this.code.filesOf(this.into()).get(path) ?? '' })));
  protected readonly ready = computed(() => this.files().every((path) => path in this.keep()));

  protected pick(path: string, side: 'ours' | 'theirs'): void {
    this.keep.update((all) => ({ ...all, [path]: side }));
  }
  protected async save(): Promise<void> {
    this.busy.set(true);
    await this.repo.wait();
    this.busy.set(false);
    this.pulls.update(this.number(), this.keep());
    this.repo.say('The branches fit together again, the checks run');
  }
}
