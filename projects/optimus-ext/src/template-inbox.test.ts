import { parseQuery } from 'optimus-ext/query';
import { InboxPage } from '../templates/inbox';
import { openPage } from '../testing/page';

/** The mail app, from the first key to the answer that comes in. */
describe('the inbox app', () => {
  afterEach(() => vi.useRealTimers());

  async function open() {
    const opened = await openPage(InboxPage);
    const { page, fixture } = opened;
    const key = async (...keys: string[]) => {
      for (const one of keys) page.key(new KeyboardEvent('keydown', { key: one }));
      await fixture.whenStable();
    };
    return { ...opened, mailbox: page.mailbox, key };
  }
  const written = (html: string) => ({ to: [{ id: 'bo', name: 'Bo Janssen', email: 'bo@canalstreet.example' }], subject: 'Trains', html });

  it('goes through the list by keyboard, and takes it back', async () => {
    const { mailbox, key } = await open();
    const [first, second] = mailbox.shown();
    await key('e');
    expect(mailbox.openId()).toBe(second.id);
    expect(mailbox.shown().map((item) => item.id)).not.toContain(first.id);
    await key('z');
    expect(mailbox.openId()).toBe(first.id);
    await key('t');
    expect(mailbox.items().find((item) => item.id === mailbox.open()?.linkId)?.title).toBe(first.title);
    await key('g', 's');
    expect(mailbox.box()).toBe('starred');
  });

  it('sorts out several at once', async () => {
    const { mailbox, key, press, host } = await open();
    const ids = mailbox.shown().slice(0, 2).map((item) => item.id);
    ids.forEach((id) => mailbox.toggle(id));
    await key('#');
    expect(mailbox.itemsIn('trash').map((item) => item.id)).toEqual(expect.arrayContaining(ids));
    expect(host.querySelector('ox-snackbar')?.textContent).toContain('2 things in the bin');
    await press('Undo');
    expect(mailbox.itemsIn('inbox').map((item) => item.id)).toEqual(expect.arrayContaining(ids));
  });

  it('finds by who it is from and what it has', async () => {
    const { mailbox, fixture } = await open();
    mailbox.query.set(parseQuery('has:invitation'));
    await fixture.whenStable();
    expect(mailbox.shown().length).toBeGreaterThan(0);
    expect(mailbox.shown().every((item) => item.letters.some((letter) => letter.invite))).toBe(true);
    mailbox.query.set(parseQuery('from:nora has:file'));
    expect(mailbox.shown().map((item) => item.id)).toContain('contract');
    expect(mailbox.shown().every((item) => mailbox.who(item).includes('Nora'))).toBe(true);
  });

  it('sends a mail you can take back, and gets an answer', async () => {
    const { mailbox, fixture } = await open();
    const draft = mailbox.write('new', undefined, undefined, written('<p>Which one do we take?</p>'));
    vi.useFakeTimers();
    mailbox.send(draft);
    mailbox.notice()!.action!.run();
    expect(mailbox.writingId()).toBe(draft.id);
    vi.advanceTimersByTime(20000);
    expect(mailbox.itemsIn('sent').some((item) => item.title === 'Trains')).toBe(false);

    mailbox.send(mailbox.drafts()[0]);
    vi.advanceTimersByTime(7000);
    const sent = mailbox.itemsIn('sent').find((item) => item.title === 'Trains')!;
    expect(sent.letters[0].html).toContain('Robin');
    vi.advanceTimersByTime(10000);
    vi.useRealTimers();
    await fixture.whenStable();
    const answered = mailbox.items().find((item) => item.id === sent.id)!;
    expect([answered.letters.length, answered.folder, answered.unread]).toEqual([2, 'inbox', true]);
  });

  it('keeps what you began, and plans what goes out later', async () => {
    const { mailbox } = await open();
    const item = mailbox.itemsIn('inbox').find((own) => own.kind === 'mail')!;
    const answer = mailbox.write('replyAll', item);
    expect(mailbox.draftsIn('drafts')).toEqual([]);
    mailbox.changeDraft(answer.id, { html: '<p>Fine.</p>' });
    expect(mailbox.write('reply', item).id).toBe(answer.id);
    expect(mailbox.draftsIn('drafts').length).toBe(1);
    mailbox.schedule(mailbox.drafts()[0], Date.now() + 86_400_000);
    expect([mailbox.draftsIn('drafts').length, mailbox.draftsIn('scheduled').length]).toEqual([0, 1]);
  });

  it('answers by itself while you are away', async () => {
    const { mailbox } = await open();
    mailbox.settings.update((settings) => ({ ...settings, away: true, awayText: '<p>Back on Monday.</p>' }));
    mailbox.receive('contract', { id: 'new', from: 'nora', to: ['me'], at: Date.now(), html: '<p>And?</p>' });
    expect(mailbox.items().find((item) => item.id === 'contract')!.letters.slice(-2).map((letter) => letter.html)).toEqual(['<p>And?</p>', '<p>Back on Monday.</p>']);
  });

  it('warns about a forgotten attachment', async () => {
    const { mailbox, fixture, host, press } = await open();
    mailbox.write('new', undefined, undefined, written('<p>See the attachment.</p>'));
    await fixture.whenStable();
    await press('Send');
    expect(host.querySelector('.window')?.textContent).toContain('there is none');
    await press('Send anyway');
    expect(mailbox.writingId()).toBeNull();
  });

  it('answers an invitation, and adds a label of your own', async () => {
    const { mailbox, fixture, host } = await open();
    const item = mailbox.items().find((own) => own.letters.some((letter) => letter.invite))!;
    mailbox.show(item.id);
    await fixture.whenStable();
    [...host.querySelectorAll<HTMLElement>('.invite p-togglebutton')].find((button) => button.textContent?.includes('Yes'))!.click();
    expect(mailbox.open()?.letters.find((letter) => letter.invite)?.invite?.answer).toBe('yes');
    const label = mailbox.addLabel('Garden');
    mailbox.setLabels([item.id], [label]);
    mailbox.go(`label:${label}`);
    expect(mailbox.shown().map((own) => own.id)).toEqual([item.id]);
  });
});
