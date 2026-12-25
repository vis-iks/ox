import { Component, computed, inject, model, resource, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { OxFileDrop, OxFileTarget } from 'optimus-ext/file-drop';
import { OxImageCropper } from 'optimus-ext/image-cropper';
import { LOOK } from './look';
import type { Look } from './model';
import { portrait } from './portrait';
import { Staff } from './staff';

const SKINS = ['#f6d7c3', '#eec1a0', '#d9a17a', '#b67b52', '#8d5a3b', '#6b4229'];
const HAIRS = ['#d9b36c', '#b5583a', '#6b4a34', '#33261f', '#1c1a1e', '#a7a9ae'];
const TOPS = ['#0f766e', '#1d4ed8', '#7c3aed', '#be185d', '#ea580c', '#334155'];
const CUTS: readonly { readonly id: Look['cut']; readonly name: string }[] = [{ id: 'short', name: 'Short' }, { id: 'side', name: 'To the side' }, { id: 'curls', name: 'Curls' }, { id: 'bob', name: 'Bob' }, { id: 'long', name: 'Long' }, { id: 'bun', name: 'Bun' }, { id: 'scarf', name: 'Headscarf' }, { id: 'bald', name: 'None' }];
const START: Look = { skin: SKINS[1], hair: HAIRS[2], cut: 'short', top: TOPS[0] };
/** Pixels of the picture that is kept. */
const SIZE = 384;

async function decoded(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** Another picture: a photo with a round cut-out, or a drawn face. */
@Component({
  selector: 'ox-hrm-picture',
  imports: [Button, Dialog, FormsModule, OxFileDrop, OxFileTarget, OxImageCropper, SelectButton],
  template: `
    <p-dialog closeAriaLabel="Close" header="Picture" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [style]="{ width: 'min(30rem, calc(100vw - 2rem))' }" [visible]="!!person()" (visibleChange)="close()" (onShow)="begin()">
      <div class="stack" oxFileTarget #photo="oxFileTarget" accept="image/*" dropLabel="Drop to use this photo" [disabled]="way() !== 'photo'" (onFiles)="take($event[0])">
        <p-selectbutton size="small" ariaLabel="Kind of picture" optionLabel="name" optionValue="id" [allowEmpty]="false" [options]="$any(ways)" [ngModel]="way()" (ngModelChange)="way.set($event)" />
        @if (way() === 'photo') {
          @if (src(); as src) {
            <ox-image-cropper label="The part to keep" zoomLabel="Zoom" [src]="src" [image]="image.value() ?? null" [viewSize]="256" />
            <p-button size="small" severity="secondary" [text]="true" label="Another photo" (onClick)="photo.choose()" />
          } @else {
            <ox-file-drop accept="image/*" icon="pi pi-image" label="Choose a photo" (onFiles)="take($event[0])" />
          }
          @if (wrong()) { <p class="small bad" role="alert">That is not a picture this browser can show.</p> }
        } @else {
          <div class="line drawn">
            <img class="face" [src]="portrait(look())" alt="" />
            <div class="grow stack tight">
              @for (row of rows; track row.id) { <div role="group" [attr.aria-label]="row.name" class="line wrap swatches">@for (color of row.colors; track color) { <button type="button" [style.background]="color" [attr.aria-pressed]="look()[row.id] === color" [attr.aria-label]="row.name + ' ' + ($index + 1)" (click)="set(row.id, color)"></button> }</div> }
              <div role="group" aria-label="Extras" class="line wrap"><p-button size="small" severity="secondary" [outlined]="!look().glasses" label="Glasses" [pt]="{ root: { 'aria-pressed': !!look().glasses } }" (onClick)="set('glasses', !look().glasses)" /><p-button size="small" severity="secondary" [outlined]="!look().beard" label="Beard" [pt]="{ root: { 'aria-pressed': !!look().beard } }" (onClick)="set('beard', !look().beard)" /></div>
            </div>
          </div>
          <div class="cuts" role="group" aria-label="Hair">@for (cut of cuts; track cut.id) { <button type="button" [attr.aria-pressed]="look().cut === cut.id" [attr.aria-label]="cut.name" [title]="cut.name" (click)="set('cut', cut.id)"><img [src]="portrait(with(cut.id))" alt="" /></button> }</div>
        }
      </div>
      <ng-template #footer><p-button severity="secondary" [text]="true" label="Take the picture off" (onClick)="keep(null)" /><span class="grow"></span><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="close()" /><p-button label="Save" [disabled]="way() === 'photo' && !image.value()" (onClick)="save()" /></ng-template>
    </p-dialog>
  `,
  styles: [LOOK, `
    ox-image-cropper { justify-self: center; }
    p-button { justify-self: start; }
    .drawn { gap: 1.25rem; }
    .face { flex: none; width: 8rem; height: 8rem; border-radius: 50%; overflow: clip; }
    .swatches button { width: 1.5rem; height: 1.5rem; padding: 0; border: 0; border-radius: 50%; cursor: pointer; }
    button[aria-pressed='true']:not(.p-button) { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    .cuts { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: 0.5rem; }
    .cuts button { aspect-ratio: 1; padding: 0; border: 0; border-radius: 50%; background: none; overflow: clip; cursor: pointer; }
    @media (max-width: 40rem) { .face { width: 6rem; height: 6rem; } .cuts { grid-template-columns: repeat(4, 3.5rem); } }
  `],
})
export class PictureDialog {
  private readonly staff = inject(Staff);
  /** Whose picture; `null` is closed. */
  readonly person = model<string | null>(null);
  protected readonly ways = [{ id: 'photo', name: 'Photo' }, { id: 'drawn', name: 'Drawn' }] as const;
  protected readonly cuts = CUTS;
  protected readonly rows = [{ id: 'skin', name: 'Skin', colors: SKINS }, { id: 'hair', name: 'Colour of the hair', colors: HAIRS }, { id: 'top', name: 'Clothes', colors: TOPS }] as const;
  protected readonly way = signal<'photo' | 'drawn'>('photo');
  protected readonly src = signal<string | null>(null);
  protected readonly look = signal<Look>(START);
  protected readonly portrait = portrait;
  protected readonly image = resource({ params: () => this.src() ?? undefined, loader: ({ params }) => decoded(params) });
  protected readonly wrong = computed(() => this.image.status() === 'error');
  private readonly cropper = viewChild(OxImageCropper);

  protected begin(): void {
    const { picture } = this.staff.person(this.person());
    this.look.set(picture && typeof picture === 'object' ? picture : START);
    this.drop();
  }
  protected set<K extends keyof Look>(key: K, value: Look[K]): void {
    this.look.update((own) => ({ ...own, [key]: value }));
  }
  protected with(cut: Look['cut']): Look {
    return { ...this.look(), cut, beard: false, glasses: false };
  }
  protected take(file: File): void {
    this.drop();
    this.src.set(URL.createObjectURL(file));
  }
  private drop(): void {
    if (this.src()) URL.revokeObjectURL(this.src()!);
    this.src.set(null);
  }
  protected close(): void {
    this.person.set(null);
    this.drop();
  }
  /** Draws what is inside the circle. Upload it in a real app, and keep its address. */
  protected save(): void {
    if (this.way() === 'drawn') return this.keep(this.look());
    const [image, rect] = [this.image.value(), this.cropper()?.rect()];
    if (!image || !rect) return;
    const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
    canvas.getContext('2d')!.drawImage(image, rect.x, rect.y, rect.width, rect.height, 0, 0, SIZE, SIZE);
    this.keep(canvas.toDataURL('image/jpeg', 0.88));
  }
  protected keep(picture: string | Look | null): void {
    this.staff.own(this.person()!, { picture }, picture ? 'The picture is changed' : 'The picture is off');
    this.close();
  }
}
