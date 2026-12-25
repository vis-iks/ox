import { Component, computed, inject, signal } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { OxFileTarget } from 'optimus-ext/file-drop';
import { Desk } from './desk';
import { LOOK } from './look';
import { Picture } from './parts';
import { type Upload, Uploads } from './uploads';
import { count, size } from './words';

/** The files on their way in: how far they are, which are here already, and which do not fit. It stays out of the way of the page. */
@Component({
  selector: 'ox-photos-upload-panel',
  imports: [Button, OxFileTarget, Picture, ProgressBar],
  template: `
    @if (uploads.open()) {
      <section aria-label="Uploading" oxFileTarget #files="oxFileTarget" accept="image/*,video/*" multiple dropLabel="Drop to add" (onFiles)="uploads.add($event, album())" (onRefused)="uploads.refuse($event)">
        <header><h3 class="grow" role="status">{{ title() }}</h3>
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="small() ? 'pi pi-chevron-up' : 'pi pi-chevron-down'" [ariaLabel]="small() ? 'Show the files' : 'Hide the files'" [title]="small() ? 'Show the files' : 'Hide the files'" (onClick)="small.set(!small())" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" title="Close" (onClick)="close()" />
        </header>
        @if (uploads.busy()) { <p-progressbar [value]="uploads.progress()" [showValue]="false" aria-label="How far all files are" /> }
        @if (!small()) {
          @if (uploads.all().length) {
            <ul>
              @for (own of uploads.all(); track own.id) {
                <li>
                  @if (own.photo; as photo) { <button type="button" class="plain" [attr.aria-label]="'Open ' + own.name" (click)="desk.view([photo.id], photo.id)"><ox-photos-picture [photo]="photo" /></button> } @else { <span class="none"><i [class]="own.state === 'refused' ? 'pi pi-file' : 'pi pi-image'" aria-hidden="true"></i></span> }
                  <span class="grow"><span class="cut">{{ own.name }}</span><span class="muted small" [class.bad]="own.state === 'failed'">{{ about(own) }}</span></span>
                  @switch (own.state) {
                    @case ('done') { <i class="pi pi-check good" aria-hidden="true"></i> }
                    @case ('double') { <i class="pi pi-clone muted" aria-hidden="true"></i> }
                    @case ('refused') { <i class="pi pi-ban muted" aria-hidden="true"></i> }
                    @case ('failed') { <p-button size="small" severity="secondary" [text]="true" label="Try again" (onClick)="uploads.again(own.id)" /> }
                    @case ('busy') { <span class="number small muted">{{ own.progress }}%</span> }
                  }
                </li>
              }
            </ul>
          } @else { <p class="muted hint">Drop photos and videos anywhere on the page, or choose them here.</p> }
          <footer><p-button size="small" icon="pi pi-folder-open" label="Choose files" (onClick)="files.choose()" /><p-button size="small" severity="secondary" [text]="true" label="Use example files" (onClick)="uploads.addExamples(album())" /></footer>
        }
      </section>
    }
  `,
  styles: [LOOK, `
    section { position: absolute; inset: auto 1.25rem 1.25rem auto; z-index: 960; display: grid; grid-template-columns: minmax(0, 1fr); box-sizing: border-box; width: min(24rem, calc(100% - 2.5rem)); border: 1px solid var(--p-content-border-color); border-radius: var(--p-overlay-popover-border-radius); background: var(--p-overlay-popover-background); color: var(--p-overlay-popover-color); box-shadow: var(--p-overlay-popover-shadow); overflow: clip; }
    header { display: flex; align-items: center; gap: 0.25rem; padding: 0.5rem 0.5rem 0.5rem 1rem; }
    p-progressbar { --p-progressbar-height: 0.25rem; --p-progressbar-border-radius: 0; }
    ul { max-height: 17rem; padding: 0.25rem 0; overflow: auto; }
    li { display: flex; align-items: center; gap: 0.75rem; padding: 0.375rem 1rem; }
    li > .grow { display: grid; }
    li ox-photos-picture, .none { flex: none; width: 2.5rem; height: 2.5rem; border-radius: var(--p-border-radius-md); }
    .none { display: grid; place-content: center; background: var(--p-content-hover-background); color: var(--p-text-muted-color); }
    .good { color: light-dark(var(--p-green-600), var(--p-green-400)); }
    .bad { color: light-dark(var(--p-red-600), var(--p-red-400)); }
    .hint { padding: 0.25rem 1rem 0.75rem; }
    footer { display: flex; gap: 0.5rem; padding: 0.75rem 1rem; border-top: 1px solid var(--p-content-border-color); }
  `],
})
export class UploadPanel {
  protected readonly uploads = inject(Uploads);
  protected readonly desk = inject(Desk);
  protected readonly small = signal(false);
  /** In an open album, new photos go there too. */
  readonly album = computed(() => this.desk.place().album);
  protected readonly title = computed(() => {
    const [busy, done, all] = [this.uploads.busy(), this.uploads.done().length, this.uploads.all()];
    if (!all.length) return 'Upload photos';
    const double = all.filter(({ state }) => state === 'double').length;
    return busy ? `Adding ${count(busy, 'file')}` : [`${count(done, 'photo')} added`, double && `${double} here already`].filter(Boolean).join(', ');
  });

  protected about(own: Upload): string {
    return { waiting: 'Waiting', busy: size(own.bytes), done: size(own.bytes), double: 'You have this one already', refused: 'Not a photo or video', failed: 'This file does not open' }[own.state];
  }
  protected close(): void {
    this.uploads.clear();
    this.uploads.open.set(false);
  }
}
