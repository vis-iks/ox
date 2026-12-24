import { Component, computed, inject, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Button } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { type ChannelGroup, OxChannelEnd, OxChannelList } from 'optimus-ext/channel-list';
import { Mailbox } from './mailbox';

const BOXES = [
  ['inbox', 'pi pi-inbox'],
  ['starred', 'pi pi-star'],
  ['later', 'pi pi-clock'],
  ['task', 'pi pi-check-square'],
  ['sent', 'pi pi-send'],
  ['drafts', 'pi pi-file-edit'],
  ['scheduled', 'pi pi-calendar-clock'],
  ['done', 'pi pi-check'],
  ['spam', 'pi pi-ban'],
  ['trash', 'pi pi-trash'],
] as const;

/** Write, the boxes and the labels. */
@Component({
  selector: 'ox-inbox-sidebar',
  imports: [Button, FormsModule, InputText, OxChannelEnd, OxChannelList],
  template: `
    <p-button class="write" icon="pi pi-pencil" label="Write" [fluid]="true" (onClick)="mailbox.write('new'); onGo.emit()" />
    <ox-channel-list ariaLabel="Boxes" [groups]="groups()" [selectedId]="mailbox.searching() ? null : mailbox.box()" (onSelect)="mailbox.go($event.id); onGo.emit()">
      <ng-template oxChannelEnd let-channel>
        @if (mailbox.countOf(channel.id); as count) {
          <span class="count" [class.strong]="channel.unread">{{ count }}</span>
        }
      </ng-template>
    </ox-channel-list>
    @if (naming()) {
      <form (ngSubmit)="add()">
        <input #field pInputText pSize="small" name="label" aria-label="Name of the label" placeholder="Name of the label" [(ngModel)]="name" (keydown.escape)="naming.set(false)" (blur)="add()" />
      </form>
    } @else {
      <p-button class="new" size="small" severity="secondary" [text]="true" icon="pi pi-plus" label="New label" (onClick)="ask($event)" />
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 0.75rem; }
    ox-channel-list { width: 100%; }
    .count { color: var(--p-text-muted-color); font-size: 0.875rem; font-variant-numeric: tabular-nums; }
    .strong { color: var(--p-primary-color); font-weight: 600; }
    .new { align-self: start; }
    input { box-sizing: border-box; width: 100%; }
  `,
})
export class InboxSidebar {
  protected readonly mailbox = inject(Mailbox);
  /** Something was picked: a drawer around it can close. */
  readonly onGo = output<void>();
  protected readonly naming = signal(false);
  protected readonly name = signal('');
  protected readonly groups = computed<readonly ChannelGroup[]>(() => [
    { id: 'boxes', channels: BOXES.map(([id, icon]) => ({ id, icon, name: this.mailbox.nameOf(id), unread: id === 'inbox' && this.mailbox.countOf('inbox') > 0 })) },
    { id: 'labels', label: 'Labels', channels: this.mailbox.labels().map((label) => ({ id: `label:${label.id}`, name: label.name, icon: 'pi pi-tag', color: label.color })) },
  ]);

  protected ask(event: Event): void {
    const host = (event.target as HTMLElement).closest('ox-inbox-sidebar');
    this.naming.set(true);
    setTimeout(() => host?.querySelector<HTMLInputElement>('form input')?.focus());
  }

  protected add(): void {
    const name = this.name().trim();
    if (name && this.naming()) this.mailbox.addLabel(name);
    this.name.set('');
    this.naming.set(false);
  }
}
