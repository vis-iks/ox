import { Component, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { OxNewItemsPill, keepScrollAnchor } from 'optimus-ext/new-items-pill';

/**
 * Basic
 * While newer posts wait in a queue the pill floats over the list; nothing moves until it is pressed.
 */
@Component({
  selector: 'ox-demo-new-items-pill-basic',
  imports: [OxNewItemsPill],
  template: `
    <div style="height: 12rem; overflow: auto">
      <ox-new-items-pill [count]="queued()" (onShow)="show()" />
      @for (post of posts(); track post) {
        <p class="post">{{ post }}</p>
      }
    </div>
  `,
})
export class NewItemsPillBasicDemo {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly posts = signal(Array.from({ length: 12 }, (_, i) => `Post ${12 - i}`));
  readonly queued = signal(3);

  show(): void {
    const restore = keepScrollAnchor(this.host.firstElementChild as HTMLElement, '.post');
    this.posts.update((all) => [...Array.from({ length: this.queued() }, (_, i) => `New post ${this.queued() - i}`), ...all]);
    this.queued.set(0);
    afterNextRender(restore, { injector: this.injector });
  }
  private readonly injector = inject(Injector);
}

/**
 * Label, icon and offset
 * `label` words the pill with `{count}`, `icon` changes the arrow and `offset` floats it below a sticky header.
 */
@Component({
  selector: 'ox-demo-new-items-pill-label',
  imports: [OxNewItemsPill],
  template: `
    <div style="height: 8rem; overflow: auto">
      <ox-new-items-pill [count]="5" label="{count} unread messages" icon="pi pi-comments" offset="2.5rem" />
      <h4>Inbox</h4>
    </div>
  `,
})
export class NewItemsPillLabelDemo {}
