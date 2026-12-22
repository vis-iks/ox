import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { OxMessageAvatar, OxMessageBubble, OxMessageText, OxMessageThread } from './message-thread';
import { type ThreadMessage, dayKey, formatBytes, hasReacted, messageFiles, messageImages, relativeDayOf, threadDays, threadItems } from './message-thread-model';

const at = (hour: number, day = 1): string => `2026-03-0${day}T${String(hour).padStart(2, '0')}:00:00Z`;
const message = (id: string, authorId: string, sentAt: string, extra: Partial<ThreadMessage> = {}): ThreadMessage => ({ id, authorId, text: id, sentAt, ...extra });
const options = { me: 'me', names: new Map([['ada', 'Ada']]), unread: 0, dayOf: (iso: string) => iso.slice(0, 10), relativeDay: () => null };

describe('threadItems', () => {
  it('puts a divider per day and groups runs by one author', () => {
    const items = threadItems([message('a', 'ada', at(9)), message('b', 'ada', at(10)), message('c', 'me', at(11)), message('d', 'ada', at(9, 2))], options);
    expect(items.map((item) => item.kind)).toEqual(['day', 'message', 'message', 'message', 'day', 'message']);
    const flags = items.filter((item) => item.kind === 'message').map((item) => (item.kind === 'message' ? [item.first, item.last] : []));
    expect(flags).toEqual([[true, false], [false, true], [true, true], [true, true]]);
  });

  it('marks where the new messages start, counting only those from others', () => {
    const items = threadItems([message('a', 'ada', at(9)), message('b', 'me', at(10)), message('c', 'ada', at(11)), message('d', 'ada', at(12))], { ...options, unread: 2 });
    expect(items.map((item) => item.kind)).toEqual(['day', 'message', 'message', 'unread', 'message', 'message']);
  });

  it('shows a system note on its own', () => {
    const items = threadItems([message('a', 'ada', at(9), { system: true })], options);
    expect(items[1]).toMatchObject({ kind: 'system', text: 'a' });
  });
});

describe('thread helpers', () => {
  it('cuts the day in the given zone and names today and yesterday', () => {
    expect(dayKey('2026-03-01T23:30:00Z', 'UTC')).toBe('2026-03-01');
    expect(dayKey('2026-03-01T23:30:00Z', 'Europe/Amsterdam')).toBe('2026-03-02');
    const now = Date.parse('2026-03-05T10:00:00Z');
    expect(relativeDayOf('2026-03-05T01:00:00Z', now, 'UTC')).toBe('today');
    expect(relativeDayOf('2026-03-04T23:00:00Z', now, 'UTC')).toBe('yesterday');
    expect(relativeDayOf('2026-03-02T12:00:00Z', now, 'UTC')).toBeNull();
  });

  it('writes a size, splits attachments and knows a reaction of the viewer', () => {
    expect(formatBytes(undefined)).toBe('');
    expect(formatBytes(100)).toBe('1 kB');
    expect(formatBytes(2 * 1_048_576)).toBe('2.0 MB');
    const withFiles = message('a', 'ada', at(9), {
      attachments: [
        { id: '1', name: 'a.png', kind: 'image', url: '/a.png' },
        { id: '2', name: 'b.png', kind: 'image' },
        { id: '3', name: 'c.pdf', kind: 'file' },
      ],
      reactions: [{ emoji: '👍', count: 2, mine: true }],
    });
    expect(messageImages(withFiles).map((file) => file.id)).toEqual(['1']);
    expect(messageFiles(withFiles).map((file) => file.id)).toEqual(['2', '3']);
    expect(hasReacted(withFiles, '👍')).toBe(true);
    expect(hasReacted(withFiles, '❤️')).toBe(false);
  });
});

const NOW = Date.parse('2026-03-02T10:00:00Z');
const PEOPLE = [{ id: 'ada', name: 'Ada' }, { id: 'me', name: 'Me' }];
const MESSAGES: readonly ThreadMessage[] = [
  message('a', 'ada', at(9, 1), { text: 'Hello there' }),
  message('b', 'ada', at(10, 1), { text: 'Second', edited: true, reactions: [{ emoji: '👍', count: 2, mine: false, people: ['Ada', 'Bo'] }] }),
  message('c', 'me', at(10, 2), { text: 'Mine', replyTo: { id: 'a', author: 'Ada', text: 'Hello there' } }),
  message('d', 'ada', at(10, 2), { text: 'gone', deleted: true }),
  message('n', 'ada', at(10, 2), { text: 'Ada joined', system: true }),
  message('f', 'ada', at(10, 2), { text: 'File', attachments: [{ id: 'x', name: 'report.pdf', kind: 'file', size: 2048 }] }),
];

@Component({
  imports: [OxMessageThread, OxMessageText, OxMessageAvatar],
  template: `
    <ox-message-thread [messages]="messages" [people]="people" me="me" [now]="now" timeZone="UTC">
      <ng-template oxMessageText let-view><b class="mine-text">{{ view.message.text }}</b></ng-template>
      <ng-template oxMessageAvatar let-view><i class="mine-avatar">{{ view.author }}</i></ng-template>
    </ox-message-thread>
  `,
})
class TextSlots {
  readonly messages = MESSAGES;
  readonly people = PEOPLE;
  readonly now = NOW;
}

@Component({
  imports: [OxMessageThread, OxMessageBubble],
  template: `
    <ox-message-thread [messages]="messages" [people]="people" me="me" [now]="now" timeZone="UTC">
      <ng-template oxMessageBubble let-view><u class="whole">{{ view.message.id }}:{{ view.time }}</u></ng-template>
    </ox-message-thread>
  `,
})
class BubbleSlot {
  readonly messages = MESSAGES;
  readonly people = PEOPLE;
  readonly now = NOW;
}

@Component({
  imports: [OxMessageThread],
  template: `
    <ng-template #state><span class="skeleton" [textContent]="'Loading'"></span></ng-template>
    <ox-message-thread [messages]="messages" [people]="people" me="me" [stateTemplate]="state" />
  `,
})
class StateSlot {
  readonly messages = MESSAGES;
  readonly people = PEOPLE;
}

describe('OxMessageThread', () => {
  beforeEach(() => TestBed.resetTestingModule());

  async function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxMessageThread);
    document.body.appendChild(fixture.nativeElement);
    for (const [name, value] of Object.entries({ messages: MESSAGES, people: PEOPLE, me: 'me', now: NOW, timeZone: 'UTC', locale: 'en-GB', ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  it('keeps the label of a day inside its own day, so two never stick on top of each other', async () => {
    const host = (await render()).nativeElement as HTMLElement;
    const groups = [...host.querySelectorAll('.ox-message-thread-day-group')];
    expect(groups.map((group) => [...group.querySelectorAll('[role="separator"]')].map((e) => e.textContent?.trim()))).toEqual([['Yesterday'], ['Today']]);
    expect(groups.every((group) => group.querySelector('article'))).toBe(true);
    expect(threadDays([])).toEqual([]);
  });

  it('shows days, sides, authors, quotes, edits, deleted messages and notes', async () => {
    const fixture = await render({ pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.querySelector('[role="log"]')?.getAttribute('aria-label')).toBe('Messages');
    expect([...host.querySelectorAll('[role="separator"]')].map((e) => e.textContent?.trim())).toEqual(['Yesterday', 'Today']);
    const first = host.querySelector('[data-message="a"]')!;
    expect(first.querySelector('.ox-message-thread-author')?.textContent).toBe('Ada');
    expect(first.querySelector('.ox-message-thread-avatar-text')?.textContent).toBe('A');
    expect(host.querySelector('[data-message="b"] .ox-message-thread-avatar-text')).toBeNull();
    expect(host.querySelector('[data-message="b"] .ox-message-thread-meta')?.textContent).toContain('edited');
    expect(host.querySelector('[data-message="c"]')?.classList.contains('ox-message-thread-message-mine')).toBe(true);
    expect(host.querySelector('[data-message="c"] .ox-message-thread-avatar')).toBeNull();
    expect(host.querySelector('[data-message="c"] time')?.textContent).toBe('10:00');
    expect(host.querySelector('[data-message="d"] .ox-message-thread-text')?.textContent).toBe('This message was deleted');
    expect(host.querySelector('.ox-message-thread-note')?.textContent).toBe('Ada joined');
    expect(host.querySelector('[data-message="f"] .ox-message-thread-file-size')?.textContent).toBe('2 kB');
    fixture.destroy();
  });

  it('marks the new messages and names no authors in a two-person conversation', async () => {
    const fixture = await render({ unread: 2, showAuthors: false });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-message-thread-unread')?.textContent?.trim()).toBe('2 new messages');
    expect(host.querySelector('.ox-message-thread-author')).toBeNull();
    expect(host.querySelector('.ox-message-thread-avatar')).toBeNull();
    fixture.destroy();
  });

  it('reports the quote, an attachment, a reply and reactions, added or taken back', async () => {
    const fixture = await render({
      messages: [
        message('a', 'ada', at(9, 2), { text: 'Hi', reactions: [{ emoji: '👍', count: 1, mine: true }, { emoji: '❤️', count: 3, mine: false }] }),
        message('b', 'ada', at(9, 2), { text: 'Quote', replyTo: { id: 'a', author: 'Ada', text: 'Hi' }, attachments: [{ id: 'f', name: 'x.pdf', kind: 'file' }] }),
      ],
    });
    const host = fixture.nativeElement as HTMLElement;
    const tree = fixture.componentInstance;
    const seen: unknown[] = [];
    tree.onQuoteOpen.subscribe((id) => seen.push(['quote', id]));
    tree.onAttachmentOpen.subscribe((file) => seen.push(['file', file.id]));
    tree.onReply.subscribe((m) => seen.push(['reply', m.id]));
    tree.onReact.subscribe((e) => seen.push(['react', e.message.id, e.emoji, e.on]));
    host.querySelector<HTMLButtonElement>('.ox-message-thread-quote')!.click();
    host.querySelector<HTMLButtonElement>('.ox-message-thread-file')!.click();
    host.querySelectorAll<HTMLButtonElement>('[data-message="a"] .ox-message-thread-actions button')[1].click();
    const chips = host.querySelectorAll<HTMLButtonElement>('[data-message="a"] .ox-message-thread-reaction');
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');
    expect(chips[1].getAttribute('aria-label')).toBe('❤️ 3, press to react or take back');
    expect(chips[1].querySelector('.ox-message-thread-reaction-count')?.textContent).toBe('3');
    chips[0].click();
    chips[1].click();
    expect(seen).toEqual([['quote', 'a'], ['file', 'f'], ['reply', 'a'], ['react', 'a', '👍', false], ['react', 'a', '❤️', true]]);
    fixture.destroy();
  });

  it('has no actions or pressable reactions when it is read-only', async () => {
    const fixture = await render({ interactive: false });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-message-thread-actions')).toBeNull();
    expect(host.querySelector<HTMLButtonElement>('.ox-message-thread-reaction')?.disabled).toBe(true);
    fixture.destroy();
  });

  it('starts at the newest message, offers Latest when scrolled up and asks for older ones near the top', async () => {
    const many = Array.from({ length: 60 }, (_, i) => message(`m${i}`, i % 2 ? 'me' : 'ada', at(9, 2), { text: `Line ${i}` }));
    const fixture = TestBed.createComponent(OxMessageThread);
    const host = fixture.nativeElement as HTMLElement;
    host.style.cssText = 'display:flex;height:300px';
    document.body.appendChild(host);
    for (const [name, value] of Object.entries({ messages: many, people: PEOPLE, me: 'me', now: NOW, timeZone: 'UTC', hasOlder: true })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    await fixture.whenStable();
    const scroller = host.querySelector<HTMLElement>('[role="log"]')!;
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight);
    expect(scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight).toBeLessThan(2);
    expect(host.querySelector('.ox-message-thread-latest')).toBeNull();
    let older = 0;
    fixture.componentInstance.onLoadOlder.subscribe(() => older++);
    scroller.scrollTop = 600;
    scroller.dispatchEvent(new Event('scroll'));
    fixture.detectChanges();
    expect(host.querySelector('.ox-message-thread-latest')).not.toBeNull();
    scroller.scrollTop = 0;
    scroller.dispatchEvent(new Event('scroll'));
    expect(older).toBe(1);
    host.querySelector<HTMLButtonElement>('.ox-message-thread-latest button')!.click();
    fixture.detectChanges();
    expect(host.querySelector('.ox-message-thread-latest')).toBeNull();
    fixture.destroy();
  });

  it('reads its words from the Optimus translation', async () => {
    const fixture = TestBed.createComponent(OxMessageThread);
    TestBed.inject(Optimus).setTranslation({ oxMessageThreadEmpty: 'Nog niets.', aria: { oxMessageThreadLabel: 'Berichten' } } as never);
    fixture.componentRef.setInput('messages', []);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-message-thread-empty')?.textContent).toBe('Nog niets.');
    expect(host.querySelector('[role="log"]')?.getAttribute('aria-label')).toBe('Berichten');
    fixture.destroy();
  });

  it('draws your text and avatar and keeps the bubble, quote, time and actions', async () => {
    const fixture = TestBed.createComponent(TextSlots);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-message="a"] .mine-text')?.textContent).toBe('Hello there');
    expect(host.querySelector('[data-message="a"] .mine-avatar')?.textContent).toBe('Ada');
    expect(host.querySelector('[data-message="a"] .ox-message-thread-text')).toBeNull();
    expect(host.querySelector('[data-message="c"] .ox-message-thread-quote')).not.toBeNull();
    expect(host.querySelector('[data-message="c"] time')?.textContent).toBe('10:00');
    expect(host.querySelectorAll('[data-message="c"] .ox-message-thread-actions button').length).toBe(2);
    fixture.destroy();
  });

  it('replaces only what is inside the bubble with oxMessageBubble', async () => {
    const fixture = TestBed.createComponent(BubbleSlot);
    fixture.detectChanges();
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-message="c"] .ox-message-thread-bubble .whole')?.textContent).toBe('c:10:00');
    expect(host.querySelector('[data-message="c"] .ox-message-thread-quote')).toBeNull();
    expect(host.querySelector('[data-message="b"] .ox-message-thread-reaction')).not.toBeNull();
    expect(host.querySelector('[data-message="b"] .ox-message-thread-actions')).not.toBeNull();
    expect(host.querySelector('[data-message="c"]')?.classList.contains('ox-message-thread-message-mine')).toBe(true);
    fixture.destroy();
  });

  it('keeps the scroll area and replaces the messages with a state', () => {
    const fixture = TestBed.createComponent(StateSlot);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[role="log"] .skeleton')?.textContent).toBe('Loading');
    expect(host.querySelector('article')).toBeNull();
    expect(host.querySelector('.ox-message-thread-empty')).toBeNull();
    fixture.destroy();
  });
});
