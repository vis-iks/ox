import { By } from '@angular/platform-browser';
import { OxRichText } from 'optimus-ext/rich-text';
import { CodeHostPage } from '../templates/code-host';
import { Code } from '../templates/code-host/code';
import { Filters } from '../templates/code-host/filters';
import { blame, mergeTexts } from '../templates/code-host/git';
import { highlight } from '../templates/code-host/highlight';
import { markdownToHtml } from '../templates/code-host/markdown';
import type { Change, Place, Topic } from '../templates/code-host/model';
import { Pulls } from '../templates/code-host/pulls';
import { Repo } from '../templates/code-host/repo';
import { Runs, isBusy, statusOf } from '../templates/code-host/runs';
import { withLinks } from '../templates/code-host/text';
import { closedBy } from '../templates/code-host/text-tools';
import { Topics } from '../templates/code-host/topics';
import { openPage } from '../testing/page';

type Pull = Topic & { readonly change: Change };

async function open(place?: Place) {
  const own = await openPage(CodeHostPage);
  const { injector } = own.fixture.debugElement;
  const [repo, code, topics, pulls, runs, filters] = [injector.get(Repo), injector.get(Code), injector.get(Topics), injector.get(Pulls), injector.get(Runs), injector.get(Filters)];
  const go = async (next: Place) => {
    repo.go(next);
    await own.fixture.whenStable();
  };
  if (place) await go(place);
  const pull = (number: number) => topics.get(number) as Pull;
  /** Every run to its end. */
  const finish = async (work: () => void) => {
    vi.useFakeTimers();
    work();
    vi.advanceTimersByTime(20_000);
    vi.useRealTimers();
    await own.fixture.whenStable();
  };
  /** Types in the field of the page, not in Tiptap key by key. */
  const type = async (selector: string, text: string) => {
    const field = own.host.querySelector<HTMLInputElement>(selector)!;
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await own.fixture.whenStable();
  };
  const write = async (html: string) => {
    await vi.waitFor(() => expect(own.host.querySelector('ox-rich-text [contenteditable=true]')).not.toBeNull());
    own.fixture.debugElement.queryAll(By.directive(OxRichText)).at(-1)!.componentInstance.insertHtml(html);
    await own.fixture.whenStable();
  };
  /** The choices of a `p-selectbutton` are no real buttons. */
  const choose = async (text: string) => {
    [...own.host.querySelectorAll<HTMLElement>('p-togglebutton')].find((button) => button.textContent!.trim() === text)!.click();
    await own.fixture.whenStable();
  };
  return { ...own, choose, repo, code, topics, pulls, runs, filters, go, pull, finish, type, write };
}

describe('the code host', () => {
  afterEach(() => vi.useRealTimers());

  it('goes through folders to a file, picks a line, and says who wrote it', async () => {
    const { host, press, choose, repo, code } = await open();
    expect(host.querySelector('ox-code-host-folder')!.textContent).toContain('README.md');
    await press('src');
    await press('panel.css');
    await press('Line 3');
    expect(repo.place().lines).toEqual([3, 3]);
    await choose('Blame');
    const lines = blame(code.log(), code.head('main'), 'src/panel.css');
    expect([lines[2].author, lines[0].author]).toEqual(['robin', 'ada']);
    expect(host.querySelector('ox-code-host-lines .who')!.textContent).toContain('A panel at the side for the list');
  });

  it('changes a file on a new branch and opens a pull request for it', async () => {
    const { host, press, code, repo, topics, pulls, pull, type, fixture } = await open({ tab: 'code', path: 'src/theme.ts', view: 'edit' });
    await type('ox-code-host-file-editor textarea', `${code.files().get('src/theme.ts')}// Later more.\n`);
    await press('Commit changes');
    await vi.waitFor(() => expect(document.querySelector('#new')).not.toBeNull());
    document.querySelector<HTMLInputElement>('#new')!.click();
    await fixture.whenStable();
    document.querySelector<HTMLButtonElement>('.p-dialog button[type=submit]')!.click();
    await vi.waitFor(() => expect(repo.place()).toMatchObject({ tab: 'pulls', view: 'new', from: 'robin/update-theme.ts' }));
    await fixture.whenStable();
    expect(host.textContent).toContain('They fit together');
    await press('Create pull request');
    await vi.waitFor(() => expect(repo.place().topic).toBe(64));
    expect(pulls.comparison(pull(64)).files.map(({ path }) => path)).toEqual(['src/theme.ts']);
    expect(code.compare('main', 'robin/update-theme.ts').ahead).toBe(1);
    expect(topics.get(64)!.title).toBe('Update theme.ts');
  });

  it('makes, deletes and brings back a branch, and brings a deleted one back', async () => {
    const { code, repo } = await open({ tab: 'code', view: 'branches' });
    expect([code.nameProblem('main'), code.nameProblem('two words'), code.nameProblem('new-one')]).toEqual([expect.any(String), expect.any(String), null]);
    code.createBranch('new-one', 'marker-cache');
    expect(code.head('new-one')).toBe(code.head('marker-cache'));
    code.deleteBranch('new-one');
    expect(code.isBranch('new-one')).toBe(false);
    repo.message()!.action!.run();
    expect(code.isBranch('new-one')).toBe(true);
  });

  it('finds issues by words, labels and people, and closes some of them at once', async () => {
    const { filters, topics, repo, fixture, host, press } = await open({ tab: 'issues' });
    filters.set({ words: 'author:sam label:bug' });
    expect(filters.shown().map(({ number }) => number)).toEqual([55, 51]);
    filters.clear();
    filters.set({ labels: ['speed'] });
    await fixture.whenStable();
    for (const box of [...host.querySelectorAll<HTMLInputElement>('ox-code-host-row input')].slice(0, 2)) box.click();
    await fixture.whenStable();
    await press('Close');
    expect([topics.get(54)!.state, topics.get(45)!.state]).toEqual(['closed', 'closed']);
    repo.message()!.action!.run();
    expect(topics.get(54)!.state).toBe('open');
  });

  it('writes an issue from a template and shows what looks like it', async () => {
    const { host, press, type, write, repo, topics } = await open({ tab: 'issues', view: 'new' });
    host.querySelector<HTMLElement>('.kinds button')!.click();
    await vi.waitFor(() => expect(host.querySelector('#issue-title')).not.toBeNull());
    await type('#issue-title', 'The search box jumps again');
    expect(host.textContent).toContain('The search box jumps when it gets the focus');
    await write('<p>As in #42.</p>');
    await press('Create issue');
    await vi.waitFor(() => expect(repo.place()).toEqual({ tab: 'issues', topic: 64 }));
    expect(topics.get(64)).toMatchObject({ labels: ['bug'], state: 'open' });
    expect(repo.drafts.size).toBe(0);
  });

  it('answers an issue, keeps the draft, and writes down what happens to it', async () => {
    const { host, press, write, go, topics } = await open({ tab: 'issues', topic: 62 });
    await write('<p>Found it.</p>');
    await go({ tab: 'code' });
    await go({ tab: 'issues', topic: 62 });
    await vi.waitFor(() => expect(host.querySelector('ox-rich-text')!.textContent).toContain('Found it.'));
    await press('Comment and close');
    topics.tag(62, ['bug']);
    topics.rename(62, 'Arrow keys skip a place');
    topics.setState(62, 'open');
    const entries = topics.get(62)!.entries.slice(-5);
    expect(entries.map((entry) => entry.text ?? entry.html)).toEqual(['<p>Found it.</p>', 'closed this as done', 'removed the label Accessibility', 'changed the title, it was “Arrow keys jump two places in the list”', 'opened this again']);
  });

  it('edits, deletes and brings back a comment, and deletes a label everywhere', async () => {
    const { topics, repo } = await open({ tab: 'issues', topic: 57 });
    const { id } = topics.get(57)!.entries[1];
    topics.edit(57, id, '<p>Changed.</p>');
    topics.remove(57, id);
    expect(topics.get(57)!.entries.some((entry) => entry.id === id)).toBe(false);
    repo.message()!.action!.run();
    expect(topics.get(57)!.entries[1]).toMatchObject({ id, html: '<p>Changed.</p>', edited: true });
    topics.removeLabel(topics.label('design')!);
    expect(topics.get(57)!.labels).toEqual([]);
    repo.message()!.action!.run();
    expect(topics.get(57)!.labels).toEqual(['design']);
  });

  it('reviews line by line, takes over a suggestion, and sends it all at once', async () => {
    const { pulls, pull, code } = await open({ tab: 'pulls', topic: 59, view: 'files' });
    pulls.thread(59, 'tests/markers.test.ts', { side: 'new', line: 4 }, '<p>Why this one?</p>', true);
    expect(pull(59).change.threads.at(-1)!.pending).toBe(true);
    pulls.apply(59, 't2');
    expect(code.filesOf('marker-cache').get('src/markers.ts')).toContain('// by colour');
    expect(pull(59).change.threads.find(({ id }) => id === 't2')).toMatchObject({ resolved: true, applied: true });
    pulls.review(59, 'changes', '');
    expect(pull(59).change.threads.some(({ pending }) => pending)).toBe(false);
    expect(pulls.blocked(pull(59))).toContain('Someone asked for changes.');
  });

  it('runs a failed check again, merges, closes the issue it names, and takes it back', async () => {
    const { pulls, pull, runs, topics, code, finish } = await open({ tab: 'pulls', topic: 58 });
    expect(pulls.blocked(pull(58))).toEqual(['A check failed.']);
    await finish(() => runs.rerun(pulls.run(pull(58))!.id, true));
    expect(pulls.blocked(pull(58))).toEqual([]);
    const before = code.filesOf('main').get('src/panel.ts');
    pulls.merge(58, 'squash', 'Keep the search in view (#58)', '');
    expect([topics.get(58)!.state, topics.get(57)!.state]).toEqual(['merged', 'closed']);
    expect(code.filesOf('main').get('src/panel.ts')).toContain('function head(');
    const revert = pulls.revert(58);
    pulls.merge(revert, 'merge', 'Take it back', '');
    expect(code.filesOf('main').get('src/panel.ts')).toBe(before);
    expect(code.filesOf('main').has('tests/panel.test.ts')).toBe(false);
  });

  it('puts every commit on top with a rebase, also when the other branch went on', async () => {
    const { pulls, code } = await open();
    pulls.merge(59, 'rebase', '', '');
    expect(code.commits('main').slice(0, 2).map(({ message }) => message).sort()).toEqual(['Keep a marker once it is drawn', 'Test that a colour is drawn once']);
    expect(code.filesOf('main').get('src/camera.ts')).toContain('get state()');
  });

  it('solves a conflict by picking a side', async () => {
    const { pulls, pull, code, press, choose } = await open({ tab: 'pulls', topic: 60 });
    expect(pulls.conflicts(pull(60))).toEqual(['src/panel.css']);
    await press('Resolve');
    await choose('Keep panel-on-a-phone');
    await press('Commit this');
    await vi.waitFor(() => expect(pulls.conflicts(pull(60))).toEqual([]));
    expect(code.compare('main', 'panel-on-a-phone').behind).toBe(0);
    expect(code.filesOf('panel-on-a-phone').get('src/panel.css')).toContain('max-height: 60%');
  });

  it('starts a run by hand, cancels it, and fails the checks on a mistake', async () => {
    const { runs, code, finish } = await open({ tab: 'runs' });
    const id = runs.start('Nightly', 'by hand', 'main', code.head('main'), 'Nightly on main');
    expect(isBusy(runs.get(id)!)).toBe(true);
    runs.cancel(id);
    expect(statusOf(runs.get(id)!)).toBe('skipped');
    await finish(() => code.commit('main', { message: 'Oops', changes: { 'src/theme.ts': 'export function broken() {\n' } }));
    expect(runs.of(code.head('main'))!.jobs.find(({ name }) => name === 'Types')!.status).toBe('failed');
  });

  it('goes anywhere by keyboard', async () => {
    const { repo, fixture } = await open();
    const key = (name: string, more: KeyboardEventInit = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...more }));
    key('g');
    key('p');
    expect(repo.place()).toEqual({ tab: 'pulls' });
    key('c');
    expect(repo.place()).toEqual({ tab: 'issues', view: 'new' });
    key('k', { ctrlKey: true });
    await fixture.whenStable();
    await vi.waitFor(() => expect(document.querySelector('[role=dialog]')).not.toBeNull());
  });

  it('only deletes the repository after its name is typed', async () => {
    const { repo, press, fixture, host } = await open({ tab: 'settings', section: 'danger' });
    await press('Delete');
    const field = await vi.waitFor(() => document.querySelector<HTMLInputElement>('#typed')!);
    const button = () => [...document.querySelectorAll<HTMLButtonElement>('.p-dialog button')].find((own) => own.textContent!.trim() === 'Delete this repository')!;
    expect(button().disabled).toBe(true);
    field.value = 'canal-street/town-map';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    button().click();
    await fixture.whenStable();
    expect(repo.deleted()).toBe(true);
    expect(host.textContent).toContain('The repository is deleted');
  });

  it('reads text: links, closing words, Markdown, colours and merges', () => {
    expect(withLinks('<p>See #5, @ada and <code>#5</code>, not #9</p>', (number) => number === 5)).toBe('<p>See <a href="#5">#5</a>, <a href="@ada" class="ox-rich-text-mention">@ada</a> and <code>#5</code>, not #9</p>');
    expect(closedBy('<li>Done</li><p>Closes #5, fixes #6</p>')).toEqual([5, 6]);
    expect(markdownToHtml('# A & B\n\n- one\n- `<b>`')).toBe('<h1>A &amp; B</h1><ul><li><p>one</p></li><li><p><code>&lt;b&gt;</code></p></li></ul>');
    expect(markdownToHtml('[x](javascript:alert(1))')).not.toContain('javascript');
    expect(highlight("const a = 'b'; // c", 'x.ts')[0].filter(({ tone }) => tone !== 'plain').map(({ tone }) => tone)).toEqual(['keyword', 'string', 'comment']);
    expect(mergeTexts('a\nb\nc\n', 'A\nb\nc\n', 'a\nb\nC\n')).toBe('A\nb\nC\n');
    expect(mergeTexts('a\nb\n', 'x\nb\n', 'y\nb\n')).toBeNull();
  });
});
