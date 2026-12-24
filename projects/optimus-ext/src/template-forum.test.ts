import { ForumPage } from '../templates/forum';
import { Drafts } from '../templates/forum/drafts';
import { parseSearch, postersOf, similarTopics, summaryOf, voted } from '../templates/forum/model';
import { ME } from '../templates/forum/people';
import { Forum } from '../templates/forum/store';
import { openPage } from '../testing/page';

/** Opens the forum with what it keeps. */
async function open() {
  const opened = await openPage(ForumPage);
  const injector = opened.fixture.debugElement.injector;
  const look = async (run: () => void) => {
    run();
    await opened.fixture.whenStable();
  };
  return { ...opened, forum: injector.get(Forum), drafts: injector.get(Drafts), look };
}
const titles = (host: HTMLElement) => [...host.querySelectorAll('ox-forum-topics .title')].map((own) => own.textContent?.trim());

describe('the forum', () => {
  afterEach(() => vi.useRealTimers());

  it('starts a topic from what you write, and answers it with a quote', async () => {
    const { host, press, forum, drafts, look } = await open();
    await press('New topic');
    expect(host.querySelector('ox-forum-composer')).not.toBeNull();
    await look(() => drafts.update({ title: 'Which flour for a bread oven?' }));
    expect(host.querySelector('.similar')?.textContent).toContain('My bread stays flat in a new oven');
    await press('Start topic').catch(() => undefined);
    expect(forum.place().page).toBe('list');
    await look(() => drafts.update({ category: 'help', html: '<p>I have <strong>rye</strong>.</p>' }));
    await press('Start topic');
    expect(host.querySelector('ox-forum-topic h1')?.textContent).toContain('Which flour for a bread oven?');
    const id = (forum.place() as { id: string }).id;
    await look(() => drafts.reply(id, forum.topic(id)!.posts[0].id, { author: ME, text: 'I have rye.' }));
    await look(() => drafts.update({ html: '<blockquote><p>I have rye.</p></blockquote><p>So do I.</p>' }));
    await look(() => drafts.send());
    expect(forum.topic(id)?.posts.map((post) => post.replyTo ?? null)).toEqual([null, forum.topic(id)!.posts[0].id]);
    expect(host.querySelectorAll('ox-forum-post')).toHaveLength(2);
    expect(drafts.kept()).toEqual([]);
  });

  it('keeps what you wrote when you close the field or go somewhere else', async () => {
    const { host, press, forum, drafts, look } = await open();
    await look(() => forum.go({ page: 'topic', id: 'cold' }));
    await look(() => drafts.reply('cold'));
    await look(() => drafts.update({ html: '<p>Half an answer</p>' }));
    await look(() => forum.go({ page: 'categories' }));
    expect(host.querySelector('ox-forum-composer')).not.toBeNull();
    await press('Close');
    expect(document.body.textContent).toContain('Keep what you wrote?');
    await look(() => drafts.close());
    await look(() => forum.go({ page: 'bookmarks' }));
    await press('Reply in "A night in the fridge: which hour do you take it out?"');
    expect(drafts.open()?.html).toBe('<p>Half an answer</p>');
    await look(() => drafts.drop(drafts.open()!.id));
    await press('Undo');
    expect(drafts.kept()).toHaveLength(1);
  });

  it('shows new and unread topics, and marks them as read', async () => {
    const { host, press, forum, look } = await open();
    expect(titles(host)[0]).toBe('Start here: how this place works');
    await look(() => forum.go({ page: 'list', view: 'unread' }));
    const before = titles(host).length;
    expect(before).toBeGreaterThan(1);
    await press('Mark all of these as read');
    expect(host.textContent).toContain('All read');
    await press('Undo');
    expect(titles(host)).toHaveLength(before);
    await look(() => forum.follow(['weekend'], 'muted'));
    expect(titles(host)).not.toContain('What did you bake this weekend?');
  });

  it('lets what arrives wait until you ask for it', async () => {
    vi.useFakeTimers();
    const opened = open();
    await vi.advanceTimersByTimeAsync(9500);
    const { host, forum, fixture } = await opened;
    fixture.detectChanges();
    expect(titles(host)).not.toContain('My loaf sings when it cools down');
    const line = host.querySelector<HTMLElement>('.arrived')!;
    expect(line.textContent?.trim()).toBe('Show 3 new or updated topics');
    line.click();
    fixture.detectChanges();
    expect(titles(host)).toContain('My loaf sings when it cools down');
    expect(forum.topic('cold')?.posts).toHaveLength(2);
  });

  it('likes, marks an answer, keeps a history, and takes a deleted post back', async () => {
    const { host, press, forum, drafts, look } = await open();
    await look(() => forum.go({ page: 'topic', id: 'starter-dead' }));
    const post = () => forum.topic('starter-dead')!.posts[1];
    await look(() => forum.like('starter-dead', post()));
    expect(post().likes).toContain(ME);
    await press('This is the answer');
    expect(host.querySelector('section.solved')?.textContent).toContain('Solved by');
    await look(() => drafts.edit('starter-dead', post()));
    await look(() => drafts.update({ html: '<p>Feed it.</p>' }));
    await look(() => drafts.send());
    expect(post().revisions).toHaveLength(1);
    await press('Changed 1 times, show the history');
    expect(document.body.querySelector('ox-diff')).not.toBeNull();
    await look(() => forum.remove('starter-dead', post()));
    expect(host.querySelector('section.solved')).toBeNull();
    await press('Bring it back');
    expect(post().deletedBy).toBeUndefined();
  });

  it('closes, moves and splits a topic for a moderator', async () => {
    const { host, forum, look } = await open();
    await look(() => forum.go({ page: 'topic', id: 'stone' }));
    await look(() => forum.toggle('stone', 'closed'));
    expect(host.textContent).toContain('closed this topic');
    await look(() => forum.move(['stone'], 'help'));
    expect(forum.topic('stone')?.category).toBe('help');
    const last = forum.topic('stone')!.posts[3].id;
    await look(() => forum.go({ page: 'topic', id: forum.split('stone', [last], 'A pan upside down')! }));
    expect(host.querySelector('h1')?.textContent).toContain('A pan upside down');
    expect(forum.topic('stone')!.posts.at(-1)?.html).toBe('1 post to "A pan upside down"');
  });

  it('searches with words and filters, and says where it was', async () => {
    const { host, forum, look } = await open();
    await look(() => forum.go({ page: 'search', query: 'water #help' }));
    await new Promise((done) => setTimeout(done, 400));
    await look(() => undefined);
    expect(host.querySelectorAll('ox-forum-search li').length).toBeGreaterThan(2);
    expect(host.querySelector('ox-forum-search mark')?.textContent?.toLowerCase()).toBe('water');
    expect(parseSearch('Rye #help tag:rye @mei is:solved')).toEqual({ words: ['rye'], category: 'help', tag: 'rye', author: 'mei', solved: true });
  });

  it('goes where the keys say', async () => {
    const { host, forum, drafts, look } = await open();
    const type = (key: string) => look(() => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
    await type('g');
    await type('b');
    expect(forum.place().page).toBe('bookmarks');
    await type('u');
    await type('j');
    await type('o');
    expect(forum.place()).toMatchObject({ page: 'topic', id: 'welcome' });
    await type('r');
    expect(drafts.open()).toMatchObject({ kind: 'reply', topic: 'welcome' });
    expect(host.querySelector('ox-forum-composer')).not.toBeNull();
  });

  it('counts votes, posters and the best posts', async () => {
    const { forum } = await open();
    const topic = forum.topic('meet')!;
    const poll = voted(voted(topic.posts[0].poll!, 'sat', ME), 'sun', ME);
    expect(poll.options.map((option) => option.voters.includes(ME))).toEqual([true, true, false]);
    expect(voted({ ...poll, multiple: false }, 'next', ME).options.map((option) => option.voters.includes(ME))).toEqual([false, false, true]);
    expect(postersOf(forum.topic('oven')!)[0]).toBe('Bo Janssen');
    expect(similarTopics('A dead starter', forum.topics())[0].id).toBe('starter-dead');
    expect(summaryOf(forum.topic('weekend')!).size).toBe(8);
  });

  it('goes to the person and the tag that a post names', async () => {
    const { host, forum, look } = await open();
    const link = (text: string) => [...host.querySelectorAll<HTMLElement>('[role="link"]')].find((own) => own.textContent === text)!;
    await look(() => forum.go({ page: 'topic', id: 'cold' }));
    await look(() => forum.reply({ topic: 'cold', html: '<p><span class="ox-rich-text-mention" data-type="mention" data-id="bo" data-label="Bo Janssen" data-mention-suggestion-char="@">@Bo Janssen</span> knows <span class="ox-rich-text-mention" data-type="mention" data-id="rye" data-label="rye" data-mention-suggestion-char="#">#rye</span></p>' }));
    await look(() => link('#rye').click());
    expect(forum.place()).toEqual({ page: 'list', view: 'latest', tag: 'rye' });
    await look(() => forum.back());
    await look(() => link('@Bo Janssen').click());
    expect(forum.place()).toMatchObject({ page: 'user', name: 'Bo Janssen' });
  });
});
