import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from '@openng/optimus-ui/button';
import { InputText } from '@openng/optimus-ui/inputtext';
import { RadioButton } from '@openng/optimus-ui/radiobutton';
import { ToggleSwitch } from '@openng/optimus-ui/toggleswitch';
import { FORM_STYLES } from './form-styles';
import { Messages } from './messages';
import { type Room, channelNameOf } from './model';
import { Places } from './places';
import { View } from './view';

const KINDS = [
  { id: 'text', icon: 'pi pi-hashtag', name: 'Text', says: 'Messages, pictures, polls and threads' },
  { id: 'voice', icon: 'pi pi-volume-up', name: 'Voice', says: 'Talk and share your screen' },
] as const;

/** Makes a channel, or changes one. */
@Component({
  selector: 'ox-team-chat-channel-form',
  imports: [ButtonModule, FormsModule, InputText, RadioButton, ToggleSwitch],
  template: `
    <form (ngSubmit)="save()">
      @if (!room()) {
        <div class="field" role="radiogroup" aria-label="Kind of channel">
          @for (kind of kinds; track kind.id) {
            <label class="kind" [class.on]="chosen() === kind.id"><i [class]="kind.icon" aria-hidden="true"></i><span><span>{{ kind.name }}</span><span class="hint">{{ kind.says }}</span></span><p-radiobutton name="kind" [value]="kind.id" [ngModel]="chosen()" (ngModelChange)="chosen.set($event)" /></label>
          }
        </div>
      }
      <div class="field">
        <label for="channel-name">Name</label>
        <input pInputText id="channel-name" name="name" autocomplete="off" data-first maxlength="40" [invalid]="taken()" [ngModel]="name()" (ngModelChange)="name.set($event)" aria-describedby="channel-name-hint" />
        <span id="channel-name-hint" [class]="taken() ? 'wrong' : 'hint'">{{ taken() ? 'There is a channel called that already.' : chosen() === 'text' && called() ? 'People see it as #' + called() : 'Short, and what it is for' }}</span>
      </div>
      @if (chosen() === 'text') {
        <div class="field">
          <label for="channel-topic">Topic</label>
          <input pInputText id="channel-topic" name="topic" autocomplete="off" maxlength="120" [ngModel]="topic()" (ngModelChange)="topic.set($event)" />
        </div>
      }
      <div class="switch"><span class="field"><label for="channel-locked">Private</label><span class="hint">Only people you let in see this channel</span></span><p-toggleswitch inputId="channel-locked" name="locked" [ngModel]="locked()" (ngModelChange)="locked.set($event)" /></div>
      <div class="foot">
        <p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" />
        <p-button type="submit" [label]="room() ? 'Save' : 'Make channel'" [disabled]="!called() || taken()" />
      </div>
    </form>
  `,
  styles: [
    FORM_STYLES,
    `
      .kind { display: flex; align-items: center; gap: 0.875rem; padding: 0.625rem 0.875rem; border: 1px solid var(--p-content-border-color); border-radius: var(--p-content-border-radius); cursor: pointer; }
      .kind > span { display: grid; flex: 1; }
      .kind .hint { font-weight: 400; }
      .kind .pi { color: var(--p-text-muted-color); }
      .on { border-color: var(--p-primary-color); background: var(--p-highlight-background); }
    `,
  ],
})
export class ChannelForm {
  private readonly places = inject(Places);
  private readonly view = inject(View);
  private readonly messages = inject(Messages);
  readonly groupId = input.required<string>();
  /** The channel to change; without one it makes one. */
  readonly roomId = input<string | undefined>(undefined);
  readonly done = output<void>();
  protected readonly kinds = KINDS;
  protected readonly room = computed(() => (this.roomId() ? this.places.roomOf(this.roomId()!) : undefined));
  protected readonly chosen = linkedSignal<Room['kind']>(() => this.room()?.kind ?? 'text');
  protected readonly name = linkedSignal(() => this.room()?.name ?? '');
  protected readonly topic = linkedSignal(() => this.room()?.topic ?? '');
  protected readonly locked = linkedSignal(() => this.room()?.locked ?? false);
  protected readonly called = computed(() => (this.chosen() === 'text' ? channelNameOf(this.name()) : this.name().trim()));
  protected readonly taken = computed(() => (this.places.space()?.groups ?? []).some((group) => group.channels.some((own) => own.id !== this.roomId() && own.name === this.called())));

  protected save(): void {
    if (!this.called() || this.taken()) return;
    const kind = this.chosen();
    const locked = this.locked();
    const change = { name: this.called(), topic: this.topic().trim() || undefined, locked, icon: locked ? 'pi pi-lock' : kind === 'voice' ? 'pi pi-volume-up' : 'pi pi-hashtag' };
    const room = this.room();
    if (room) {
      this.places.editRoom(room.id, change);
      if (kind === 'text' && change.topic !== room.topic) this.messages.tell(room.id, change.topic ? `You changed the topic to “${change.topic}”` : 'You took the topic away');
      this.view.say('Channel saved');
    } else {
      this.places.folded.update((ids) => ids.filter((id) => id !== this.groupId()));
      this.view.go(this.places.addRoom(this.groupId(), { ...change, kind }));
    }
    this.done.emit();
  }
}

/** Makes a group of channels. */
@Component({
  selector: 'ox-team-chat-group-form',
  imports: [ButtonModule, FormsModule, InputText],
  template: `
    <form (ngSubmit)="save()">
      <div class="field"><label for="group-name">Name</label><input pInputText id="group-name" name="name" autocomplete="off" autofocus maxlength="30" [ngModel]="name()" (ngModelChange)="name.set($event)" /></div>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" label="Make category" [disabled]="!name().trim()" /></div>
    </form>
  `,
  styles: FORM_STYLES,
})
export class GroupForm {
  private readonly places = inject(Places);
  readonly done = output<void>();
  protected readonly name = signal('');

  protected save(): void {
    if (!this.name().trim()) return;
    this.places.addGroup(this.name().trim());
    this.done.emit();
  }
}

/** Asks before a channel goes, with everything that was said in it. */
@Component({
  selector: 'ox-team-chat-delete-channel',
  imports: [ButtonModule],
  template: `
    <form (submit)="$event.preventDefault(); remove()">
      <p>{{ places.nameOf(roomId()) }} goes away for everybody, with {{ count() === 1 ? 'its message' : 'its ' + count() + ' messages' }}.</p>
      <div class="foot"><p-button severity="secondary" [text]="true" label="Cancel" (onClick)="done.emit()" /><p-button type="submit" severity="danger" label="Delete channel" /></div>
    </form>
  `,
  styles: FORM_STYLES,
})
export class DeleteChannel {
  protected readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly view = inject(View);
  readonly roomId = input.required<string>();
  readonly done = output<void>();
  protected readonly count = computed(() => this.messages.of(this.roomId()).length);

  protected remove(): void {
    const name = this.places.nameOf(this.roomId());
    const undo = this.places.removeRoom(this.roomId());
    this.done.emit();
    this.view.undo(`${name} was deleted`, undo);
  }
}
