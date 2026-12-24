import { Component, computed, inject, input } from '@angular/core';
import { Messages } from './messages';
import { Places } from './places';

/** Who is typing, on a line that keeps its height so nothing jumps. */
@Component({
  selector: 'ox-team-chat-typing',
  template: `
    @if (words(); as words) {
      <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>{{ words }}
    }
  `,
  host: { role: 'status' },
  styles: `
    :host { display: flex; flex: none; align-items: center; gap: 0.5rem; height: 1.5rem; padding: 0 1.5rem; overflow: hidden; color: var(--p-text-muted-color); font-size: 0.8125rem; white-space: nowrap; }
    .dots { display: inline-flex; gap: 0.1875rem; }
    .dots i { width: 0.3125rem; height: 0.3125rem; border-radius: 50%; background: currentColor; animation: ox-team-chat-dot 1.2s infinite; }
    .dots i:nth-child(2) { animation-delay: 0.15s; }
    .dots i:nth-child(3) { animation-delay: 0.3s; }
    @keyframes ox-team-chat-dot { 0%, 60%, 100% { opacity: 0.3; } 30% { opacity: 1; } }
    @media (prefers-reduced-motion: reduce) { .dots i { animation: none; } }
  `,
})
export class Typing {
  private readonly messages = inject(Messages);
  private readonly places = inject(Places);
  /** The channel, or the message a thread hangs under. */
  readonly key = input.required<string>();
  protected readonly words = computed(() => {
    const names = (this.messages.typing()[this.key()] ?? []).map((id) => this.places.person(id).name);
    return names.length > 2 ? 'Several people are typing' : names.length ? `${names.join(' and ')} ${names.length === 1 ? 'is' : 'are'} typing` : '';
  });
}
