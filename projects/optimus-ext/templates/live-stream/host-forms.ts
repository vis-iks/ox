import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { AutoComplete } from '@openng/optimus-ui/autocomplete';
import { Select } from '@openng/optimus-ui/select';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Textarea } from '@openng/optimus-ui/textarea';
import { Broadcast } from './broadcast';
import { Channels } from './channels';
import { LANGUAGES } from './data';
import { FORM_STYLES } from './form-styles';
import { ME } from './model';
import { Count, Face, Tool } from './parts';
import { Points } from './points';
import { View } from './view';

const TIMES = [{ value: 60, label: '1 minute' }, { value: 120, label: '2 minutes' }, { value: 300, label: '5 minutes' }];

/** Asks the chat something: a poll, or as `predict` a prediction with two outcomes. */
@Component({
  selector: 'ox-live-stream-ask',
  imports: [ButtonModule, FormsModule, InputText, SelectButton, Tool],
  template: `
    <form (ngSubmit)="save()">
      <div class="field"><label for="ask-question">{{ predict() ? 'What will happen?' : 'Question' }}</label><input pInputText id="ask-question" data-first name="question" autocomplete="off" maxlength="80" [placeholder]="predict() ? 'Does it survive the kiln?' : 'What do I make next?'" [ngModel]="question()" (ngModelChange)="question.set($event)" /></div>
      <div class="field">
        <span class="label">{{ predict() ? 'The two outcomes' : 'Answers' }}</span>
        @for (option of options(); track $index) {
          <div class="option"><input pInputText [name]="'option' + $index" autocomplete="off" maxlength="40" [attr.aria-label]="'Answer ' + ($index + 1)" [ngModel]="option" (ngModelChange)="change($index, $event)" />@if (options().length > 2) { <ox-live-stream-tool icon="pi pi-times" label="Take away" (click)="take($index)" /> }</div>
        }
        @if (!predict() && options().length < 5) { <p-button class="add" size="small" [text]="true" icon="pi pi-plus" label="One more" (onClick)="options.set([...options(), ''])" /> }
      </div>
      <div class="field"><span class="label">How long</span><p-selectbutton name="seconds" ariaLabel="How long" optionLabel="label" optionValue="value" [allowEmpty]="false" [options]="times" [ngModel]="seconds()" (ngModelChange)="seconds.set($event)" /></div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Start" [disabled]="!ready()" /></div>
    </form>
  `,
  styles: `${FORM_STYLES} .option { display: flex; align-items: center; gap: 0.25rem; } .option input { flex: 1; min-width: 0; } .add { justify-self: start; }`,
})
export class AskForm {
  private readonly points = inject(Points);
  private readonly view = inject(View);
  readonly channelId = input.required<string>();
  readonly predict = input(false);
  readonly done = output<void>();
  protected readonly times = [...TIMES];
  protected readonly question = signal('');
  protected readonly options = signal<readonly string[]>(['', '']);
  protected readonly seconds = signal(120);
  protected readonly ready = computed(() => Boolean(this.question().trim()) && new Set(this.filled()).size >= 2);
  private readonly filled = computed(() => this.options().map((option) => option.trim()).filter(Boolean));

  protected change(at: number, value: string): void {
    this.options.update((all) => all.map((option, i) => (i === at ? value : option)));
  }

  protected take(at: number): void {
    this.options.update((all) => all.filter((_, i) => i !== at));
  }

  protected save(): void {
    if (!this.ready()) return;
    const options = [...new Set(this.filled())];
    if (this.predict()) this.points.predict(this.channelId(), this.question().trim(), options, this.seconds());
    else this.points.ask(this.channelId(), this.question().trim(), options, this.seconds());
    this.view.say(this.predict() ? 'The prediction is open' : 'The poll runs');
    this.done.emit();
  }
}

/** Title, category, tags, language and the words about your channel. */
@Component({
  selector: 'ox-live-stream-info',
  imports: [AutoComplete, ButtonModule, FormsModule, InputText, Select, Textarea],
  template: `
    <form (ngSubmit)="save()">
      <div class="field"><label for="info-title">Title</label><input pInputText id="info-title" data-first name="title" autocomplete="off" maxlength="120" [ngModel]="title()" (ngModelChange)="title.set($event)" /><span class="hint">{{ 120 - title().length }} letters left</span></div>
      <div class="two">
        <div class="field"><label for="info-category">Category</label><p-select inputId="info-category" name="category" appendTo="body" optionLabel="name" optionValue="id" [filter]="true" [fluid]="true" [options]="categories()" [ngModel]="categoryId()" (ngModelChange)="categoryId.set($event)" /></div>
        <div class="field"><label for="info-language">Language</label><p-select inputId="info-language" name="language" appendTo="body" [fluid]="true" [options]="languages" [ngModel]="language()" (ngModelChange)="language.set($event)" /></div>
      </div>
      <div class="field"><label for="info-tags">Tags</label><p-autocomplete inputId="info-tags" name="tags" appendTo="body" [multiple]="true" [typeahead]="true" [addOnBlur]="true" [fluid]="true" [suggestions]="hints()" (completeMethod)="find($event.query)" [ngModel]="tags()" (ngModelChange)="tags.set($event.slice(0, 5))" /><span class="hint">At most five; people find you with them.</span></div>
      <div class="field"><label for="info-about">About your channel</label><textarea pTextarea id="info-about" name="about" rows="3" maxlength="300" [ngModel]="about()" (ngModelChange)="about.set($event)"></textarea></div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Save" [disabled]="!title().trim()" /></div>
    </form>
  `,
  styles: `${FORM_STYLES} .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; }`,
})
export class InfoForm {
  private readonly channels = inject(Channels);
  private readonly view = inject(View);
  readonly done = output<void>();
  private readonly own = this.channels.of(ME);
  protected readonly title = signal(this.own.title);
  protected readonly categoryId = signal(this.own.categoryId);
  protected readonly language = signal(this.own.language);
  protected readonly tags = signal<string[]>([...this.own.tags]);
  protected readonly about = signal(this.own.about);
  protected readonly categories = computed(() => [...this.channels.categories()]);
  protected readonly languages = LANGUAGES;
  protected readonly hints = signal<string[]>([]);

  protected find(query: string): void {
    const known = this.channels.tags().filter((tag) => tag.toLowerCase().includes(query.toLowerCase()) && !this.tags().includes(tag));
    // Your own word is fine too.
    this.hints.set(known.some((tag) => tag.toLowerCase() === query.toLowerCase()) || !query.trim() ? known : [query.trim(), ...known]);
  }

  protected save(): void {
    if (!this.title().trim()) return;
    this.channels.edit(ME, { title: this.title().trim(), categoryId: this.categoryId(), language: this.language(), tags: this.tags(), about: this.about().trim() });
    this.view.say('Saved');
    this.done.emit();
  }
}

/** Sends everybody who watches you to another channel, and ends your stream. */
@Component({
  selector: 'ox-live-stream-raid',
  imports: [ButtonModule, Count, Face],
  template: `
    <p>Everybody who watches goes with you, and your stream ends.</p>
    <ul>
      @for (channel of channels.live().slice(0, 7); track channel.id) {
        <li><ox-live-stream-face [name]="channel.name" size="2.25rem" /><span class="words"><strong>{{ channel.name }}</strong><span>{{ channel.title }}</span></span><ox-live-stream-count [viewers]="channel.viewers" /><p-button size="small" severity="secondary" label="Go there" [ariaLabel]="'Go to ' + channel.name" (onClick)="go(channel.id)" /></li>
      }
    </ul>
  `,
  styles: `
    p { margin: 0 0 0.75rem; color: var(--p-text-muted-color); }
    ul { display: grid; gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; }
    .words { display: grid; flex: 1; min-width: 0; }
    .words > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .words span { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class RaidForm {
  protected readonly channels = inject(Channels);
  private readonly broadcast = inject(Broadcast);
  private readonly view = inject(View);
  readonly done = output<void>();

  protected go(id: string): void {
    const viewers = this.channels.of(ME).viewers;
    this.broadcast.end();
    this.done.emit();
    this.view.channel(id);
    this.view.say(`You and ${viewers} others are here now`);
  }
}
