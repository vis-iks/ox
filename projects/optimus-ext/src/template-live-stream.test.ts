import { LiveStreamPage } from '../templates/live-stream';
import { Broadcast } from '../templates/live-stream/broadcast';
import { Channels } from '../templates/live-stream/channels';
import { Chat } from '../templates/live-stream/chat';
import { Menus } from '../templates/live-stream/menus';
import { ME, clock, shares, tokens, winnings } from '../templates/live-stream/model';
import { Playback } from '../templates/live-stream/playback';
import { Points } from '../templates/live-stream/points';
import { View } from '../templates/live-stream/view';
import { Whispers } from '../templates/live-stream/whispers';
import { openPage } from '../testing/page';

async function open() {
  const opened = await openPage(LiveStreamPage);
  const { injector } = opened.fixture.debugElement;
  const get = { view: View, channels: Channels, chat: Chat, points: Points, playback: Playback, menus: Menus, broadcast: Broadcast, whispers: Whispers };
  return { ...opened, view: injector.get(get.view), channels: injector.get(get.channels), chat: injector.get(get.chat), points: injector.get(get.points), playback: injector.get(get.playback), menus: injector.get(get.menus), broadcast: injector.get(get.broadcast), whispers: injector.get(get.whispers) };
}

describe('live stream', () => {
  afterEach(() => vi.useRealTimers());

  it('reads a message, a clock and the numbers of a poll', () => {
    expect(tokens('hi @you heyLove now', new Set(['heyLove'])).filter((token) => token.text.trim()).map((token) => token.kind)).toEqual(['text', 'name', 'emote', 'text']);
    expect([clock(65), clock(3849)]).toEqual(['1:05', '1:04:09']);
    expect(shares([1, 3])).toEqual([25, 75]);
    expect(shares([0, 0])).toEqual([0, 0]);
    const prediction = { question: '', outcomes: [{ label: 'Yes', points: 300, people: 2 }, { label: 'No', points: 100, people: 1 }], mine: { outcome: 0, points: 150 }, seconds: 60, left: 0 };
    expect(winnings({ ...prediction, winner: 0 })).toBe(200);
    expect(winnings({ ...prediction, winner: 1 })).toBe(0);
  });

  it('goes from home to a channel and plays on in the corner', async () => {
    const { host, view, playback, chat, fixture } = await open();
    expect(host.textContent).toContain('Channels you follow');
    view.channel('clay');
    await fixture.whenStable();
    expect(host.querySelector('ox-live-stream-head h1')?.textContent).toBe('Forty bowls before midnight');
    expect(playback.channelId()).toBe('clay');
    expect(chat.lines().length).toBeGreaterThan(10);
    playback.playing.set(true);
    view.go({ page: 'browse', tab: 'categories' });
    await fixture.whenStable();
    expect(host.querySelector('.corner ox-live-stream-player')).not.toBeNull();
    expect(chat.channelId()).toBeNull();
    view.back();
    await fixture.whenStable();
    expect(host.querySelector('.corner ox-live-stream-player')).toBeNull();
    expect(playback.channelId()).toBe('clay');
  });

  it('finds channels by name, tag and category', async () => {
    const { channels, view, host, fixture } = await open();
    expect(channels.find('open board').channels[0].id).toBe('chess');
    expect(channels.find('trains').channels.map((channel) => channel.id)).toEqual(['train']);
    expect(channels.find('cook').categories.map((category) => category.id)).toEqual(['cooking']);
    view.go({ page: 'search', words: 'zzz' });
    await fixture.whenStable();
    expect(host.textContent).toContain('Nothing found');
  });

  it('follows with a way back, and only then writes where followers write', async () => {
    const { channels, chat, menus, view, fixture } = await open();
    view.channel('laps');
    await fixture.whenStable();
    expect(chat.closed()).toBe('followers');
    menus.follow(channels.of('laps'));
    expect(chat.closed()).toBeNull();
    chat.say('What a start');
    expect(chat.lines().at(-1)).toMatchObject({ author: ME, text: 'What a start' });
    expect(chat.wait()).toBe(5);
    view.notice()?.action?.run();
    expect(chat.closed()).toBe('followers');
  });

  it('counts what comes in while you read back', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { chat, view, fixture } = await open();
    view.channel('chess');
    fixture.detectChanges();
    chat.paused.set(true);
    vi.advanceTimersByTime(20_000);
    expect(chat.missed()).toBeGreaterThan(5);
    chat.say('here I am');
    expect([chat.paused(), chat.missed()]).toEqual([false, 0]);
  });

  it('takes one vote and pays who was right', async () => {
    const { points, view, fixture } = await open();
    view.channel('clay');
    await fixture.whenStable();
    const votes = points.poll()!.options[1].votes;
    points.vote(1);
    points.vote(0);
    expect(points.poll()).toMatchObject({ choice: 1 });
    expect(points.poll()!.options[1].votes).toBe(votes + 1);
    view.channel('chess');
    await fixture.whenStable();
    const before = points.mine();
    points.bet(0, 100);
    points.bet(1, 100);
    expect(points.mine()).toBe(before - 100);
    points.settle(0);
    expect(points.mine()).toBeGreaterThan(before);
  });

  it('takes a reward when the points are there', async () => {
    const { points, chat, view, fixture } = await open();
    view.channel('clay');
    await fixture.whenStable();
    points.claim();
    expect([points.mine(), points.bonus()]).toEqual([3470, false]);
    expect(points.redeem('name', 'Bert')).toBe(false);
    expect(points.redeem('highlight', 'Look at that rim')).toBe(true);
    expect(points.mine()).toBe(3170);
    expect(chat.lines().at(-1)).toMatchObject({ kind: 'reward', text: 'Look at that rim' });
  });

  it('keeps a chat pleasant: deletes, times out, and takes it back', async () => {
    const { chat, menus, view, fixture } = await open();
    view.channel('chess');
    await fixture.whenStable();
    const line = chat.lines().find((own) => own.author === 'kees_k')!;
    menus.remove(line);
    expect(chat.linesOf('kees_k')[0].deleted).toBe(true);
    view.notice()?.action?.run();
    expect(chat.linesOf('kees_k')[0].deleted).toBe(false);
    menus.silence('kees_k', 600, '10 minutes');
    expect(chat.isSilenced('kees_k')).toBe(true);
    expect(chat.linesOf('kees_k').every((own) => own.deleted)).toBe(true);
    view.notice()?.action?.run();
    expect(chat.isSilenced('kees_k')).toBe(false);
    // Moderators do not silence each other.
    expect([menus.may('noor'), menus.may('kees_k')]).toEqual([false, true]);
    view.channel('clay');
    await fixture.whenStable();
    expect(menus.may('kees_k')).toBe(false);
  });

  it('goes on with a video where you stopped, and takes a deleted one back', async () => {
    const { channels, view, host, fixture } = await open();
    view.go({ page: 'channel', id: 'clay', recording: 'clay-b0' });
    await fixture.whenStable();
    expect(host.querySelector('ox-video-player')?.textContent).toContain('35:4');
    const { id } = channels.record('clay', { kind: 'clip', title: 'Mine', seconds: 20, views: 1, daysAgo: 0, hue: 1, by: ME });
    expect(channels.recording('clay', id)?.title).toBe('Mine');
    const undo = channels.erase('clay', id);
    expect(channels.recording('clay', id)).toBeUndefined();
    undo();
    expect(channels.recording('clay', id)).toBeDefined();
  });

  it('goes live, and keeps the stream as a video', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    const { broadcast, channels, chat, view, fixture } = await open();
    view.go({ page: 'dashboard' });
    fixture.detectChanges();
    broadcast.start();
    expect(broadcast.state()).toBe('starting');
    vi.advanceTimersByTime(30_000);
    expect(broadcast.state()).toBe('live');
    expect(channels.of(ME).viewers).toBeGreaterThan(0);
    expect(chat.channelId()).toBe(ME);
    expect(broadcast.events()[0].id).toMatch(/^n/);
    broadcast.end();
    expect(channels.of(ME).viewers).toBe(0);
    expect(channels.of(ME).recordings[0]).toMatchObject({ kind: 'broadcast', title: 'Trying things out' });
    expect(broadcast.result()?.seconds).toBeGreaterThan(20);
  });

  it('whispers, and gets an answer', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { whispers, view } = await open();
    whispers.open('sam');
    expect(view.whisper()).toBe('sam');
    whispers.send('sam', 'Are you here?');
    vi.advanceTimersByTime(2000);
    expect(whispers.typing()).toBe('sam');
    view.whisper.set(null);
    vi.advanceTimersByTime(3000);
    expect(whispers.all()['sam']).toHaveLength(2);
    expect(whispers.unread().has('sam')).toBe(true);
    expect(view.notice()?.text).toContain('sam');
  });
});
