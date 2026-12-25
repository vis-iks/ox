import { PhotoFeedPage } from '../templates/photo-feed';
import { PhotoCreate } from '../templates/photo-feed/create';
import { SAMPLES } from '../templates/photo-feed/data';
import { By } from '@angular/platform-browser';
import { openPage } from '../testing/page';

/** The photo app: looking, talking, following and posting. */
describe('the photo feed app', () => {
  afterEach(() => vi.useRealTimers());

  async function open() {
    const opened = await openPage(PhotoFeedPage);
    return { ...opened, store: opened.page.store };
  }

  it('likes with a double click, and only likes', async () => {
    const { store, host, fixture } = await open();
    const post = store.feed().find((own) => !own.liked)!;
    const strip = host.querySelector(`[aria-label="Photo by ${store.person(post.by).name}"] .strip`)!;
    strip.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    strip.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await fixture.whenStable();
    expect(store.posts().find((own) => own.id === post.id)).toMatchObject({ liked: true, likes: post.likes + 1 });
  });

  it('puts a comment under a photo, and gets an answer under it', async () => {
    const { store } = await open();
    vi.useFakeTimers();
    store.comment(store.posts().find((own) => own.id === 'hills')!, '<p>So green! #hills</p>');
    const mine = store.posts().find((own) => own.id === 'hills')!.comments.at(-1)!;
    expect(mine.html).toContain('data-id="hills"');
    vi.advanceTimersByTime(7000);
    expect(store.posts().find((own) => own.id === 'hills')!.comments.at(-1)).toMatchObject({ by: 'ines', under: mine.id });
    expect(store.news()[0]).toMatchObject({ kind: 'comment', by: 'ines' });
  });

  it('shows the photos of somebody closed after they let you in', async () => {
    const { store, host, fixture } = await open();
    store.visit('cleo');
    await fixture.whenStable();
    expect(host.textContent).toContain('Only for followers');
    vi.useFakeTimers();
    store.follow('cleo');
    expect(store.relation('cleo')).toBe('Asked');
    vi.advanceTimersByTime(8000);
    vi.useRealTimers();
    await fixture.whenStable();
    expect(store.relation('cleo')).toBe('Following');
    expect(host.querySelectorAll('ox-photo-tiles button').length).toBe(1);
  });

  it('goes to a tag from a caption, and back', async () => {
    const { store, host, fixture, press } = await open();
    [...host.querySelectorAll<HTMLElement>('[role="link"]')].find((link) => link.textContent === '#harbour')!.click();
    await fixture.whenStable();
    expect(store.place()).toEqual({ page: 'tag', id: 'harbour' });
    expect(host.querySelectorAll('ox-photo-tiles button').length).toBe(3);
    await press('Back');
    expect(store.place().page).toBe('feed');
  });

  it('plays the stories one after the other, and yours says who saw it', async () => {
    const { store, fixture } = await open();
    store.play('mei');
    await fixture.whenStable();
    expect(store.seen().has('s-mei-1')).toBe(true);
    expect(store.row().map((story) => story.by).at(0)).toBe('me');
    store.playing.set(null);
    store.addSlide(SAMPLES[0]);
    expect(store.storyOf('me')?.slides.length).toBe(2);
    store.dropSlide(store.storyOf('me')!.slides[1]);
    store.notice()?.action?.run();
    expect(store.storyOf('me')?.slides.length).toBe(2);
  });

  it('posts a photo that was cut and coloured', async () => {
    const { store, fixture } = await open();
    store.creating.set('post');
    await fixture.whenStable();
    const create = fixture.debugElement.query(By.directive(PhotoCreate)).componentInstance as PhotoCreate & { next(): Promise<void>; ratio: { set(value: number): void } };
    create.toggle(SAMPLES[1]);
    create.toggle(SAMPLES[2]);
    await create.next();
    create.ratio.set(4 / 5);
    await fixture.whenStable();
    await create.next();
    create.caption.set('<p>Two of them #sea</p>');
    await create.share();
    const [post] = store.feed();
    expect(post).toMatchObject({ by: 'me', ratio: 4 / 5 });
    expect(post.pictures.map((picture) => picture.src.slice(0, 5))).toEqual(['blob:', 'blob:']);
    expect(store.tags().find((tag) => tag.tag === 'sea')?.count).toBe(3);
  });

  it('sends a photo to somebody, who answers', async () => {
    const { store } = await open();
    vi.useFakeTimers();
    store.send(store.chatWith(['bo']), { post: 'roofs' });
    vi.advanceTimersByTime(5000);
    const chat = store.chats()[0];
    expect([chat.people, chat.messages.map((message) => message.post ?? message.authorId), chat.unread]).toEqual([['bo'], ['roofs', 'bo'], 1]);
  });

  it('saves in a collection, archives, and blocks', async () => {
    const { store } = await open();
    const post = store.posts().find((own) => own.id === 'plate')!;
    store.collect(post, [store.addCollection('Summer')]);
    expect(store.saved()).toContain('plate');
    store.archive(store.posts().find((own) => own.id === 'mine-1')!);
    expect(store.visible().some((own) => own.id === 'mine-1')).toBe(false);
    store.block('tom');
    expect(store.feed().some((own) => own.by === 'tom')).toBe(false);
    store.notice()?.action?.run();
    expect(store.feed().some((own) => own.by === 'tom')).toBe(true);
  });
});
