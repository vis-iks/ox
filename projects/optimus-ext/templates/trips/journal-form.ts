import { Component, ElementRef, afterNextRender, computed, inject, input, linkedSignal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { OxRichText, OxRichTextToolbar, type RichTextTool } from 'optimus-ext/rich-text';
import { Atlas } from './atlas';
import { Desk } from './desk';
import { Journal } from './journal';
import { LOOK } from './look';
import type { JournalPage, Picture } from './model';
import { PictureView } from './parts';
import { Plan } from './plan';

const TOOLS: readonly RichTextTool[] = ['bold', 'italic', 'link', '|', 'bulletList', 'blockquote'];

/** Writes a page of the journal: a title, the weather, the text, and pictures with a line under them. */
@Component({
  selector: 'ox-trips-journal-form',
  imports: [Button, FormsModule, InputText, OxFileTarget, OxRichText, OxRichTextToolbar, PictureView],
  template: `
    @let own = draft();
    <form class="stack" oxFileTarget #pictures="oxFileTarget" accept="image/*" multiple dropLabel="Drop to add to this day" (onFiles)="attach($event)" (ngSubmit)="save()" (keydown.escape)="$event.stopPropagation(); journal.writing.set(null)">
      <div class="heads">
        <div class="field"><label [for]="'trips-page-title-' + page().day">Title</label><input #title pInputText [id]="'trips-page-title-' + page().day" name="title" autocomplete="off" placeholder="What you will call this day later" [ngModel]="own.title" (ngModelChange)="set({ title: $event })" /></div>
        <div class="field"><label [for]="'trips-page-weather-' + page().day">Weather</label><input pInputText [id]="'trips-page-weather-' + page().day" name="weather" autocomplete="off" placeholder="19°, clear" [ngModel]="own.weather ?? ''" (ngModelChange)="set({ weather: $event })" /></div>
      </div>
      <ox-rich-text ariaLabel="What happened" placeholder="What happened, what you ate, whom you met" [ngModel]="own.text" [ngModelOptions]="{ standalone: true }" (ngModelChange)="set({ text: $event ?? '' })" (onSubmit)="save()"><ox-rich-text-toolbar [tools]="tools" /></ox-rich-text>
      @if (own.pictures.length) {
        <ul>
          @for (picture of own.pictures; track picture.id) {
            <li><ox-trips-picture [of]="picture.src" /><input pInputText pSize="small" autocomplete="off" placeholder="What is on it?" [name]="'caption-' + picture.id" [attr.aria-label]="'Line under picture ' + ($index + 1)" [ngModel]="picture.caption" (ngModelChange)="caption(picture.id, $event)" /><p-button class="away" size="small" severity="secondary" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take picture ' + ($index + 1) + ' out'" title="Take it out" (onClick)="drop(picture.id)" /></li>
          }
        </ul>
      }
      <div class="line wrap">
        <p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-image" label="Add pictures" (onClick)="pictures.choose()" />
        @for (hint of hints(); track hint.name) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" [label]="hint.name" (onClick)="add(hint.picture, hint.name)" /> }
        <span class="grow"></span>
        <p-button size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="journal.writing.set(null)" /><p-button type="submit" size="small" label="Save" />
      </div>
    </form>
  `,
  styles: [LOOK, `
    :host { display: block; --p-oxrichtext-field-min-height: 7rem; }
    .heads { display: grid; grid-template-columns: minmax(0, 1fr) 11rem; gap: 1rem; }
    ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr)); gap: 0.75rem; }
    li { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.375rem; }
    li ox-trips-picture { height: 7rem; border-radius: var(--p-content-border-radius); }
    .away { position: absolute; inset: 0.375rem 0.375rem auto auto; }
    @media (max-width: 40rem) { .heads { grid-template-columns: minmax(0, 1fr); } }
  `],
})
export class JournalForm {
  private readonly atlas = inject(Atlas);
  private readonly desk = inject(Desk);
  protected readonly journal = inject(Journal);
  private readonly plan = inject(Plan);
  readonly page = input.required<JournalPage>();
  private readonly title = viewChild.required<ElementRef<HTMLInputElement>>('title');
  protected readonly tools = TOOLS;
  protected readonly draft = linkedSignal(() => this.page());
  /** Pictures of where you were that day, to begin with. */
  protected readonly hints = computed(() => {
    const has = new Set(this.draft().pictures.map(({ caption }) => caption));
    return this.plan.of(this.page().trip).filter(({ where, booking }) => where === this.page().day && !booking).flatMap(({ place }) => this.atlas.place(place) ?? []).filter(({ name }) => !has.has(name)).slice(0, 3);
  });

  constructor() {
    afterNextRender(() => this.title().nativeElement.focus({ preventScroll: true }));
  }

  protected set(patch: Partial<JournalPage>): void {
    this.draft.update((all) => ({ ...all, ...patch }));
  }
  protected add(src: Picture, caption = ''): void {
    this.set({ pictures: [...this.draft().pictures, { id: this.desk.id('picture'), src, caption }] });
  }
  protected caption(id: string, caption: string): void {
    this.set({ pictures: this.draft().pictures.map((own) => (own.id === id ? { ...own, caption } : own)) });
  }
  protected drop(id: string): void {
    this.set({ pictures: this.draft().pictures.filter((own) => own.id !== id) });
  }
  /** Your own pictures stay in the browser here; your upload goes in this place. */
  protected attach(files: readonly File[]): void {
    for (const file of files) this.add(URL.createObjectURL(file), file.name.replace(/\.\w+$/, ''));
  }
  protected save(): void {
    this.journal.save({ ...this.draft(), title: this.draft().title.trim(), by: this.page().by || this.desk.viewer() });
    this.journal.writing.set(null);
    this.desk.say('The page is saved');
  }
}
