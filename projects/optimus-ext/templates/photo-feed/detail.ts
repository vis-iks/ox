import { Component, inject, linkedSignal, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { Dialog } from '@openng/optimus-ui/dialog';
import { InputText } from '@openng/optimus-ui/inputtext';
import { OxRichText } from 'optimus-ext/rich-text';
import { PhotoFrame } from './frame';
import { PhotoPerson } from './person';
import { PhotoStore } from './store';
import { PhotoActs, PhotoCommentField, PhotoComments, PhotoMore } from './talk';
import type { Comment } from './types';

/** A photo with all that is said about it. Your own can be changed here. */
@Component({
  selector: 'ox-photo-detail',
  imports: [Button, Dialog, FormsModule, InputText, OxRichText, PhotoActs, PhotoCommentField, PhotoComments, PhotoFrame, PhotoMore, PhotoPerson],
  template: `
    <p-dialog closeAriaLabel="Close" [modal]="true" [draggable]="false" [resizable]="false" [dismissableMask]="true" [showHeader]="false" [style]="{ width: 'min(66rem, calc(100vw - 2rem))' }" [contentStyle]="{ padding: 0, borderRadius: 'inherit' }" [visible]="!!store.open()" (visibleChange)="store.openId.set(null)" appendTo="body">
      @if (store.open(); as post) {
        <div class="detail">
          <ox-photo-frame [fit]="true" [post]="post" />
          <section [attr.aria-label]="'Photo by ' + store.person(post.by).name">
            <header>
              <ox-photo-person [who]="post.by" [detail]="post.place" />
              <ox-photo-more inside [post]="post" (onEdit)="editing.set(true)" />
              <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-times" ariaLabel="Close" (onClick)="store.openId.set(null)" />
            </header>
            @if (editing()) {
              <form class="edit" (ngSubmit)="done()">
                <ox-rich-text ariaLabel="Caption" placeholder="Say something about it" [triggers]="store.triggers()" [ngModel]="post.caption" (ngModelChange)="caption.set($event)" name="caption" />
                <input pInputText name="place" aria-label="Place" placeholder="Where?" [ngModel]="post.place" (ngModelChange)="place.set($event)" />
                <span class="end"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="editing.set(false)" /><p-button type="submit" label="Save" /></span>
              </form>
            } @else {
              <ox-photo-comments class="talk" [post]="post" (onAnswer)="answer($event)" />
              <footer>
                <ox-photo-acts [post]="post" (onTalk)="field().focus()" />
                <ox-photo-comment-field [post]="post" />
              </footer>
            }
          </section>
        </div>
      }
    </p-dialog>
  `,
  styles: `
    .detail { display: grid; grid-template-columns: minmax(0, 1fr) 24rem; height: min(44rem, calc(100vh - 4rem)); }
    ox-photo-frame { height: 100%; background: var(--p-surface-950); }
    ox-photo-frame ::ng-deep .strip { height: 100%; }
    ox-photo-frame ::ng-deep img { object-fit: contain; }
    section { display: flex; flex-direction: column; min-width: 0; min-height: 0; border-inline-start: 1px solid var(--p-content-border-color); }
    header { display: flex; align-items: center; gap: 0.25rem; padding: 0.75rem 0.75rem 0.75rem 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    ox-photo-person { flex: 1; }
    .talk { flex: 1; min-height: 0; padding: 1rem; overflow-y: auto; }
    footer { padding: 0.5rem 1rem; border-top: 1px solid var(--p-content-border-color); }
    .edit { display: grid; gap: 0.75rem; padding: 1rem; }
    .end { display: flex; justify-content: flex-end; gap: 0.5rem; }
    @media (max-width: 52rem) {
      .detail { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr); height: calc(100vh - 4rem); }
      ox-photo-frame { height: 40vh; }
      section { border: 0; }
    }
  `,
})
export class PhotoDetail {
  protected readonly store = inject(PhotoStore);
  protected readonly editing = linkedSignal({ source: this.store.openId, computation: () => false });
  protected readonly field = viewChild.required(PhotoCommentField);
  private readonly comments = viewChild(PhotoComments);
  protected readonly caption = signal<string | null>(null);
  protected readonly place = signal<string | null>(null);

  protected answer(comment: Comment): void {
    this.comments()?.unfold(comment.under ?? comment.id);
    this.field().answer(comment);
  }

  protected done(): void {
    const post = this.store.open();
    if (post) this.store.change(post.id, { caption: this.caption() ?? post.caption, place: (this.place() ?? post.place).trim() });
    this.place.set(null);
    this.caption.set(null);
    this.editing.set(false);
  }
}
