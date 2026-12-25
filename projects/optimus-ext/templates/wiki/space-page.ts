import { Component, computed, inject, input } from '@angular/core';
import { Tabs, TabList, Tab } from '@openng/optimus-ui/tabs';
import { Desk } from './desk';
import { LOOK } from './look';
import type { Space, SpaceTab } from './model';
import { Pages } from './pages';
import { PageRef } from './parts';
import { SpaceAway } from './space-away';
import { SpaceForm } from './space-form';
import { SpaceMembers } from './space-members';
import { SpacePages } from './space-pages';

/** One space: its pages in rows, what was put away, who belongs to it, and its settings. */
@Component({
  selector: 'ox-wiki-space',
  imports: [PageRef, SpaceAway, SpaceForm, SpaceMembers, SpacePages, Tab, TabList, Tabs],
  template: `
    <header class="line"><span class="icon" aria-hidden="true">{{ space().icon }}</span><div class="grow"><h2>{{ space().name }}</h2><p class="muted">{{ space().text }}</p></div><ox-wiki-link [id]="space().front" /></header>
    <p-tabs [value]="tab()" (valueChange)="desk.space(space().id, $any($event))"><p-tablist>@for (own of tabs(); track own.id) { <p-tab [value]="own.id">{{ own.name }}</p-tab> }</p-tablist></p-tabs>
    @switch (tab()) {
      @case ('pages') { <ox-wiki-space-pages [space]="space().id" /> }
      @case ('away') { <ox-wiki-space-away [space]="space().id" /> }
      @case ('members') { <ox-wiki-space-members [space]="space().id" /> }
      @case ('settings') { <ox-wiki-space-form class="form" [space]="space()" (saved)="desk.say('Saved.')" /> }
    }
  `,
  styles: [LOOK, `:host { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; max-width: 80rem; margin-inline: auto; } header { gap: 0.875rem; } .icon { font-size: 2.25rem; line-height: 1; } .form { max-width: 30rem; }`],
})
export class SpacePage {
  protected readonly desk = inject(Desk);
  private readonly pages = inject(Pages);
  readonly space = input.required<Space>();
  protected readonly tabs = computed<readonly { readonly id: SpaceTab; readonly name: string }[]>(() => [{ id: 'pages', name: 'Pages' }, { id: 'members', name: 'Members' }, ...(this.pages.mayAdd(this.space().id) ? [{ id: 'away' as const, name: 'Put away' }] : []), ...(this.pages.rightIn(this.space()) === 'manage' ? [{ id: 'settings' as const, name: 'Settings' }] : [])]);
  protected readonly tab = computed(() => this.tabs().find(({ id }) => id === this.desk.place().tab)?.id ?? 'pages');
}
