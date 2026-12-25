import { Component, computed, inject, linkedSignal, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { HUES } from './community-settings';
import { Mark } from './parts';
import { Feed } from './store';

const SIZE = { width: '28rem' };
const NARROW = { '48rem': 'calc(100vw - 2rem)' };
const FORM = `
  form { display: grid; gap: 0.625rem; }
  label, .label { font-weight: 500; }
  .choice { display: flex; align-items: center; gap: 0.75rem; padding: 0.25rem 0; font-weight: 400; cursor: pointer; }
  .choice > span { display: grid; }
  .muted { margin: 0; color: var(--p-text-muted-color); font-size: 0.875rem; }
  .acts { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 0.5rem; }
  .start { margin-inline-end: auto; }
`;

/** Asks why you report something, or why you remove it as a moderator. */
@Component({
  selector: 'ox-community-feed-ask',
  imports: [Button, Dialog, FormsModule, InputText, RadioButton],
  template: `
    <p-dialog closeAriaLabel="Close" [visible]="!!feed.asking()" (visibleChange)="$event || feed.asking.set(null)" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [header]="removing() ? 'Why do you remove it?' : 'What is wrong with it?'" [style]="size" [breakpoints]="narrow">
      <form (ngSubmit)="done()">
        <p class="muted">{{ removing() ? 'The writer gets the reason you pick.' : 'The writer does not see who reported it.' }}</p>
        @for (own of reasons(); track own) { <label class="choice"><p-radiobutton name="reason" [value]="own" [ngModel]="reason()" (ngModelChange)="reason.set($event)" /><span>{{ own }}</span></label> }
        @if (removing()) { <label for="feed-note">Something to add</label><input pInputText id="feed-note" name="note" autocomplete="off" placeholder="You can post it again on Friday" [ngModel]="note()" (ngModelChange)="note.set($event)" /> }
        <div class="acts"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="feed.asking.set(null)" /><p-button type="submit" severity="danger" [label]="removing() ? 'Remove' : 'Report'" [disabled]="!reason()" /></div>
      </form>
    </p-dialog>
  `,
  styles: FORM,
})
export class AskDialog {
  protected readonly feed = inject(Feed);
  protected readonly size = SIZE;
  protected readonly narrow = NARROW;
  protected readonly removing = computed(() => this.feed.asking()?.what === 'remove');
  protected readonly reasons = computed(() => {
    const post = this.feed.post(this.feed.asking()?.post ?? '');
    return [...(this.feed.community(post?.community ?? '')?.rules.map((rule) => `It breaks a rule: ${rule.title}`) ?? []), 'It is not kind', 'It is an advertisement', 'It is not true'];
  });
  protected readonly reason = linkedSignal<unknown, string | null>({ source: this.feed.asking, computation: () => null });
  protected readonly note = linkedSignal<unknown, string>({ source: this.feed.asking, computation: () => '' });

  protected done(): void {
    const asking = this.feed.asking()!;
    const reason = this.reason()!;
    this.feed.asking.set(null);
    if (asking.what === 'report') this.feed.report(asking, reason);
    else this.feed.judge(asking, this.note().trim() ? `${reason}. ${this.note().trim()}` : reason);
  }
}

/** Makes a community, and takes you there. */
@Component({
  selector: 'ox-community-feed-new-community',
  imports: [Button, Dialog, FormsModule, InputText, Textarea, ToggleSwitch],
  template: `
    <p-dialog closeAriaLabel="Close" [(visible)]="visible" [modal]="true" [draggable]="false" [resizable]="false" header="New community" [style]="size" [breakpoints]="narrow">
      <form (ngSubmit)="done()">
        <label for="community-name">Name</label>
        <input pInputText id="community-name" name="name" autocomplete="off" maxlength="32" placeholder="Paper planes" [invalid]="taken()" [ngModel]="name()" (ngModelChange)="name.set($event)" />
        @if (taken()) { <p class="muted" role="alert">There is one with this name already.</p> }
        <label for="community-text">What it is about</label>
        <textarea pTextarea id="community-text" name="about" rows="2" maxlength="160" [ngModel]="about()" (ngModelChange)="about.set($event)"></textarea>
        <span class="label" id="new-hue">Colour</span>
        <div class="hues" role="radiogroup" aria-labelledby="new-hue">@for (own of hues; track own; let i = $index) { <button type="button" role="radio" [attr.aria-checked]="hue() === own" [attr.aria-label]="'Colour ' + (i + 1)" [style.background]="'hsl(' + own + ' 65% 55%)'" (click)="hue.set(own)"></button> }</div>
        <label class="choice"><p-toggleswitch name="closed" [ngModel]="closed()" (ngModelChange)="closed.set($event)" /> Only members can post</label>
        <div class="acts"><p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="visible.set(false)" /><p-button type="submit" label="Create" [disabled]="name().trim().length < 3 || taken()" /></div>
      </form>
    </p-dialog>
  `,
  styles: [FORM, `.hues { display: flex; flex-wrap: wrap; gap: 0.5rem; } .hues button { width: 1.75rem; height: 1.75rem; padding: 0; border: 0; border-radius: 50%; cursor: pointer; } .hues button[aria-checked='true'] { outline: 2px solid var(--p-text-color); outline-offset: 2px; } .hues button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }`],
})
export class NewCommunity {
  private readonly feed = inject(Feed);
  readonly visible = model(false);
  protected readonly size = SIZE;
  protected readonly narrow = NARROW;
  protected readonly hues = HUES;
  protected readonly name = signal('');
  protected readonly about = signal('');
  protected readonly hue = signal(205);
  protected readonly closed = signal(false);
  protected readonly taken = computed(() => this.feed.communities().some((own) => own.name.toLowerCase() === this.name().trim().toLowerCase()));

  protected done(): void {
    if (this.name().trim().length < 3 || this.taken()) return;
    const id = this.feed.create(this.name().trim(), this.about().trim(), this.hue(), this.closed());
    this.visible.set(false);
    this.name.set('');
    this.about.set('');
    this.feed.go({ page: 'community', id, part: 'settings' });
  }
}

/** Makes or changes a feed out of the communities you pick. */
@Component({
  selector: 'ox-community-feed-custom',
  imports: [Button, Checkbox, Dialog, FormsModule, InputText, Mark],
  template: `
    <p-dialog closeAriaLabel="Close" [visible]="id() !== null" (visibleChange)="$event || id.set(null)" [modal]="true" [draggable]="false" [resizable]="false" [header]="own() ? 'Edit feed' : 'New feed'" [style]="size" [breakpoints]="narrow">
      <form (ngSubmit)="done()">
        <label for="feed-name">Name</label>
        <input pInputText id="feed-name" name="name" autocomplete="off" maxlength="24" placeholder="Outside" [ngModel]="name()" (ngModelChange)="name.set($event)" />
        <span class="label">Posts from</span>
        <div>@for (community of feed.communities(); track community.id) { <label class="choice"><p-checkbox [name]="community.id" [binary]="true" [ngModel]="picked().includes(community.id)" (ngModelChange)="pick(community.id)" /><ox-community-feed-mark [id]="community.id" />{{ community.name }}</label> }</div>
        <div class="acts">
          @if (own()) { <p-button class="start" type="button" severity="danger" [text]="true" label="Delete" (onClick)="drop()" /> }
          <p-button type="button" severity="secondary" [text]="true" label="Cancel" (onClick)="id.set(null)" /><p-button type="submit" [label]="own() ? 'Save' : 'Create'" [disabled]="!name().trim() || !picked().length" />
        </div>
      </form>
    </p-dialog>
  `,
  styles: FORM,
})
export class CustomFeedDialog {
  protected readonly feed = inject(Feed);
  /** The feed to change, `new`, or `null` when it is closed. */
  readonly id = model<string | null>(null);
  protected readonly size = SIZE;
  protected readonly narrow = NARROW;
  protected readonly own = computed(() => this.feed.customFeeds().find((own) => own.id === this.id()) ?? null);
  protected readonly name = linkedSignal(() => (this.id() ? this.own()?.name ?? '' : ''));
  protected readonly picked = linkedSignal<readonly string[]>(() => (this.id() ? this.own()?.communities ?? [] : []));

  protected pick(id: string): void {
    this.picked.update((ids) => (ids.includes(id) ? ids.filter((own) => own !== id) : [...ids, id]));
  }

  protected done(): void {
    if (!this.name().trim() || !this.picked().length) return;
    const id = this.own()?.id ?? `feed-${Date.now()}`;
    this.feed.keepFeed({ id, name: this.name().trim(), communities: this.picked() });
    this.id.set(null);
    this.feed.go({ page: 'feed', id });
  }

  protected drop(): void {
    const id = this.id()!;
    this.id.set(null);
    this.feed.dropFeed(id);
  }
}
