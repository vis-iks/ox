import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxFileDrop, OxFileTarget } from 'optimus-ext/file-drop';

/** `12 kB`, for the lists in these examples. */
const sizeOf = (bytes: number): string => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

/**
 * Basic
 * One file. Drop something else on it and it says why that does not fit. The list under it is made by the page.
 */
@Component({
  selector: 'ox-demo-file-drop-basic',
  imports: [OxFileDrop],
  template: `
    <ox-file-drop accept=".csv,text/csv" hint="A CSV with the names of the columns in the first row" (onFiles)="file.set($event[0])" />
    <p role="status">{{ file() ? file()!.name + ', ' + size(file()!.size) : 'Nothing chosen yet' }}</p>
  `,
  styles: `:host { display: block; max-width: 30rem; margin: 0 auto; } p { margin: 0.75rem 0 0; color: var(--p-text-muted-color); font-size: 0.875rem; }`,
})
export class FileDropBasicDemo {
  readonly file = signal<File | null>(null);
  readonly size = sizeOf;
}

/**
 * Photos
 * Several at once, each no more than 5 MB. A screenshot you copied can be pasted anywhere on the page. The box is one more tile of the grid.
 */
@Component({
  selector: 'ox-demo-file-drop-photos',
  imports: [ButtonModule, OxFileDrop],
  template: `
    <div class="grid">
      @for (photo of photos(); track photo.src) {
        <figure><img [src]="photo.src" [alt]="photo.name" /><p-button size="small" severity="secondary" [rounded]="true" icon="pi pi-times" [ariaLabel]="'Take ' + photo.name + ' away'" (onClick)="remove(photo.src)" /></figure>
      }
      <ox-file-drop accept="image/*" multiple pasteAnywhere icon="pi pi-images" label="Choose photos" [maxSize]="5_000_000" [class.wide]="!photos().length" (onFiles)="add($event)" />
    </div>
  `,
  styles: `
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr)); gap: 0.75rem; max-width: 38rem; margin: 0 auto; }
    .wide { grid-column: 1 / -1; }
    figure { position: relative; margin: 0; }
    img { display: block; width: 100%; height: 9rem; border-radius: var(--p-content-border-radius); object-fit: cover; }
    p-button { position: absolute; top: 0.375rem; inset-inline-end: 0.375rem; }
  `,
})
export class FileDropPhotosDemo {
  readonly photos = signal<readonly { readonly name: string; readonly src: string }[]>([]);

  add(files: readonly File[]): void {
    this.photos.update((all) => [...all, ...files.map((file) => ({ name: file.name, src: URL.createObjectURL(file) }))]);
  }
  remove(src: string): void {
    URL.revokeObjectURL(src);
    this.photos.update((all) => all.filter((own) => own.src !== src));
  }
}

/**
 * In a form
 * `size="small"` is one line, as high as the fields around it. Once there is a file, the page shows that in its place.
 */
@Component({
  selector: 'ox-demo-file-drop-small',
  imports: [ButtonModule, FormsModule, InputText, OxFileDrop],
  template: `
    <div class="field"><label for="file-drop-name">Name</label><input pInputText id="file-drop-name" autocomplete="off" [(ngModel)]="name" /></div>
    <div class="field">
      <label for="file-drop-contract">Contract</label>
      @if (file(); as own) {
        <div class="own"><i class="pi pi-file" aria-hidden="true"></i><span>{{ own.name }}</span><p-button size="small" severity="secondary" [text]="true" icon="pi pi-times" [ariaLabel]="'Take ' + own.name + ' away'" (onClick)="file.set(null)" /></div>
      } @else {
        <ox-file-drop size="small" inputId="file-drop-contract" accept="application/pdf" hint="PDF, up to 5 MB" [maxSize]="5_000_000" (onFiles)="file.set($event[0])" />
      }
    </div>
    <div class="field"><label for="file-drop-old">Old contracts</label><ox-file-drop size="small" inputId="file-drop-old" disabled hint="Closed since May" /></div>
  `,
  styles: `
    :host { display: grid; gap: 1rem; max-width: 26rem; margin: 0 auto; }
    .field { display: grid; gap: 0.375rem; }
    label { font-weight: 500; }
    .own { display: flex; align-items: center; gap: 0.5rem; min-height: 2.5rem; padding-inline: 0.75rem 0.25rem; box-sizing: border-box; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    .own span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  `,
})
export class FileDropSmallDemo {
  readonly file = signal<File | null>(null);
  readonly name = signal('Harbour office');
}

/**
 * A card of your own
 * `oxFileTarget` lets something that is there already take files. Hold a file over the list, or use the button in it.
 */
@Component({
  selector: 'ox-demo-file-drop-target',
  imports: [ButtonModule, OxFileTarget],
  template: `
    <section oxFileTarget #files="oxFileTarget" multiple dropLabel="Drop to add to the papers" (onFiles)="add($event)">
      <header><h3>Papers</h3><p-button size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="Add a file" (onClick)="files.choose()" /></header>
      <ul>@for (paper of papers(); track $index) { <li><i class="pi pi-file" aria-hidden="true"></i><span>{{ paper.name }}</span><small>{{ paper.size }}</small></li> }</ul>
      <p role="status">{{ count() }}</p>
    </section>
  `,
  styles: `
    section { max-width: 28rem; margin: 0 auto; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); }
    header { display: flex; align-items: center; justify-content: space-between; padding: 0.5rem 0.5rem 0.5rem 1rem; }
    h3 { margin: 0; font-size: 1rem; font-weight: 600; }
    ul { margin: 0; padding: 0; list-style: none; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 1rem; border-block-start: 1px solid var(--p-content-border-color); }
    li span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    i, small, p { color: var(--p-text-muted-color); }
    small, p { font-size: 0.875rem; }
    p { margin: 0; padding: 0.75rem 1rem; border-block-start: 1px solid var(--p-content-border-color); }
  `,
})
export class FileDropTargetDemo {
  readonly papers = signal([{ name: 'Lease 2026.pdf', size: '412 kB' }, { name: 'Floor plan.png', size: '1.8 MB' }]);
  readonly count = computed(() => `${this.papers().length} files`);

  add(files: readonly File[]): void {
    this.papers.update((all) => [...all, ...files.map(({ name, size }) => ({ name, size: sizeOf(size) }))]);
  }
}
