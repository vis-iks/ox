import { EMPTY_QUERY, addToQuery, condition } from 'optimus-ext/query';
import { richTextToPlain } from 'optimus-ext/rich-text';
import { TeamChatPage } from '../templates/team-chat';
import { Commands } from '../templates/team-chat/commands';
import { Menus } from '../templates/team-chat/menus';
import { Messages } from '../templates/team-chat/messages';
import { HOME, ME, channelNameOf, namesMe, shareOf, withVote } from '../templates/team-chat/model';
import { FRIENDS_PAGE, Places } from '../templates/team-chat/places';
import { View } from '../templates/team-chat/view';
import { Voice } from '../templates/team-chat/voice';
import { openPage } from '../testing/page';

async function open() {
  const opened = await openPage(TeamChatPage);
  const { injector } = opened.fixture.debugElement;
  return { ...opened, places: injector.get(Places), messages: injector.get(Messages), view: injector.get(View), voice: injector.get(Voice), menus: injector.get(Menus), commands: injector.get(Commands) };
}
const words = (messages: Messages) => messages.shown().map((message) => richTextToPlain(message.html));

describe('team chat', () => {
  afterEach(() => vi.useRealTimers());

  it('names channels and counts votes', () => {
    expect(channelNameOf('  Lost & found! ')).toBe('lost-found');
    const poll = { question: 'When?', multiple: false, options: [{ label: 'Now', votes: ['ada'] }, { label: 'Later', votes: [ME] }] };
    expect(withVote(poll, 0, ME).options.map((option) => option.votes)).toEqual([['ada', ME], []]);
    expect(withVote(poll, 1, ME).options[1].votes).toEqual([]);
    expect(shareOf(poll, 0)).toBe(50);
  });

  it('opens with what is new under a line, and reads a channel by opening it', async () => {
    const { host, messages, view, fixture } = await open();
    expect(host.textContent).toContain('3 new messages');
    expect(messages.news('line-up')).toEqual({ unread: true, mentions: 1 });
    view.go('line-up');
    await fixture.whenStable();
    expect(host.querySelector('h2')?.textContent).toBe('line-up');
    expect(messages.news('line-up').unread).toBe(false);
    view.go('general');
    expect(messages.news('line-up').unread).toBe(false);
  });

  it('keeps a channel unread from the message you say', async () => {
    const { messages, view, host, fixture } = await open();
    messages.markUnread(messages.shown().at(-2)!);
    await fixture.whenStable();
    expect(host.textContent).toContain('2 new messages');
    view.go('posters');
    expect(messages.news('general').unread).toBe(true);
  });

  it('sends, gets an answer, and edits and deletes with a way back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { messages, menus, view } = await open();
    const id = messages.send('general', { html: '<p>Shall we?</p>' });
    const count = messages.shown().length;
    vi.advanceTimersByTime(5000);
    expect(messages.shown()).toHaveLength(count + 1);
    expect(messages.find(id)?.message.sending).toBe(false);
    expect(messages.editLast(messages.shown())).toBe(true);
    expect(messages.editing()).toBe(id);
    menus.remove(messages.find(id)!.message);
    expect(messages.find(id)).toBeUndefined();
    view.notice()?.action?.run();
    expect(messages.find(id)).toBeDefined();
  });

  it('answers in a thread, which hangs under the message', async () => {
    const { messages, view, host, fixture } = await open();
    const root = messages.threads()[0];
    view.show({ kind: 'thread', id: root.id });
    messages.send('general', { html: '<p>In the thread</p>' }, root.id);
    await fixture.whenStable();
    expect(host.querySelector('ox-team-chat-thread')?.textContent).toContain('In the thread');
    expect(words(messages)).not.toContain('In the thread');
  });

  it('makes a channel in the dialog, and takes a deleted one back', async () => {
    const { places, view, press, fixture } = await open();
    await press('New channel in Planning');
    const name = document.querySelector<HTMLInputElement>('#channel-name')!;
    name.value = 'Lost and found';
    name.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    name.form!.requestSubmit();
    await fixture.whenStable();
    expect(places.room()?.name).toBe('lost-and-found');
    expect(view.dialog()).toBeNull();
    const undo = places.removeRoom(places.roomId());
    expect(places.room()?.name).not.toBe('lost-and-found');
    undo();
    expect(places.room()?.name).toBe('lost-and-found');
  });

  it('runs commands: a shrug, a topic, a poll', async () => {
    const { commands, places, view, messages } = await open();
    expect(richTextToPlain(commands.run('<p>/shrug who knows</p>')!)).toBe('who knows ¯\\_(ツ)_/¯');
    expect(commands.run('<p>/topic Only music</p>')).toBeNull();
    expect(places.room()?.topic).toBe('Only music');
    expect(messages.shown().at(-1)?.system).toBe(true);
    commands.run('<p>/poll Rain?</p>');
    expect(view.dialog()).toEqual({ kind: 'poll', question: 'Rain?' });
    expect(commands.run('<p>and/or</p>')).toBe('<p>and/or</p>');
  });

  it('finds messages by who, where and what, and goes there', async () => {
    const { view, host, press, fixture, places } = await open();
    view.query.set(addToQuery(addToQuery(EMPTY_QUERY, condition('from', 'Ada Vermeer')), condition('has', 'file')));
    await press('Search');
    await new Promise((done) => setTimeout(done, 350));
    await fixture.whenStable();
    const hits = host.querySelectorAll<HTMLElement>('ox-team-chat-found button');
    expect(hits).toHaveLength(1);
    hits[0].click();
    expect(places.roomId()).toBe('posters');
    expect(view.spot()).not.toBeNull();
  });

  it('accepts a friend and writes to them', async () => {
    const { places, host, menus, view, messages, fixture } = await open();
    view.enter(HOME);
    await fixture.whenStable();
    expect(places.roomId()).toBe(FRIENDS_PAGE);
    [...host.querySelectorAll<HTMLElement>('[role=tab]')].find((tab) => tab.textContent?.includes('Pending'))!.click();
    await fixture.whenStable();
    [...host.querySelectorAll<HTMLElement>('button')].find((button) => button.getAttribute('aria-label') === 'Accept Sam Okafor')!.click();
    expect(places.friends()['sam']).toBe('friend');
    menus.write('sam');
    messages.send('sam', { html: '<p>Hi!</p>' });
    expect(places.directs()[0]).toBe('sam');
  });

  it('joins a voice channel, and is silent when it hears nobody', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { voice } = await open();
    voice.join('stand-up');
    expect(voice.peopleIn('stand-up')).not.toContain(ME);
    vi.advanceTimersByTime(800);
    expect(voice.peopleIn('stand-up')).toContain(ME);
    voice.toggleDeafened();
    expect(voice.muted()).toBe(true);
    voice.share(true);
    voice.leave();
    expect([voice.roomId(), voice.sharing()]).toEqual([null, false]);
  });

  it('tells you when somebody names you elsewhere', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { view, messages, fixture } = await open();
    vi.advanceTimersByTime(20_000);
    await fixture.whenStable();
    expect(view.notice()?.text).toContain('Cleo de Wit in #volunteers');
    expect(namesMe(messages.of('volunteers').at(-1)!)).toBe(true);
  });

  it('opens the person and the channel a message names', async () => {
    const { host, view, fixture } = await open();
    const link = (text: string) => [...host.querySelectorAll<HTMLElement>('ox-rich-text-view [role="link"]')].find((own) => own.textContent === text)!;
    view.go('welcome');
    await fixture.whenStable();
    const iris = link('@Iris Kok');
    iris.click();
    expect(view.profile()).toEqual({ id: 'iris', at: iris });
    link('#volunteers').click();
    await fixture.whenStable();
    expect(host.querySelector('h2')?.textContent).toBe('volunteers');
  });
});
