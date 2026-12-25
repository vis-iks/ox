import { Component, booleanAttribute, computed, inject, input, output } from '@angular/core';
import { Desk } from './desk';
import { Film } from './film';
import type { Photo } from './model';
import { labelOf } from './parts';
import { People } from './people';
import { facesOf, pictureOf } from './pictures';
import { whereAfter } from './tones';

/** A photo in the viewer: the picture or its moving second and a half, and with the details open, the faces in it. */
@Component({
  selector: 'ox-photos-stage',
  imports: [Film],
  template: `
    @if (playing()) { <ox-photos-film [photo]="photo()" /> } @else { <img draggable="false" [src]="src()" [alt]="label()" (load)="loaded.emit()" /> }
    @if (faces() && !playing()) {
      @for (face of boxes(); track face.id) { <button type="button" [style.left.%]="face.x" [style.top.%]="face.y" [style.width.%]="face.w" [style.height.%]="face.h" [attr.aria-label]="face.name ? 'Photos of ' + face.name : 'Say who this is'" (pointerdown)="$event.stopPropagation()" (dblclick)="$event.stopPropagation()" (click)="open(face.id, face.name)"><span>{{ face.name || 'Who is this?' }}</span></button> }
    }
  `,
  styles: `
    :host { position: relative; display: block; width: 100%; height: 100%; }
    ox-photos-film, img { display: block; width: 100%; height: 100%; object-fit: contain; user-select: none; }
    button { position: absolute; padding: 0; border: 2px solid rgb(255 255 255 / 0.85); border-radius: var(--p-border-radius-md); background: none; cursor: pointer; box-shadow: 0 0 0 1px rgb(0 0 0 / 0.3); }
    button:hover { background: rgb(255 255 255 / 0.12); }
    button:focus-visible { outline: 2px solid var(--p-primary-color); outline-offset: 2px; }
    span { position: absolute; top: calc(100% + 0.375rem); left: 50%; translate: -50% 0; padding: 0.125rem 0.5rem; border-radius: 1rem; background: rgb(0 0 0 / 0.72); color: #fff; font: inherit; font-size: 0.8125rem; white-space: nowrap; }
  `,
})
export class PhotoStage {
  private readonly desk = inject(Desk);
  private readonly people = inject(People);
  readonly photo = input.required<Photo>();
  readonly playing = input(false, { transform: booleanAttribute });
  readonly faces = input(false, { transform: booleanAttribute });
  readonly loaded = output<void>();
  protected readonly src = computed(() => pictureOf(this.photo()));
  protected readonly label = computed(() => labelOf(this.photo()));
  /** Where the faces are after turning and cropping, in shares of a hundred. One that was cropped away is left out. */
  protected readonly boxes = computed(() => {
    const own = this.photo();
    return facesOf(own).flatMap((face) => {
      const person = this.people.whoHas(face.id);
      if (!person || !own.people.includes(person.id) || face.w < 0.02) return [];
      const [a, b] = [whereAfter(face.x, face.y, own.width, own.height, own.edit), whereAfter(face.x + face.w, face.y + face.h, own.width, own.height, own.edit)];
      const [x, y, w, h] = [Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y)];
      return x + w / 2 < 0 || x + w / 2 > 1 || y + h / 2 < 0 || y + h / 2 > 1 ? [] : [{ id: person.id, name: person.name, x: x * 100, y: y * 100, w: w * 100, h: h * 100 }];
    });
  });

  protected open(id: string, name: string): void {
    if (name) this.desk.go({ page: 'people', person: id });
    else this.desk.naming.set(id);
  }
}
