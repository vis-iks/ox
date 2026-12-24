import { Component, computed, inject } from '@angular/core';
import { ButtonModule } from '@openng/optimus-ui/button';
import { OxEmptyState } from 'optimus-ext/empty-state';
import { FoundList } from './found-list';
import { MemberList } from './member-list';
import { Messages } from './messages';
import { Tool } from './parts';
import { Places } from './places';
import { SearchPanel } from './search-panel';
import { ThreadPanel } from './thread-panel';
import { View } from './view';

const TITLES = { members: 'Members', pins: 'Pinned messages', threads: 'Threads', search: 'Search', inbox: 'Mentions', thread: 'Thread' } as const;

/** What is open beside the messages: people, pins, threads, mentions, search or one thread. */
@Component({
  selector: 'ox-team-chat-panel',
  imports: [ButtonModule, FoundList, MemberList, OxEmptyState, SearchPanel, ThreadPanel, Tool],
  template: `
    @let panel = view.panel();
    <header>
      <h2>{{ title() }}@if (panel?.kind === 'thread') {<span class="place">{{ places.nameOf(places.roomId()) }}</span>}</h2>
      @if (panel?.kind === 'members' && places.can('invite')) {
        <ox-team-chat-tool icon="pi pi-user-plus" label="Invite people" (click)="view.dialog.set({ kind: 'invite' })" />
      }
      @if (panel?.kind === 'inbox' && messages.newMentions()) {
        <p-button size="small" [text]="true" label="Mark all as read" (onClick)="readAll()" />
      }
      <ox-team-chat-tool icon="pi pi-times" [label]="'Close ' + title().toLowerCase()" (click)="shut()" />
    </header>
    @switch (panel?.kind) {
      @case ('members') { <ox-team-chat-members /> }
      @case ('search') { <ox-team-chat-search /> }
      @case ('thread') {
        @for (thread of threads(); track thread.id) {
          <ox-team-chat-thread [id]="thread.id" />
        }
      }
      @default {
        <div class="list">
          @if (found().length) {
            <ox-team-chat-found [found]="found()" [showPlace]="panel?.kind === 'inbox'" />
          } @else {
            <ox-empty-state [icon]="empty().icon" [title]="empty().title" [text]="empty().text" />
          }
        </div>
      }
    }
  `,
  host: { role: 'complementary', '[attr.aria-label]': 'title()', '(keydown.escape)': 'shut()' },
  styles: `
    :host { display: flex; flex-direction: column; min-width: 0; min-height: 0; background: var(--p-content-background); }
    header { display: flex; flex: none; align-items: center; gap: 0.25rem; box-sizing: border-box; height: 3.5rem; padding: 0 0.75rem 0 1rem; border-bottom: 1px solid var(--p-content-border-color); }
    h2 { flex: 1; min-width: 0; margin: 0; overflow: hidden; font-size: 1rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
    .place { margin-inline-start: 0.5rem; color: var(--p-text-muted-color); font-size: 0.875rem; font-weight: 400; }
    .list { flex: 1; overflow-y: auto; }
  `,
})
export class SidePanel {
  protected readonly places = inject(Places);
  protected readonly messages = inject(Messages);
  protected readonly view = inject(View);
  /** A list of one, so each thread gets a field of its own. */
  protected readonly threads = computed(() => [{ id: this.view.threadId() ?? '' }]);
  protected readonly title = computed(() => TITLES[this.view.panel()?.kind ?? 'members']);
  protected readonly found = computed(() => {
    const roomId = this.places.roomId();
    const here = (messages: ReturnType<Messages['pins']>) => messages.map((message) => ({ roomId, message })).reverse();
    switch (this.view.panel()?.kind) {
      case 'pins':
        return here(this.messages.pins());
      case 'threads':
        return here(this.messages.threads()).map((found) => ({ ...found, rootId: found.message.id }));
      case 'inbox':
        return this.messages.mentions();
      default:
        return [];
    }
  });
  protected readonly empty = computed(() => {
    switch (this.view.panel()?.kind) {
      case 'pins':
        return { icon: 'pi pi-thumbtack', title: 'Nothing pinned', text: 'Pin a message to keep it at hand for everybody. Right-click it and choose Pin.' };
      case 'threads':
        return { icon: 'pi pi-comments', title: 'No threads', text: 'Answer a message in a thread to keep the channel easy to follow.' };
      default:
        return { icon: 'pi pi-inbox', title: 'Nobody needs you', text: 'Messages that name you, or answer you, come here.' };
    }
  });

  protected shut(): void {
    if (this.view.panel()?.kind === 'members') this.view.toggle('members');
    else this.view.close();
    this.view.focus.update((count) => count + 1);
  }

  protected readAll(): void {
    this.messages.mentions().forEach(({ roomId }) => this.messages.markRead(roomId));
  }
}
