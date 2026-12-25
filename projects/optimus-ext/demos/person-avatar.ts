import { Component } from '@angular/core';
import { OxPersonAvatar } from 'optimus-ext/person-avatar';

/** A drawn portrait in place of a photo. */
const PHOTO = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#f3c9a5"/><path d="M8 64c0-14 11-21 24-21s24 7 24 21z" fill="#3f6f8f"/><path d="M26 38h12v9a6 6 0 0 1-12 0z" fill="#d99b74"/><circle cx="32" cy="28" r="13" fill="#eab08a"/><path d="M18 29c-2-14 5-20 14-20s16 6 14 20c-2-7-6-10-14-10s-12 3-14 10z" fill="#4a2f27"/></svg>',
)}`;

/**
 * Basic
 * A photo, initials in a colour that belongs to the name, and an empty place for when nobody has it yet.
 */
@Component({
  selector: 'ox-demo-person-avatar-basic',
  imports: [OxPersonAvatar],
  template: `
    <ox-person-avatar name="Ada Vermeer" [image]="photo" />
    <ox-person-avatar name="Ben Osei" />
    <ox-person-avatar name="Cas Rivera" />
    <ox-person-avatar name="Dewi Putra" />
    <ox-person-avatar />
  `,
  styles: `:host { display: flex; gap: 0.75rem; }`,
})
export class PersonAvatarBasicDemo {
  readonly photo = PHOTO;
}

/**
 * Sizes
 * Four sizes of the theme, or any length. The letters grow with it.
 */
@Component({
  selector: 'ox-demo-person-avatar-sizes',
  imports: [OxPersonAvatar],
  template: `
    @for (size of ['small', 'normal', '2.5rem', 'large', 'xlarge']; track size) { <ox-person-avatar name="Eva Lind" [size]="size" /> }
  `,
  styles: `:host { display: flex; align-items: center; gap: 0.75rem; }`,
})
export class PersonAvatarSizesDemo {}

/**
 * With a name and a dot
 * Beside the name it is `decorative`, so a screen reader does not say the name twice. What you put inside lies over it.
 */
@Component({
  selector: 'ox-demo-person-avatar-status',
  imports: [OxPersonAvatar],
  template: `
    <ox-person-avatar name="Ben Osei" size="2.5rem" decorative><span class="dot"></span></ox-person-avatar>
    <div><strong>Ben Osei</strong><span>Online</span></div>
  `,
  styles: `
    :host { display: flex; align-items: center; gap: 0.75rem; }
    .dot { position: absolute; inset-block-end: 0; inset-inline-end: 0; box-sizing: border-box; width: 0.75rem; height: 0.75rem; border: 2px solid var(--p-content-background); border-radius: 50%; background: var(--p-green-500); }
    div { display: grid; }
    div span { color: var(--p-text-muted-color); font-size: 0.875rem; }
  `,
})
export class PersonAvatarStatusDemo {}
