import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SplitButton } from '@openng/optimus-ui/splitbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxStatusChecks, checksSummary } from 'optimus-ext/status-checks';
import { Code } from './code';
import { Conflicts } from './conflicts';
import { LOOK } from './look';
import type { Change, Topic } from './model';
import { Go } from './parts';
import { type Method, Pulls } from './pulls';
import { Repo } from './repo';
import { Runs } from './runs';
import { closedBy, count } from './text-tools';

const METHODS: Readonly<Record<Method, { readonly label: string; readonly text: string }>> = {
  squash: { label: 'Squash and merge', text: 'All commits go in as one.' },
  merge: { label: 'Merge', text: 'Every commit goes in, with one that ties them together.' },
  rebase: { label: 'Rebase and merge', text: 'Every commit is put on top, one by one.' },
};

/** Whether a pull request can go in, what still has to happen, and what you can do after. */
@Component({
  selector: 'ox-code-host-merge',
  imports: [Button, Conflicts, FormsModule, Go, InputText, OxStatusChecks, SplitButton, Textarea],
  template: `
    @let own = topic();
    @let change = own.change!;
    <section class="box" aria-label="Merge">
      @if (own.state === 'open') {
        @if (checks().length) { <ox-status-checks [checks]="checks()" (onLink)="$event.originalEvent.preventDefault(); repo.go({ tab: 'pulls', topic: own.number, view: 'checks', job: $event.check.id })" /> }
        @if (conflicts().length) { <ox-code-host-conflicts [number]="own.number" [files]="conflicts()" /> }
        @else if (behind()) { <div class="line part"><i class="pi pi-info-circle muted" aria-hidden="true"></i><span class="grow">{{ words(behind(), 'new commit') }} on <code>{{ change.into }}</code> since this began.</span><p-button size="small" severity="secondary" [outlined]="true" label="Update branch" [loading]="busy() === 'update'" (onClick)="update()" /></div> }
        @if (form()) {
          <form class="stack part" (ngSubmit)="merge()" (keydown.escape)="form.set(false)">
            @if (method() !== 'rebase') {
              <div class="field"><label for="merge-title">Message</label><input pInputText id="merge-title" name="title" autocomplete="off" autofocus [ngModel]="message()" (ngModelChange)="message.set($event)" /></div>
              <div class="field"><label for="merge-body">More (optional)</label><textarea pTextarea id="merge-body" name="body" rows="3" [ngModel]="body()" (ngModelChange)="body.set($event)"></textarea></div>
            }
            <div class="line wrap end"><span class="muted small grow">{{ methods[method()].text }}{{ closes() }}</span><p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="form.set(false)" /><p-button type="submit" size="small" label="Confirm" [loading]="busy() === 'merge'" /></div>
          </form>
        } @else {
          <div class="line wrap part">
            <div class="grow">
              @if (blocked().length) { <ul class="small">@for (reason of blocked(); track $index) { <li class="line"><i class="pi pi-minus-circle warn" aria-hidden="true"></i>{{ reason }}</li> }</ul> }
              @else { <span class="line"><i class="pi pi-check-circle good" aria-hidden="true"></i>Ready to go in.</span> }
            </div>
            @if (failed()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-refresh" label="Run failed checks again" (onClick)="again()" /> }
            @if (change.draft) { <p-button size="small" label="Ready for review" (onClick)="pulls.draft(own.number, false)" /> }
            @else { <p-splitbutton size="small" appendTo="body" menuButtonAriaLabel="Another way to merge" [label]="methods[method()].label" [model]="ways" [buttonDisabled]="blocked().length > 0" (onClick)="open()" /> }
          </div>
        }
      } @else {
        <div class="line wrap part">
          <i [class]="own.state === 'merged' ? 'pi pi-check-circle merged' : 'pi pi-times-circle bad'" aria-hidden="true"></i>
          <span class="grow">@if (own.state === 'merged') { Merged as <a class="link" [oxGo]="{ tab: 'code', view: 'commit', sha: change.mergedAs }"><code>{{ change.mergedAs!.slice(0, 7) }}</code></a>. } @else { Closed without merging. } @if (here()) { The branch <code>{{ change.from }}</code> can go. }</span>
          @if (own.state === 'merged') { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-undo" label="Revert" [loading]="busy() === 'revert'" (onClick)="revert()" /> }
          @if (here()) { <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-trash" label="Delete branch" (onClick)="code.deleteBranch(change.from)" /> }
          @else if (gone()) { <p-button size="small" severity="secondary" [outlined]="true" label="Bring the branch back" (onClick)="code.restoreBranch(change.from)" /> }
        </div>
      }
    </section>
  `,
  styles: [
    LOOK,
    `
      :host { display: block; min-width: 0; }
      .part { padding: 0.875rem 1rem; }
      .part + .part, ox-status-checks + *, ox-code-host-conflicts + .part { border-top: 1px solid var(--p-content-border-color); }
      ox-status-checks { display: block; --p-oxstatuschecks-border-color: transparent; }
      ul { display: grid; gap: 0.25rem; }
      .merged { color: var(--p-violet-500); }
    `,
  ],
})
export class PullMerge {
  protected readonly repo = inject(Repo);
  protected readonly code = inject(Code);
  protected readonly pulls = inject(Pulls);
  private readonly runs = inject(Runs);
  readonly topic = input.required<Topic>();
  protected readonly methods = METHODS;
  protected readonly words = count;
  private readonly pull = computed(() => this.topic() as Topic & { readonly change: Change });
  protected readonly checks = computed(() => this.pulls.checks(this.pull()));
  protected readonly blocked = computed(() => this.pulls.blocked(this.pull()));
  protected readonly conflicts = computed(() => this.pulls.conflicts(this.pull()));
  protected readonly behind = computed(() => this.pulls.comparison(this.pull()).behind);
  protected readonly failed = computed(() => checksSummary(this.checks()).status === 'failed');
  protected readonly here = computed(() => this.code.isBranch(this.pull().change.from) && this.pull().change.from !== this.code.main());
  protected readonly gone = computed(() => this.code.gone().some(({ name }) => name === this.pull().change.from));
  protected readonly closes = computed(() => {
    const numbers = closedBy(this.topic().html);
    return numbers.length ? ` It closes ${numbers.map((number) => `#${number}`).join(' and ')}.` : '';
  });

  protected readonly method = signal<Method>('squash');
  protected readonly ways = (Object.keys(METHODS) as Method[]).map((id) => ({ label: METHODS[id].label, command: () => this.method.set(id) }));
  protected readonly form = signal(false);
  protected readonly busy = signal<'merge' | 'update' | 'revert' | null>(null);
  protected readonly message = linkedSignal(() => (this.method() === 'merge' ? `Merge ${this.topic().change!.from} into ${this.topic().change!.into} (#${this.topic().number})` : `${this.topic().title} (#${this.topic().number})`));
  protected readonly body = linkedSignal(() => (this.method() === 'squash' ? this.pulls.comparison(this.pull()).commits.map(({ message }) => `- ${message}`).join('\n') : ''));

  protected open(): void {
    if (!this.blocked().length) this.form.set(true);
  }
  protected async merge(): Promise<void> {
    if (this.busy() || this.blocked().length) return;
    this.busy.set('merge');
    await this.repo.wait(700);
    this.busy.set(null);
    this.form.set(false);
    this.pulls.merge(this.topic().number, this.method(), this.message().trim() || this.topic().title, this.body().trim());
    this.repo.say(`#${this.topic().number} is merged`);
  }
  protected async update(): Promise<void> {
    this.busy.set('update');
    await this.repo.wait();
    this.busy.set(null);
    this.pulls.update(this.topic().number);
  }
  protected async revert(): Promise<void> {
    this.busy.set('revert');
    await this.repo.wait();
    this.busy.set(null);
    this.repo.go({ tab: 'pulls', topic: this.pulls.revert(this.topic().number) });
    this.repo.say('This pull request takes the change back');
  }
  protected again(): void {
    const run = this.pulls.run(this.pull());
    if (run) this.runs.rerun(run.id, true);
  }
}
