import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { OxDiff } from 'optimus-ext/diff';
import { OxPagerStepper } from 'optimus-ext/pager-stepper';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { DAY, HOUR, type Post, type Topic } from './model';
import type { Ask } from './post';
import { Forum } from './store';

const REASONS = [
  { id: 'It is off topic', text: 'It has nothing to do with this topic.' },
  { id: 'It is not kind', text: 'It hurts or insults somebody.' },
  { id: 'It is an advertisement', text: 'It is only there to sell something.' },
  { id: 'Something else', text: 'A moderator should have a look.' },
];

/** Tomorrow morning, and the like: when a bookmark asks for attention. */
function moments(now = new Date()): readonly { readonly label: string; readonly at: number | null }[] {
  const morning = (days: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 9).getTime();
  return [{ label: 'No reminder', at: null }, { label: 'In two hours', at: now.getTime() + 2 * HOUR }, { label: 'Tomorrow at nine', at: morning(1) }, { label: 'In a week', at: morning(7) }, { label: 'In a month', at: now.getTime() + 30 * DAY }];
}

/** What a post asks before it does something: why you flag it, what the bookmark says, and what it said before. */
@Component({
  selector: 'ox-forum-post-dialog',
  imports: [Button, Dialog, FormsModule, InputText, OxDiff, OxPagerStepper, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" [visible]="!!ask()" (visibleChange)="$event || onClose.emit()" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [header]="title()" [style]="{ width: ask() === 'history' ? '44rem' : '28rem' }" [breakpoints]="{ '48rem': 'calc(100vw - 2rem)' }">
      @switch (ask()) {
        @case ('flag') {
          <form (ngSubmit)="flag()">
            <p class="muted">The writer does not see who flagged it.</p>
            @for (own of reasons; track own.id) {
              <label class="choice"><p-radiobutton name="reason" [value]="own.id" [ngModel]="reason()" (ngModelChange)="reason.set($event)" /><span><strong>{{ own.id }}</strong><span class="muted">{{ own.text }}</span></span></label>
            }
            <div class="acts"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="onClose.emit()" /><p-button type="submit" severity="danger" label="Flag this post" [disabled]="!reason()" /></div>
          </form>
        }
        @case ('bookmark') {
          <form (ngSubmit)="keep()">
            <label for="forum-note">What is it for?</label>
            <input pInputText id="forum-note" name="note" autocomplete="off" placeholder="Try this on Saturday" [ngModel]="note()" (ngModelChange)="note.set($event)" />
            <span class="label" id="forum-remind">Remind me</span>
            <div role="radiogroup" aria-labelledby="forum-remind">
              @for (own of moments; track own.label) {
                <label class="choice"><p-radiobutton name="remind" [value]="own.at" [ngModel]="remind()" (ngModelChange)="remind.set($event)" /><span>{{ own.label }}</span></label>
              }
            </div>
            <div class="acts">
              @if (post()?.bookmark) { <p-button type="button" class="start" severity="danger" [text]="true" label="Remove" (onClick)="drop()" /> }
              <p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="onClose.emit()" /><p-button type="submit" label="Save" />
            </div>
          </form>
        }
        @case ('history') {
          <div class="steps"><ox-pager-stepper label="Changes" [index]="at()" [total]="versions().length - 1" (onChange)="at.set($event)" /><span class="muted">{{ when() }}</span></div>
          <ox-diff wrap [showBar]="false" [oldText]="plain(at())" [newText]="plain(at() + 1)" oldLabel="Before" newLabel="After" ariaLabel="What changed" />
        }
      }
    </p-dialog>
  `,
  styles: `
    form { display: grid; gap: 0.75rem; }
    .muted { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
    form > label, .label { font-weight: 500; }
    .choice { display: flex; align-items: flex-start; gap: 0.75rem; padding: 0.375rem 0; font-weight: 400; cursor: pointer; }
    .choice > span { display: grid; }
    .choice strong { font-weight: 500; }
    .acts { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
    .start { margin-inline-end: auto; }
    ox-diff ::ng-deep * { font-family: inherit; }
    .steps { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.75rem; }
  `,
})
export class PostDialog {
  private readonly forum = inject(Forum);
  readonly topic = input.required<Topic>();
  readonly post = input.required<Post | null>();
  readonly ask = input.required<Ask | null>();
  readonly onClose = output<void>();
  protected readonly reasons = REASONS;
  protected readonly moments = moments();
  protected readonly reason = linkedSignal<unknown, string | null>({ source: this.post, computation: () => null });
  protected readonly note = linkedSignal(() => this.post()?.bookmark?.note ?? '');
  protected readonly remind = linkedSignal(() => this.moments.find((own) => own.at === this.post()?.bookmark?.remind)?.at ?? null);
  protected readonly versions = computed(() => [...(this.post()?.revisions?.map((own) => own.html) ?? []), this.post()?.html ?? '']);
  /** Which change is shown, the last one first. */
  protected readonly at = linkedSignal(() => Math.max(0, this.versions().length - 2));
  protected readonly title = computed(() => ({ flag: 'What is wrong with this post?', bookmark: 'Bookmark', history: 'What changed' })[this.ask() ?? 'flag']);
  protected readonly when = computed(() => {
    const own = this.post()?.revisions?.[this.at()];
    return own ? `${own.by}, ${new Date(own.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}` : '';
  });

  protected plain(index: number): string {
    return richTextToPlain(this.versions()[index] ?? '');
  }

  protected flag(): void {
    this.forum.flag(this.topic().id, this.post()!.id, this.reason()!);
    this.onClose.emit();
  }

  protected keep(): void {
    const remind = this.remind();
    this.forum.bookmark(this.topic().id, this.post()!.id, { note: this.note().trim(), remind });
    this.forum.say(remind ? `Bookmarked. You hear about it on ${new Date(remind).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.` : 'Bookmarked.');
    this.onClose.emit();
  }

  protected drop(): void {
    this.forum.bookmark(this.topic().id, this.post()!.id, undefined);
    this.onClose.emit();
  }
}
