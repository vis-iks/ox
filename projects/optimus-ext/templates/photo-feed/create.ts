import { Component, computed, inject, linkedSignal, resource, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AutoComplete, type AutoCompleteCompleteEvent } from '@openng/optimus-ui/autocomplete';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { type ImageCropRect, OxImageCropper } from 'optimus-ext/image-cropper';
import { OxItemPicker } from 'optimus-ext/item-picker';
import { OxRichText } from 'optimus-ext/rich-text';
import { FILTERS, SAMPLES } from './data';
import { PhotoStore } from './store';
import type { Picture } from './types';

/** A picture on its way: which part of it, how it looks, and what it shows. */
interface Draft {
  readonly src: string;
  readonly alt: string;
  readonly filter: string;
  readonly rect?: ImageCropRect;
}
const RATIOS = [{ id: 1, label: 'Square' }, { id: 4 / 5, label: 'Portrait' }, { id: 16 / 9, label: 'Wide' }];

/** A new post or story: choose, cut and colour, then the words. */
@Component({
  selector: 'ox-photo-create',
  imports: [AutoComplete, Button, Dialog, FormsModule, InputText, OxImageCropper, OxItemPicker, OxRichText, SelectButton, ToggleSwitch],
  template: `
    <p-dialog [header]="store.creating() === 'story' ? 'Add to your story' : 'New post'" [modal]="true" [draggable]="false" [style]="{ width: 'min(34rem, calc(100vw - 2rem))' }" [visible]="!!store.creating()" (visibleChange)="store.creating.set(null)" appendTo="body">
      @switch (step()) {
        @case ('choose') {
          <label class="drop" [class.over]="over()" (dragover)="$event.preventDefault(); over.set(true)" (dragleave)="over.set(false)" (drop)="dropped($event)">
            <i class="pi pi-images" aria-hidden="true"></i><strong>Drag photos here, or pick them</strong><span class="muted">{{ story() ? 'One photo' : 'Up to ten in one post' }}</span>
            <input type="file" accept="image/*" aria-label="Photos of your own" [multiple]="!story()" (change)="picked($event)" />
          </label>
          <span class="muted">Or try it with a drawing</span>
          <div class="samples">
            @for (sample of samples; track sample.src) {
              <button type="button" [attr.aria-label]="sample.alt" [attr.aria-pressed]="has(sample)" (click)="toggle(sample)"><img [src]="sample.src" alt="" />@if (has(sample) && !story()) {<b>{{ place(sample) }}</b>}</button>
            }
          </div>
        }
        @case ('edit') {
          @if (now(); as draft) {
            <div class="crop" [style.--filter]="draft.filter || 'none'">
              @for (key of [draft.src + ratio()]; track key) {
                <ox-image-cropper shape="rect" label="Part of the photo" zoomLabel="Zoom" [src]="draft.src" [image]="image.value() ?? null" [aspect]="ratio()" [viewSize]="size()" (onChange)="edit({ rect: $event })" />
              }
            </div>
            @if (!story()) {<p-selectbutton size="small" [options]="ratios" optionLabel="label" optionValue="id" [allowEmpty]="false" [(ngModel)]="ratio" aria-label="Shape" />}
            <div class="filters" role="group" aria-label="Look">
              @for (filter of filters; track filter.name) {
                <button type="button" [attr.aria-pressed]="draft.filter === filter.css" (click)="edit({ filter: filter.css })"><img [src]="draft.src" alt="" [style.filter]="filter.css || null" />{{ filter.name }}</button>
              }
            </div>
            @if (drafts().length > 1) {
              <div class="samples small" role="group" aria-label="Photos in this post">
                @for (own of drafts(); track own.src; let i = $index) {<button type="button" [attr.aria-label]="'Photo ' + (i + 1)" [attr.aria-pressed]="at() === i" (click)="at.set(i)"><img [src]="own.src" alt="" [style.filter]="own.filter || null" /></button>}
              </div>
            }
          }
        }
        @case ('tell') {
          <div class="row"><img class="small-photo" [src]="made()[0]?.src" alt="" [style.filter]="made()[0]?.filter || null" [style.aspect-ratio]="ratio()" />
            <ox-rich-text ariaLabel="Caption" placeholder="Say something about it. People by @, tags by #" [triggers]="store.triggers()" [(ngModel)]="caption" [dt]="{ field: { minHeight: '7rem' } }" />
          </div>
          <label for="photo-place">Place</label>
          <p-autocomplete inputId="photo-place" [fluid]="true" placeholder="Where was it?" [suggestions]="places()" (completeMethod)="find($event)" [(ngModel)]="where" appendTo="body" />
          <label for="photo-alt">What it shows, for who cannot see it</label>
          <input id="photo-alt" pInputText [ngModel]="drafts()[0]?.alt" (ngModelChange)="describe($event)" />
          <div class="line"><span>With</span><span class="muted">{{ names() || 'Nobody' }}</span><ox-item-picker label="People" icon="pi pi-user-plus" multiple [items]="people()" [(selected)]="tagged" /></div>
          <div class="line"><label for="photo-likes">Hide the count of likes</label><p-toggleswitch inputId="photo-likes" [(ngModel)]="hideLikes" /></div>
          <div class="line"><label for="photo-comments">No comments</label><p-toggleswitch inputId="photo-comments" [(ngModel)]="noComments" /></div>
        }
      }
      <ng-template #footer>
        @if (step() !== 'choose') {<p-button severity="secondary" [text]="true" label="Back" (onClick)="step.set(step() === 'tell' ? 'edit' : 'choose')" />}
        @if (step() === 'tell' || (step() === 'edit' && story())) {<p-button label="Share" [loading]="busy()" (onClick)="share()" />} @else {<p-button label="Next" [disabled]="!drafts().length" [loading]="busy()" (onClick)="next()" />}
      </ng-template>
    </p-dialog>
  `,
  styles: `
    .drop { position: relative; display: grid; justify-items: center; gap: 0.25rem; margin-bottom: 1.25rem; padding: 2.5rem 1rem; border: 1px dashed var(--p-content-border-color); border-radius: var(--p-content-border-radius); text-align: center; cursor: pointer; }
    .drop i { margin-bottom: 0.5rem; color: var(--p-text-muted-color); font-size: 2rem; }
    .drop:is(:hover, .over) { background: var(--p-content-hover-background); }
    .drop:focus-within { outline: 2px solid var(--p-primary-color); }
    .drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
    .muted { color: var(--p-text-muted-color); font-size: 0.875rem; }
    .samples { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.5rem; margin-top: 0.5rem; }
    .samples button, .filters button { position: relative; padding: 0; border: 0; border-radius: var(--p-content-border-radius); background: none; color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
    .samples img { display: block; width: 100%; aspect-ratio: 1; border-radius: inherit; object-fit: cover; }
    .samples b { position: absolute; top: 0.375rem; right: 0.375rem; display: grid; place-items: center; width: 1.375rem; height: 1.375rem; border-radius: 50%; background: var(--p-primary-color); color: var(--p-primary-contrast-color); font-size: 0.75rem; }
    .samples [aria-pressed='true'], .filters [aria-pressed='true'] img { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .small { grid-template-columns: repeat(auto-fill, 3rem); justify-content: center; }
    .crop { display: grid; justify-items: center; margin-bottom: 1rem; }
    .crop ::ng-deep canvas, .crop ::ng-deep img { filter: var(--filter); }
    p-selectbutton { display: flex; justify-content: center; }
    .filters { display: flex; gap: 0.75rem; margin: 1rem 0; padding: 0.25rem; overflow-x: auto; }
    .filters button { display: grid; flex: none; justify-items: center; gap: 0.375rem; }
    .filters img { display: block; width: 4rem; height: 4rem; border-radius: var(--p-content-border-radius); object-fit: cover; }
    .filters [aria-pressed='true'] { font-weight: 600; }
    .row { display: flex; align-items: flex-start; gap: 1rem; margin-bottom: 1rem; }
    .row ox-rich-text { flex: 1; min-width: 0; }
    .small-photo { width: 6rem; border-radius: var(--p-content-border-radius); object-fit: cover; }
    label[for] { display: block; margin-bottom: 0.375rem; font-weight: 500; }
    input[pInputText] { width: 100%; margin-bottom: 1rem; }
    p-autocomplete { display: block; margin-bottom: 1rem; }
    .line { display: flex; align-items: center; gap: 0.75rem; min-height: 2.5rem; }
    .line > :last-child { margin-inline-start: auto; }
    .line label { margin: 0; }
  `,
})
export class PhotoCreate {
  protected readonly store = inject(PhotoStore);
  protected readonly samples = SAMPLES;
  protected readonly filters = FILTERS;
  protected readonly ratios = RATIOS;
  /** Each time it opens, it starts over. */
  private readonly start = this.store.creating;
  protected readonly step = linkedSignal<unknown, 'choose' | 'edit' | 'tell'>({ source: this.start, computation: () => 'choose' });
  readonly drafts = linkedSignal<unknown, readonly Draft[]>({ source: this.start, computation: () => [] });
  protected readonly made = linkedSignal<unknown, readonly Picture[]>({ source: this.start, computation: () => [] });
  protected readonly at = linkedSignal<unknown, number>({ source: this.start, computation: () => 0 });
  protected readonly story = computed(() => this.store.creating() === 'story');
  protected readonly ratio = linkedSignal<unknown, number>({ source: this.start, computation: () => (this.story() ? 9 / 16 : 1) });
  readonly caption = linkedSignal<unknown, string>({ source: this.start, computation: () => '' });
  protected readonly where = linkedSignal<unknown, string>({ source: this.start, computation: () => '' });
  protected readonly tagged = linkedSignal<unknown, readonly string[]>({ source: this.start, computation: () => [] });
  protected readonly hideLikes = linkedSignal({ source: this.start, computation: () => false });
  protected readonly noComments = linkedSignal({ source: this.start, computation: () => false });
  protected readonly over = signal(false);
  protected readonly busy = signal(false);
  protected readonly now = computed(() => this.drafts()[this.at()]);
  protected readonly size = computed(() => (this.ratio() > 1 ? 416 : this.ratio() === 1 ? 336 : 256));
  /** The photo once it is decoded, as the cropper wants it. */
  protected readonly image = resource({ params: () => this.now()?.src, loader: ({ params }) => decoded(params) });
  protected readonly places = signal<string[]>([]);
  protected readonly people = computed(() => this.store.people().filter((person) => person.id !== this.store.me).map((person) => ({ id: person.id, label: person.name, detail: person.handle })));
  protected readonly names = computed(() => this.tagged().map((id) => this.store.person(id).name).join(', '));

  protected has(sample: Picture): boolean {
    return this.drafts().some((draft) => draft.src === sample.src);
  }
  protected place(sample: Picture): number {
    return this.drafts().findIndex((draft) => draft.src === sample.src) + 1;
  }

  toggle(sample: Picture): void {
    if (this.has(sample)) this.drafts.update((drafts) => drafts.filter((draft) => draft.src !== sample.src));
    else this.add([{ src: sample.src, alt: sample.alt, filter: '' }]);
  }

  protected picked(event: Event): void {
    this.files([...((event.target as HTMLInputElement).files ?? [])]);
  }

  protected dropped(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    this.files([...(event.dataTransfer?.files ?? [])]);
  }

  protected edit(change: Partial<Draft>): void {
    this.drafts.update((drafts) => drafts.map((draft, index) => (index === this.at() ? { ...draft, ...change } : draft)));
  }

  protected describe(alt: string): void {
    this.drafts.update((drafts) => drafts.map((draft, index) => (index ? draft : { ...draft, alt })));
  }

  protected find({ query }: AutoCompleteCompleteEvent): void {
    this.places.set(this.store.places().map((place) => place.name).filter((name) => name.toLowerCase().includes(query.toLowerCase())));
  }

  protected async next(): Promise<void> {
    if (this.step() === 'choose') this.step.set('edit');
    else if (await this.cut()) this.step.set('tell');
  }

  async share(): Promise<void> {
    if (this.story()) {
      if (await this.cut()) this.store.addSlide(this.made()[0]);
      return;
    }
    this.store.publish({ pictures: this.made().map((picture, index) => ({ ...picture, alt: this.drafts()[index].alt })), ratio: this.ratio(), place: (this.where() ?? '').trim(), caption: this.caption(), people: this.tagged(), hideLikes: this.hideLikes(), noComments: this.noComments() });
  }

  private files(files: readonly File[]): void {
    const pictures = files.filter((file) => file.type.startsWith('image/')).map((file) => ({ src: this.store.address(file), alt: file.name.replace(/\.\w+$/, ''), filter: '' }));
    if (!pictures.length) return;
    this.add(pictures);
    this.step.set('edit');
  }

  private add(drafts: readonly Draft[]): void {
    this.drafts.update((own) => (this.story() ? drafts.slice(0, 1) : [...own, ...drafts].slice(0, 10)));
  }

  /** Draws the chosen part of each photo; the look stays a CSS filter. */
  private async cut(): Promise<boolean> {
    this.busy.set(true);
    try {
      this.made.set(await Promise.all(this.drafts().map(async (draft) => ({ src: await this.part(draft), alt: draft.alt, filter: draft.filter || undefined }))));
      return true;
    } catch {
      this.store.say('That photo could not be read');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  private async part(draft: Draft): Promise<string> {
    const image = await decoded(draft.src);
    const ratio = this.ratio();
    const width = Math.min(image.naturalWidth, image.naturalHeight * ratio);
    const rect = draft.rect ?? { x: (image.naturalWidth - width) / 2, y: (image.naturalHeight - width / ratio) / 2, width, height: width / ratio };
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1440, Math.round(rect.width));
    canvas.height = Math.round(canvas.width / ratio);
    canvas.getContext('2d')!.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
    const file = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
    if (!file) throw new Error('No picture');
    return this.store.address(file);
  }
}

async function decoded(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}
