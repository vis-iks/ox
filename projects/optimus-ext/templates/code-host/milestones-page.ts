import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { DatePicker } from '@openng/optimus-ui/datepicker';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { LOOK } from './look';
import type { Milestone } from './model';
import { Go } from './parts';
import { Repo } from './repo';
import { shortDate } from './text-tools';
import { Topics } from './topics';

/** What is planned for when, and how far it is. */
@Component({
  selector: 'ox-code-host-milestones',
  imports: [Button, DatePicker, Dialog, FormsModule, Go, InputText, OxEmptyState, ProgressBar, SelectButton, Textarea],
  template: `
    <div class="line wrap">
      <h2 class="grow">Milestones</h2>
      <p-selectbutton size="small" ariaLabel="Which milestones" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="[{ label: 'Open', value: false }, { label: 'Closed', value: true }]" [ngModel]="closed()" (ngModelChange)="closed.set($event)" />
      <p-button icon="pi pi-plus" label="New milestone" (onClick)="edit()" />
    </div>
    <ul class="box rows">
      @for (item of shown(); track item.own.id) {
        <li>
          <div class="grow what">
            <a class="link strong" [oxGo]="{ tab: 'issues', section: 'milestone:' + item.own.id }">{{ item.own.title }}</a>
            <span class="small" [class.bad]="item.late" [class.muted]="!item.late">{{ item.when }}</span>
            <span class="muted small">{{ item.own.text }}</span>
          </div>
          <div class="how">
            <p-progressbar [value]="item.part" [showValue]="false" [attr.aria-label]="'Progress of ' + item.own.title" />
            <span class="muted small">{{ item.part }}% done · {{ item.open }} open · {{ item.done }} closed</span>
          </div>
          <span class="line buttons">
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-pencil" [ariaLabel]="'Change ' + item.own.title" title="Change" (onClick)="edit(item.own)" />
            <p-button size="small" severity="secondary" [text]="true" [icon]="item.own.closed ? 'pi pi-refresh' : 'pi pi-check-circle'" [ariaLabel]="(item.own.closed ? 'Open again: ' : 'Close ') + item.own.title" [title]="item.own.closed ? 'Open again' : 'Close'" (onClick)="close(item.own)" />
            <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" [ariaLabel]="'Delete ' + item.own.title" title="Delete" (onClick)="topics.removeMilestone(item.own)" />
          </span>
        </li>
      } @empty { <li><ox-empty-state class="grow" icon="pi pi-flag" title="No milestones here" text="A milestone is a day with the issues that should be done by then." actionLabel="New milestone" (onAction)="edit()" /></li> }
    </ul>
    <p-dialog closeAriaLabel="Close" [header]="id() ? 'Change milestone' : 'New milestone'" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(28rem, calc(100vw - 2rem))' }" [visible]="asking()" (visibleChange)="asking.set($event)">
      <form class="stack" (ngSubmit)="save()">
        <div class="field"><label for="milestone-title">Title</label><input pInputText id="milestone-title" name="title" autocomplete="off" autofocus [ngModel]="title()" (ngModelChange)="title.set($event)" /></div>
        <div class="field"><label for="milestone-due">Ready by (optional)</label><p-datepicker inputId="milestone-due" name="due" appendTo="body" dateFormat="d M yy" [showIcon]="true" [showButtonBar]="true" [ngModel]="due()" (ngModelChange)="due.set($event)" /></div>
        <div class="field"><label for="milestone-text">What it is about</label><textarea pTextarea id="milestone-text" name="text" rows="3" [ngModel]="text()" (ngModelChange)="text.set($event)"></textarea></div>
        <div class="line end"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="asking.set(false)" /><p-button type="submit" [label]="id() ? 'Save' : 'Create'" [disabled]="!title().trim()" /></div>
      </form>
    </p-dialog>
  `,
  styles: [
    LOOK,
    `
      :host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.25rem; }
      .rows > li { gap: 1.5rem; padding-block: 1rem; }
      .what, .how { display: grid; gap: 0.25rem; }
      .what a { justify-self: start; }
      .how { width: 18rem; gap: 0.5rem; }
      .buttons { gap: 0; }
      p-progressbar { --p-progressbar-height: 0.5rem; }
      @media (max-width: 48rem) { .rows > li { flex-wrap: wrap; gap: 0.75rem; } .what { flex-basis: 100%; } .how { flex: 1; width: auto; } }
    `,
  ],
})
export class MilestonesPage {
  protected readonly repo = inject(Repo);
  protected readonly topics = inject(Topics);
  protected readonly closed = signal(false);
  protected readonly asking = signal(false);
  protected readonly id = signal<string | undefined>(undefined);
  protected readonly title = signal('');
  protected readonly text = signal('');
  protected readonly due = signal<Date | null>(null);
  protected readonly shown = computed(() =>
    this.topics
      .milestones()
      .filter((own) => own.closed === this.closed())
      .map((own) => {
        const all = this.topics.all().filter((topic) => topic.milestone === own.id);
        const open = all.filter((topic) => topic.state === 'open').length;
        const days = own.due ? Math.ceil((Date.parse(own.due) - Date.now()) / 86_400_000) : null;
        const late = !own.closed && days !== null && days < 0;
        const when = days === null ? 'No date' : `${shortDate(own.due!)}${own.closed ? '' : late ? `, ${-days} days late` : days === 0 ? ', today' : `, ${days} days to go`}`;
        return { own, open, done: all.length - open, part: all.length ? Math.round(((all.length - open) / all.length) * 100) : 0, late, when };
      }),
  );

  protected edit(own?: Milestone): void {
    this.id.set(own?.id);
    this.title.set(own?.title ?? '');
    this.text.set(own?.text ?? '');
    this.due.set(own?.due ? new Date(own.due) : null);
    this.asking.set(true);
  }
  protected save(): void {
    if (!this.title().trim()) return;
    const [id, due] = [this.id(), this.due()];
    this.topics.saveMilestone({ id, title: this.title().trim(), text: this.text().trim(), due: due ? new Date(due.getTime() - due.getTimezoneOffset() * 60_000).toISOString().slice(0, 10) : null, closed: this.topics.milestones().find((own) => own.id === id)?.closed ?? false });
    this.asking.set(false);
    this.repo.say(id ? 'The milestone is changed' : 'The milestone is there');
  }
  protected close(own: Milestone): void {
    const set = (closed: boolean) => this.topics.saveMilestone({ ...own, closed });
    set(!own.closed);
    this.repo.say(`${own.title} is ${own.closed ? 'open again' : 'closed'}`, () => set(own.closed));
  }
}
