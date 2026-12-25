import { Component, computed, inject, input } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Doc } from './model';
import { Pages } from './pages';
import { Shelf } from './shelf';
import { firstName, longDay, since, today } from './words';
import { Writing } from './writing';

/** What you have to know before you read: it is archived, nobody checked it lately, or you were still writing on it. */
@Component({
  selector: 'ox-wiki-page-notes',
  imports: [Button, Menu, Message],
  template: `
    @let own = doc();
    @if (own.state === 'archived' || own.state === 'gone') {
      <p-message severity="secondary" [icon]="own.state === 'gone' ? 'pi pi-trash' : 'pi pi-box'"><div class="line wrap"><span class="grow">{{ own.state === 'gone' ? 'This page is in the bin.' : 'This page is archived. It may not be right any more.' }}</span>@if (manages()) { <p-button size="small" severity="secondary" label="Bring back" (onClick)="shelf.bring([own.id])" /> }</div></p-message>
    }
    @if (own.draft; as draft) {
      @if (draft.by === desk.viewer()) {
        <p-message severity="secondary" icon="pi pi-pencil"><div class="line wrap"><span class="grow">You were writing on this page {{ since(draft.at) }}. Only you see that.</span><p-button size="small" severity="secondary" [text]="true" label="Discard" (onClick)="writing.discard(own)" /><p-button size="small" severity="secondary" [outlined]="true" label="Go on writing" (onClick)="desk.page(own.id, { mode: 'write' })" /></div></p-message>
      } @else if (writes()) { <p-message severity="secondary" icon="pi pi-pencil">{{ name(draft.by) }} is writing on this page.</p-message> }
    }
    @if (late(); as when) {
      <p-message severity="warn" icon="pi pi-clock"><div class="line wrap"><span class="grow">{{ when }}</span>@if (writes()) { <p-button size="small" severity="warn" label="It is still right" icon="pi pi-angle-down" iconPos="right" (onClick)="menu.toggle($event)" /> }</div></p-message>
      <p-menu #menu popup appendTo="body" [model]="times" />
    }
  `,
  styles: [LOOK, `:host { display: grid; gap: 0.5rem; } .line { gap: 0.5rem 0.75rem; } .grow { flex-basis: 14rem; } :host ::ng-deep .p-message-text { flex: 1; min-width: 0; font-size: 0.9375rem; }`],
})
export class PageNotes {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  protected readonly shelf = inject(Shelf);
  protected readonly writing = inject(Writing);
  readonly doc = input.required<Doc>();
  protected readonly since = since;
  protected readonly writes = computed(() => this.pages.may(this.doc(), 'write'));
  protected readonly manages = computed(() => this.pages.may(this.doc(), 'manage') || this.doc().owner === this.desk.viewer());
  protected readonly late = computed(() => {
    const { checked, state } = this.doc();
    return state === 'live' && checked && checked.until < today() ? `Nobody checked this page since ${longDay(checked.at)}.` : '';
  });
  protected readonly times: MenuItem[] = [['For a month', 30], ['For three months', 91], ['For a year', 365]].map(([label, days]) => ({ label: label as string, command: () => this.shelf.check(this.doc(), days as number) }));

  protected name(id: string): string {
    return firstName(this.desk.person(id).name);
  }
}
