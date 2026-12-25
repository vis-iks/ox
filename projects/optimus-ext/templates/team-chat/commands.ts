import { Injectable, computed, inject } from '@angular/core';
import type { RichTextTrigger } from 'optimus-ext/rich-text';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { EMOJI } from './data';
import { ME } from './model';
import { Messages } from './messages';
import { Places } from './places';
import { View } from './view';

const COMMANDS: readonly { readonly value: string; readonly label: string; readonly description: string }[] = [
  { value: '/shrug', label: '/shrug', description: 'Puts ¯\\_(ツ)_/¯ after your words' },
  { value: '/topic', label: '/topic', description: 'Changes the topic of this channel' },
  { value: '/poll', label: '/poll', description: 'Asks everybody something' },
  { value: '/status', label: '/status', description: 'Says what you are doing' },
  { value: '/invite', label: '/invite', description: 'Brings somebody in' },
  { value: '/mute', label: '/mute', description: 'Turns the sound of this channel off or on' },
];

/** What a character completes in the field: people, channels, emoji and commands. */
@Injectable()
export class Commands {
  private readonly places = inject(Places);
  private readonly messages = inject(Messages);
  private readonly view = inject(View);

  readonly triggers = computed<readonly RichTextTrigger[]>(() => {
    const { places } = this;
    const members = places.space()?.members;
    const people = places.people().filter((person) => person.id !== ME && (!members || person.id in members));
    return [
      { char: '@', options: [...people.map(({ id, name, status }) => ({ value: id, label: name, description: status })), ...(members ? [{ value: 'everyone', label: 'everyone', description: 'Everybody in this space' }] : [])] },
      { char: '#', options: (places.space()?.groups ?? []).flatMap((group) => group.channels.filter((room) => room.kind === 'text').map((room) => ({ value: room.id, label: room.name, description: room.topic }))) },
      { char: ':', asText: true, options: EMOJI.map(({ value, label }) => ({ value, label: `${value}  ${label}` })) },
      { char: '/', asText: true, options: COMMANDS },
    ];
  });

  /** Does what a command says. Gives what is left to send, or `null` when nothing is. */
  run(html: string): string | null {
    const [, command, rest] = /^\/(\w+)\s*([\s\S]*)$/.exec(richTextToPlain(html)) ?? [];
    const roomId = this.places.roomId();
    switch (command) {
      case 'shrug':
        return `<p>${rest ? `${rest} ` : ''}¯\\_(ツ)_/¯</p>`;
      case 'topic':
        this.places.editRoom(roomId, { topic: rest });
        this.messages.tell(roomId, rest ? `You changed the topic to “${rest}”` : 'You took the topic away');
        return null;
      case 'poll':
        this.view.dialog.set({ kind: 'poll', question: rest });
        return null;
      case 'status':
        if (rest) {
          this.places.setMe({ status: rest });
          this.view.say(`Your status is now “${rest}”`);
        } else this.view.dialog.set({ kind: 'status' });
        return null;
      case 'invite':
        this.view.dialog.set({ kind: 'invite' });
        return null;
      case 'mute': {
        const muted = !this.places.roomOf(roomId)?.muted;
        this.places.editRoom(roomId, { muted });
        this.view.say(muted ? 'This channel is muted' : 'You hear this channel again');
        return null;
      }
      default:
        return html;
    }
  }
}
