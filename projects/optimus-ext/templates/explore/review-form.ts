import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Rating } from '@openng/optimus-ui/rating';
import { Textarea } from '@openng/optimus-ui/textarea';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { type Photo, ME, type Spot } from './data';
import { LOOK } from './look';
import { Places } from './places';

/** Stars, words and photos of your own. What you typed waits for you when you look at another place. */
@Component({
  selector: 'ox-explore-review-form',
  imports: [Button, FormsModule, OxFileTarget, Rating, Textarea],
  template: `
    <form class="fields" oxFileTarget #photos="oxFileTarget" accept="image/*" multiple dropLabel="Drop to add to your review" (onFiles)="add($event)" (ngSubmit)="send()">
      <span class="label" id="own-stars">{{ mine() ? 'Change your review' : 'How was it?' }}</span>
      <p-rating name="stars" ariaLabel="Your stars" [ngModel]="draft().stars" (ngModelChange)="patch({ stars: $event ?? 0 })" />
      <textarea pTextarea name="text" rows="4" placeholder="What would you tell a friend?" aria-label="Your review" [ngModel]="draft().text" (ngModelChange)="patch({ text: $event })"></textarea>
      @if (draft().photos.length) {
        <ul class="photos">
          @for (photo of draft().photos; track photo.id) {
            <li><img [src]="photo.src" alt="" /><p-button size="small" severity="secondary" [rounded]="true" icon="pi pi-times" ariaLabel="Leave this photo out" (onClick)="drop(photo.id)" /></li>
          }
        </ul>
      }
      <div class="line">
        <p-button type="button" size="small" severity="secondary" [outlined]="true" icon="pi pi-camera" label="Add photos" (onClick)="photos.choose()" />
        <span class="grow"></span>
        <p-button type="button" size="small" severity="secondary" [text]="true" label="Cancel" (onClick)="cancel()" />
        <p-button type="submit" size="small" label="Post" [disabled]="!draft().stars" />
      </div>
    </form>
  `,
  styles: [LOOK, `
    form { padding: 1rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    textarea { margin-top: 0.25rem; }
    .photos { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .photos li { position: relative; }
    .photos img { display: block; width: 4.5rem; height: 4.5rem; border-radius: var(--p-content-border-radius); object-fit: cover; }
    .photos p-button { position: absolute; inset: 0.125rem 0.125rem auto auto; --p-button-sm-icon-only-width: 1.5rem; }
  `],
})
export class ReviewForm {
  private readonly places = inject(Places);
  readonly spot = input.required<Spot>();
  readonly onClose = output<void>();
  protected readonly mine = computed(() => this.places.own(this.spot()));
  protected readonly draft = computed(() => this.places.drafts()[this.spot().id] ?? { stars: this.mine()?.stars ?? 0, text: this.mine()?.text ?? '', photos: this.mine()?.photos ?? [] });

  protected patch(change: Partial<ReturnType<typeof this.draft>>): void {
    const draft = { ...this.draft(), ...change };
    this.places.drafts.update((all) => ({ ...all, [this.spot().id]: draft }));
  }

  /** The photos stay in this browser; your upload goes here. */
  protected add(files: readonly File[]): void {
    const at = new Date().toISOString();
    const photos = files.map((file, index): Photo => ({ id: `own-${Date.now()}-${index}`, src: URL.createObjectURL(file), by: ME, at }));
    this.patch({ photos: [...this.draft().photos, ...photos] });
  }

  protected drop(id: string): void {
    this.patch({ photos: this.draft().photos.filter((photo) => photo.id !== id) });
  }

  protected cancel(): void {
    this.places.drafts.update(({ [this.spot().id]: _, ...rest }) => rest);
    this.onClose.emit();
  }

  protected send(): void {
    const { stars, text, photos } = this.draft();
    if (!stars) return;
    this.places.review(this.spot().id, stars, text, photos);
    this.onClose.emit();
  }
}
