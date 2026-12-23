import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxMessage, OxMessageEmpty, OxMessageThread } from './message-thread';
import { type ThreadMessage, dayKey, relativeDayOf, threadDays, threadItems } from './message-thread-model';

interface Note extends ThreadMessage {
  readonly likes?: number;
}
const at = (hour: number, day = 1): string => `2026-03-0${day}T${String(hour).padStart(2, '0')}:00:00Z`;
const message = (id: string, authorId: string, sentAt: string, extra: Partial<Note> = {}): Note => ({ id, authorId, text: id, sentAt, ...extra });
const options = { me: 'me', unread: 0, dayOf: (iso: string) => iso.slice(0, 10), relativeDay: () => null };

describe('threadItems', () => {
  it('puts a divider per day and groups runs by one author', () => {
    const items = threadItems([message('a', 'ada', at(9)), message('b', 'ada', at(10)), message('c', 'me', at(11)), message('d', 'ada', at(9, 2))], options);
    expect(items.map((item) => item.kind)).toEqual(['day', 'message', 'message', 'message', 'day', 'message']);
    const flags = items.flatMap((item) => (item.kind === 'message' ? [[item.first, item.last, item.mine]] : []));
    expect(flags).toEqual([[true, false, false], [false, true, false], [true, true, true], [true, true, false]]);
    expect(threadDays(items).map((day) => day.items.length)).toEqual([4, 2]);
    expect(threadDays([])).toEqual([]);
  });

  it('marks where the new messages start, counting only those from others', () => {
    const items = threadItems([message('a', 'ada', at(9)), message('b', 'me', at(10)), message('c', 'ada', at(11)), message('d', 'ada', at(12))], { ...options, unread: 2 });
    expect(items.map((item) => item.kind)).toEqual(['day', 'message', 'message', 'unread', 'message', 'message']);
  });

  it('shows a system note on its own', () => {
    expect(threadItems([message('a', 'ada', at(9), { system: true })], options).map((item) => item.kind)).toEqual(['day', 'system']);
  });

  it('knows today and yesterday in a time zone', () => {
    const now = Date.parse('2026-03-02T12:00:00Z');
    expect(dayKey('2026-03-01T23:30:00Z', 'Europe/Amsterdam')).toBe('2026-03-02');
    expect([at(9, 2), at(9, 1), at(9, 3)].map((iso) => relativeDayOf(iso, now, 'UTC'))).toEqual(['today', 'yesterday', null]);
  });
});

const NOW = Date.parse('2026-03-02T12:00:00Z');
const MESSAGES: readonly Note[] = [
  message('a', 'ada', at(9, 1)),
  message('b', 'ada', at(10, 1), { likes: 2 }),
  message('c', 'me', at(10, 2)),
  message('n', 'ada', at(10, 2), { text: 'Ada joined', system: true }),
  message('f', 'ada', at(11, 2)),
];

@Component({
  imports: [OxMessageThread, OxMessage, OxMessageEmpty],
  template: `
    <ox-message-thread [messages]="messages()" me="me" [now]="now" timeZone="UTC" [unread]="unread()" [hasOlder]="hasOlder()" [highlight]="highlight()" [pt]="{ root: { 'data-x': 'y' } }" style="height: 300px" (onLoadOlder)="older = older + 1">
      <ng-template [oxMessage]="messages()" let-message let-mine="mine" let-first="first" let-last="last">
        <b class="own" style="display: block; height: 40px">{{ message.id }} {{ message.likes?.toFixed(1) }} {{ mine }} {{ first }} {{ last }}</b>
      </ng-template>
      @if (ownEmpty()) {
        <ng-template oxMessageEmpty><i class="loading">Loading</i></ng-template>
      }
    </ox-message-thread>
  `,
})
class Host {
  readonly now = NOW;
  readonly messages = signal<readonly Note[]>(MESSAGES);
  readonly unread = signal(0);
  readonly hasOlder = signal(false);
  readonly ownEmpty = signal(false);
  readonly highlight = signal<{ readonly id: string; readonly at: number } | null>(null);
  older = 0;
}

describe('OxMessageThread', () => {
  async function render(set: (page: Host) => void = () => undefined) {
    const fixture = TestBed.createComponent(Host);
    set(fixture.componentInstance);
    document.body.append(fixture.nativeElement);
    const settle = async (): Promise<void> => {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve, 30));
      await fixture.whenStable();
    };
    await settle();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, page: fixture.componentInstance, host, settle, log: host.querySelector<HTMLElement>('[role="log"]')! };
  }
  const many = (count: number, last: string): readonly Note[] => Array.from({ length: count }, (_, i) => message(`m${i}`, i === count - 1 ? last : 'ada', at(9, 2)));
  const fromEnd = (log: HTMLElement): number => log.scrollHeight - log.scrollTop - log.clientHeight;

  it('gives your template each message, whose it is and its place in a run', async () => {
    const { fixture, host, log } = await render();
    expect([...host.querySelectorAll('.own')].map((e) => e.textContent?.trim().replace(/\s+/g, ' '))).toEqual(['a false true false', 'b 2.0 false false true', 'c true true true', 'f false true true']);
    expect(host.querySelector('ox-message-thread')?.getAttribute('data-x')).toBe('y');
    expect(log.getAttribute('aria-label')).toBe('Messages');
    expect(host.querySelector('.ox-message-thread-note')?.textContent).toBe('Ada joined');
    fixture.destroy();
  });

  it('keeps the label of a day inside its own day, so two never stick on top of each other', async () => {
    const { fixture, host } = await render((page) => page.unread.set(1));
    const groups = [...host.querySelectorAll('.ox-message-thread-day-group')];
    expect(groups.map((group) => [...group.querySelectorAll('[role="separator"]')].map((e) => e.textContent?.trim()))).toEqual([['Yesterday'], ['Today', '1 new messages']]);
    expect(groups.every((group) => group.querySelector('article'))).toBe(true);
    fixture.destroy();
  });

  it('starts at the newest message, offers Latest when scrolled up and asks for older ones near the top', async () => {
    const { fixture, page, host, log, settle } = await render((p) => {
      p.messages.set(many(60, 'ada'));
      p.hasOlder.set(true);
    });
    expect(fromEnd(log)).toBeLessThan(2);
    expect(host.querySelector('.ox-message-thread-latest')).toBeNull();
    log.scrollTop = 0;
    await vi.waitFor(() => expect(page.older).toBe(1));
    await settle();
    const before = fromEnd(log);
    page.messages.update((list) => [message('older', 'ada', at(8, 2)), ...list]);
    await settle();
    expect(fromEnd(log)).toBeCloseTo(before, 0);
    host.querySelector<HTMLButtonElement>('.ox-message-thread-latest button')!.click();
    await settle();
    expect(fromEnd(log)).toBeLessThan(2);
    expect(host.querySelector('.ox-message-thread-latest')).toBeNull();
    fixture.destroy();
  });

  it('follows the viewer’s own new message, and stays put when an older one changes', async () => {
    const { fixture, page, log, settle } = await render((p) => p.messages.set(many(60, 'me')));
    log.scrollTop = 600;
    await settle();
    page.messages.update((list) => list.map((own) => (own.id === 'm12' ? { ...own, likes: 1 } : own)));
    await settle();
    expect(log.scrollTop).toBe(600);
    page.messages.update((list) => [...list, message('new', 'me', at(10, 2))]);
    await settle();
    expect(fromEnd(log)).toBeLessThan(2);
    fixture.destroy();
  });

  it('brings a highlighted message into view once, not again with every new message', async () => {
    const { fixture, page, host, log, settle } = await render((p) => p.messages.set(many(60, 'ada')));
    page.highlight.set({ id: 'm5', at: 1 });
    await settle();
    const row = host.querySelector('[data-message="m5"]')!;
    expect(row.classList.contains('ox-message-thread-message-flash')).toBe(true);
    expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(log.getBoundingClientRect().top);
    log.scrollTop = 900;
    await settle();
    page.messages.update((list) => [...list, message('new', 'ada', at(10, 2))]);
    await settle();
    expect(log.scrollTop).toBe(900);
    fixture.destroy();
  });

  it('says there are no messages, from the translation or with your template', async () => {
    const { fixture, page, host, log, settle } = await render((p) => p.messages.set([]));
    expect(host.querySelector('.ox-message-thread-empty')?.textContent).toBe('No messages yet.');
    TestBed.inject(Optimus).setTranslation({ oxMessageThreadEmpty: 'Nog niets.', aria: { oxMessageThreadLabel: 'Berichten' } } as never);
    await settle();
    expect(host.querySelector('.ox-message-thread-empty')?.textContent).toBe('Nog niets.');
    expect(log.getAttribute('aria-label')).toBe('Berichten');
    page.ownEmpty.set(true);
    await settle();
    expect(log.textContent?.trim()).toBe('Loading');
    fixture.destroy();
  });
});
