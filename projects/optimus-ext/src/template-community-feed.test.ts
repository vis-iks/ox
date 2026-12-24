import { CommunityFeedPage } from '../templates/community-feed';
import { Drafts } from '../templates/community-feed/drafts';
import { ageText, heat, HOUR, sortPosts } from '../templates/community-feed/model';
import { ME } from '../templates/community-feed/people';
import { Feed, type NewsItem } from '../templates/community-feed/store';
import { openPage } from '../testing/page';

/** Opens the page with what it keeps. */
async function open() {
  const opened = await openPage(CommunityFeedPage);
  const injector = opened.fixture.debugElement.injector;
  const look = async (run: () => void) => {
    run();
    await opened.fixture.whenStable();
  };
  return { ...opened, feed: injector.get(Feed), drafts: injector.get(Drafts), look };
}
const titles = (host: HTMLElement) => [...host.querySelectorAll('ox-community-feed-card .title')].map((own) => own.textContent?.trim());

describe('the community feed', () => {
  afterEach(() => vi.useRealTimers());

  it('shows what you joined, in the order you ask for', async () => {
    const { feed, look } = await open();
    const from = (id: string) => feed.feed('home').some((post) => post.community === id);
    expect(from('maps')).toBe(false);
    await look(() => feed.join('maps'));
    expect(from('maps')).toBe(true);
    feed.order.set('new');
    const ages = feed.feed('all').map((post) => post.at);
    expect(ages).toEqual([...ages].sort((a, b) => b - a));
    const now = Date.now();
    expect(heat({ score: 10, vote: 1, at: now - HOUR }, now)).toBeGreaterThan(heat({ score: 10, vote: 0, at: now - HOUR }, now));
    expect(heat({ score: 10, vote: 0, at: now - HOUR }, now)).toBeGreaterThan(heat({ score: 10, vote: 0, at: now - 9 * HOUR }, now));
    expect(sortPosts(feed.posts(), 'top', 1).every((post) => post.at > now - 25 * HOUR)).toBe(true);
    expect(ageText(now - 3 * HOUR, now)).toBe('3 h ago');
  });

  it('hides a post with a way back, and forgets who you block', async () => {
    const { host, press, feed, look } = await open();
    const [first] = titles(host);
    const post = feed.posts().find((own) => own.title === first)!;
    await look(() => feed.hide(post.id));
    expect(titles(host)).not.toContain(first);
    await press('Undo');
    expect(titles(host)).toContain(first);
    await look(() => feed.block(post.author));
    expect(feed.feed('all').some((own) => own.author === post.author)).toBe(false);
  });

  it('keeps a draft of every kind of post, and posts it', async () => {
    const { host, press, feed, drafts, look } = await open();
    await press('New post');
    await look(() => drafts.keep({ ...drafts.fresh('cycling'), kind: 'poll', title: 'Mudguards?', options: ['Yes', 'No', ''] }));
    await look(() => feed.go({ page: 'feed', id: 'home' }));
    await press('New post');
    expect(host.querySelector<HTMLInputElement>('ox-community-feed-write .title input')?.value).toBe('Mudguards?');
    await press('Post');
    const post = feed.posts()[0];
    expect(post).toMatchObject({ kind: 'poll', author: ME, community: 'cycling', vote: 1 });
    expect(post.poll?.options).toHaveLength(2);
    expect(feed.place()).toEqual({ page: 'post', id: post.id });
    expect(drafts.all()).toEqual([]);
    expect(drafts.missing({ ...drafts.fresh('cycling'), kind: 'link', title: 'A', address: 'example' })).toContain('address');
  });

  it('posts a scheduled post when its moment comes', async () => {
    const { feed, drafts } = await open();
    vi.useFakeTimers();
    drafts.schedule({ ...drafts.fresh('plants'), title: 'Later' }, Date.now() + HOUR);
    expect(drafts.scheduled()).toHaveLength(1);
    vi.advanceTimersByTime(HOUR);
    expect(feed.posts()[0].title).toBe('Later');
    expect(drafts.scheduled()).toHaveLength(0);
  });

  it('answers in the tree, changes it, and leaves the replies when you delete it', async () => {
    const { host, press, feed, look } = await open();
    await look(() => feed.go({ page: 'post', id: 'fern' }));
    await press('Say something');
    expect(host.querySelector('ox-community-feed-comments ox-rich-text')).not.toBeNull();
    let id = '';
    await look(() => (id = feed.answer('fern', null, '<p>First</p>')));
    await look(() => feed.answer('fern', id, '<p>Second</p>'));
    await look(() => feed.editComment('fern', id, '<p>First, but better</p>'));
    expect(host.querySelector('ox-comment-tree')?.textContent).toContain('First, but better');
    await look(() => feed.removeComment('fern', id));
    expect(host.querySelector('ox-comment-tree')?.textContent).toContain('The writer deleted this comment.');
    expect(host.querySelector('ox-comment-tree')?.textContent).toContain('Second');
  });

  it('loads the replies that wait, and shows one thread', async () => {
    const { host, press, feed, look } = await open();
    await look(() => feed.go({ page: 'post', id: 'dunes' }));
    expect(host.textContent).not.toContain('The rabbits have been there');
    await press('2 more replies');
    await new Promise((done) => setTimeout(done, 500));
    await look(() => undefined);
    expect(host.textContent).toContain('The rabbits have been there');
    const comment = feed.post('dunes')!.comments.find((own) => own.author === 'joost')!;
    await look(() => feed.go({ page: 'post', id: 'dunes', comment: comment.id }));
    expect(host.textContent).toContain('You see one thread.');
    expect(host.querySelector('ox-comment-tree')?.textContent).not.toContain('Which path is this?');
  });

  it('empties the queue of a moderator, with a log and a way back', async () => {
    const { host, press, feed, look } = await open();
    await look(() => feed.go({ page: 'community', id: 'plants', part: 'queue' }));
    const before = feed.queue('plants').length;
    expect(host.querySelectorAll('ox-community-feed-queue li')).toHaveLength(before);
    await press('Remove');
    expect(document.body.textContent).toContain('Why do you remove it?');
    await look(() => feed.asking.set(null));
    await look(() => feed.judge({ post: 'spam-pots' }, 'It is an advertisement'));
    expect(feed.visible(feed.post('spam-pots')!)).toBe(false);
    expect(feed.log()[0].text).toContain('Best pots');
    await press('Undo');
    expect([feed.queue('plants').length, feed.log().length]).toEqual([before, 0]);
    await look(() => feed.judge({ post: 'spam-pots' }, null));
    expect(feed.queue('plants')).toHaveLength(before - 1);
  });

  it('makes a community you moderate, and a feed of your own', async () => {
    const { host, feed, look } = await open();
    const id = feed.create('Paper planes', 'Folded and thrown.', 205, true);
    await look(() => feed.go({ page: 'community', id, part: 'settings' }));
    expect(host.querySelector('ox-community-feed-settings')).not.toBeNull();
    await look(() => feed.keepFeed({ id: 'mine', name: 'Mine', communities: ['birds'] }));
    await look(() => feed.go({ page: 'feed', id: 'mine' }));
    expect(host.querySelector('h1')?.textContent).toBe('Mine');
    expect(feed.feed('mine').every((post) => post.community === 'birds')).toBe(true);
  });

  it('finds posts, comments, communities and people', async () => {
    const { host, feed, look } = await open();
    await look(() => feed.go({ page: 'search', query: 'dunes', tab: 'posts' }));
    await new Promise((done) => setTimeout(done, 400));
    await look(() => undefined);
    expect(titles(host)).toContain('Through the dunes in the last light');
    await look(() => feed.go({ page: 'search', query: 'plants', tab: 'communities' }));
    await new Promise((done) => setTimeout(done, 400));
    await look(() => undefined);
    expect(host.querySelector('ox-community-feed-search li')?.textContent).toContain('House plants');
  });

  it('goes and votes where the keys say, and opens what you hear about', async () => {
    const { page, feed, look } = await open();
    const type = (key: string) => look(() => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
    await type('j');
    const first = feed.feed('home')[0];
    await type('a');
    expect(feed.post(first.id)?.vote).toBe(1);
    await type('g');
    await type('p');
    expect(feed.place()).toEqual({ page: 'feed', id: 'popular' });
    await type('u');
    expect(feed.place()).toEqual({ page: 'feed', id: 'home' });
    await look(() => (page as unknown as { read(item: NewsItem): void }).read(feed.news()[0]));
    expect(feed.place()).toEqual({ page: 'post', id: 'fern' });
    expect(feed.unread()).toBe(1);
  });

  it('goes to somebody who is named in a comment', async () => {
    const { host, feed, look } = await open();
    const post = feed.feed('home')[0];
    const comment = feed.answer(post.id, null, '<p><span class="ox-rich-text-mention" data-type="mention" data-id="lena" data-label="lena" data-mention-suggestion-char="@">@lena</span> has seen it</p>');
    await look(() => feed.go({ page: 'post', id: post.id, comment }));
    await look(() => host.querySelector<HTMLElement>('ox-rich-text-view [role="link"]')!.click());
    expect(feed.place()).toMatchObject({ page: 'user', name: 'lena' });
  });
});
