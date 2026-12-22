import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Optimus } from '@openng/optimus-ui/config';
import { type CommentLinkEvent, type CommentReplyEvent, OxComment, OxCommentActions, OxCommentComposer, OxCommentMeta, OxCommentTree } from './comment-tree';
import { type CommentItem, buildCommentTree, commentIsFolded, continuesElsewhere, toggleId } from './comment-tree-model';

const entries = [
  { id: 'a', parentId: null },
  { id: 'b', parentId: 'a' },
  { id: 'c', parentId: 'b' },
  { id: 'd', parentId: null },
  { id: 'e', parentId: 'a' },
  { id: 'orphan', parentId: 'gone' },
];

describe('comment tree model', () => {
  it('nests replies under their parents, siblings in the given order', () => {
    const tree = buildCommentTree(entries);
    expect(tree.map((node) => node.entry.id)).toEqual(['a', 'd']);
    expect(tree[0].children.map((node) => node.entry.id)).toEqual(['b', 'e']);
    expect(tree[0].children[0].children[0].depth).toBe(2);
  });

  it('counts every reply below a comment', () => {
    const tree = buildCommentTree(entries);
    expect(tree[0].descendants).toBe(3);
    expect(tree[1].descendants).toBe(0);
  });

  it('starts at a focused comment', () => {
    const tree = buildCommentTree(entries, 'b');
    expect(tree).toHaveLength(1);
    expect(tree[0].depth).toBe(0);
    expect(tree[0].children[0].entry.id).toBe('c');
  });

  it('leaves out comments whose parent is missing', () => {
    expect(JSON.stringify(buildCommentTree(entries))).not.toContain('orphan');
  });

  it('flips a comment from its starting fold state, and leaves the set it was given alone', () => {
    const none: ReadonlySet<string> = new Set();
    expect(commentIsFolded({ id: 'a' }, none)).toBe(false);
    expect(commentIsFolded({ id: 'a', collapsed: true }, none)).toBe(true);
    const toggled = toggleId(none, 'a');
    expect(none.size).toBe(0);
    expect(commentIsFolded({ id: 'a' }, toggled)).toBe(true);
    expect(commentIsFolded({ id: 'a', collapsed: true }, toggled)).toBe(false);
    expect(toggleId(toggled, 'a').size).toBe(0);
  });

  it('continues elsewhere only past the depth with a link', () => {
    expect(continuesElsewhere(1, 3, true)).toBe(false);
    expect(continuesElsewhere(2, 3, true)).toBe(true);
    expect(continuesElsewhere(2, 3, false)).toBe(false);
  });
});

const item = (id: string, parentId: string | null, extra: Partial<CommentItem> = {}): CommentItem => ({ id, parentId, author: `user-${id}`, body: `Text ${id}`, time: '1 h ago', ...extra });
const COMMENTS: readonly CommentItem[] = [
  item('a', null, { authorHref: '/u/a', tags: [{ label: 'OP', tone: 'primary' }], summary: '3 points' }),
  item('b', 'a'),
  item('c', 'b'),
  item('d', null, { collapsed: true, author: null, notice: { icon: 'pi pi-trash', text: 'Deleted' }, body: null }),
  item('e', 'd'),
];

@Component({
  imports: [OxCommentTree, OxComment, OxCommentMeta, OxCommentActions, OxCommentComposer],
  template: `
    <ox-comment-tree [comments]="comments">
      <ng-template oxComment let-view><b class="mine">{{ view.entry.body }}</b></ng-template>
      <ng-template oxCommentMeta let-view><i class="meta">{{ view.replies }}</i></ng-template>
      <ng-template oxCommentActions let-view><button type="button" class="own-action" (click)="view.reply()" [textContent]="'Mine'"></button></ng-template>
      <ng-template oxCommentComposer let-view>
        <button type="button" class="own-send" (click)="view.submit('hello')" [textContent]="'Send'"></button>
        <button type="button" class="own-cancel" (click)="view.cancel()" [textContent]="'Close'"></button>
      </ng-template>
    </ox-comment-tree>
  `,
})
class Slots {
  readonly comments = COMMENTS;
}

@Component({
  imports: [OxCommentTree],
  template: `<ox-comment-tree [comments]="comments" [(replyingTo)]="replyingTo" (onSubmit)="sent.push($event)" />`,
})
class Replying {
  readonly comments = COMMENTS;
  readonly replyingTo = signal<string | null>(null);
  readonly sent: CommentReplyEvent[] = [];
}

describe('OxCommentTree', () => {
  beforeEach(() => TestBed.resetTestingModule());

  function render(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(OxCommentTree);
    for (const [name, value] of Object.entries({ comments: COMMENTS, ...inputs })) fixture.componentRef.setInput(name, value);
    fixture.detectChanges();
    return fixture;
  }

  it('nests replies with a line per level and names each comment', () => {
    const fixture = render({ pt: { root: { 'data-x': 'y' } } });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.getAttribute('data-x')).toBe('y');
    expect(host.getAttribute('role')).toBe('region');
    expect(host.getAttribute('aria-label')).toBe('Comments');
    expect(host.querySelectorAll('article').length).toBe(4);
    expect(host.querySelectorAll('.ox-comment-tree-item-nested').length).toBe(2);
    const first = host.querySelector('article')!;
    expect(first.id).toBe('comment-a');
    expect(first.getAttribute('aria-label')).toBe('user-a, 1 h ago');
    expect(first.querySelector('a.ox-comment-tree-author')?.getAttribute('href')).toBe('/u/a');
    expect(first.querySelector('.ox-comment-tree-tag-primary')?.textContent).toBe('OP');
    expect(host.querySelector('#comment-c')?.closest('li')?.parentElement?.closest('li')?.querySelector('article')?.id).toBe('comment-b');
    fixture.destroy();
  });

  it('folds a branch to one line with its reply count, by a button that says what it does', () => {
    const fixture = render();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = () => host.querySelector<HTMLButtonElement>('#comment-a .ox-comment-tree-head button')!;
    expect(toggle().getAttribute('aria-label')).toBe('Collapse thread');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    const folds: boolean[] = [];
    fixture.componentInstance.onToggle.subscribe((event) => folds.push(event.folded));
    toggle().click();
    fixture.detectChanges();
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(toggle().getAttribute('aria-label')).toBe('Expand thread');
    expect(host.querySelector('#comment-a .ox-comment-tree-body')).toBeNull();
    expect(host.querySelector('#comment-b')).toBeNull();
    expect(host.querySelector('#comment-a .ox-comment-tree-head')?.textContent).toContain('3 points');
    expect(host.querySelector('#comment-a .ox-comment-tree-head')?.textContent).toContain('2 replies');
    toggle().click();
    fixture.detectChanges();
    expect(host.querySelector('#comment-c')).not.toBeNull();
    expect(folds).toEqual([true, false]);
    fixture.destroy();
  });

  it('starts a collapsed comment folded and shows a note for a deleted author', () => {
    const fixture = render({ comments: [COMMENTS[3], COMMENTS[4]] });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('#comment-d .ox-comment-tree-body')).toBeNull();
    expect(host.querySelector('#comment-d .ox-comment-tree-head')?.textContent).toContain('[deleted]');
    host.querySelector<HTMLButtonElement>('#comment-d button')!.click();
    fixture.detectChanges();
    expect(host.querySelector('#comment-d .ox-comment-tree-notice')?.textContent?.trim()).toBe('Deleted');
    expect(host.querySelector('#comment-d > .ox-comment-tree-body .ox-comment-tree-text')).toBeNull();
    fixture.destroy();
  });

  it('ends a branch in a link past the depth, and reports link clicks without a router', () => {
    const fixture = render({ maxDepth: 2, threadHref: (entry: CommentItem) => `/thread/${entry.id}` });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('#comment-c')).toBeNull();
    const more = host.querySelector<HTMLAnchorElement>('#comment-b a.ox-comment-tree-continue')!;
    expect(more.getAttribute('href')).toBe('/thread/b');
    expect(more.textContent).toContain('Continue this thread (1 replies)');
    const links: CommentLinkEvent[] = [];
    fixture.componentInstance.onLink.subscribe((event) => {
      event.event.preventDefault();
      links.push(event);
    });
    more.click();
    host.querySelector<HTMLAnchorElement>('#comment-a a.ox-comment-tree-link')!.click();
    host.querySelector<HTMLAnchorElement>('#comment-a a.ox-comment-tree-author')!.click();
    expect(links.map((link) => [link.entry.id, link.part, link.href])).toEqual([
      ['b', 'continue', '/thread/b'],
      ['a', 'permalink', '/thread/a'],
      ['a', 'author', '/u/a'],
    ]);
    fixture.destroy();
  });

  it('starts at a focused comment', () => {
    const fixture = render({ focusId: 'b' });
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(2);
    expect(fixture.nativeElement.querySelectorAll('.ox-comment-tree-item-nested').length).toBe(1);
    expect(fixture.nativeElement.querySelector('article')?.id).toBe('comment-b');
    fixture.destroy();
  });

  it('opens the default composer under a comment, sends the text and closes', () => {
    const fixture = TestBed.createComponent(Replying);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector<HTMLButtonElement>('#comment-b .ox-comment-tree-actions button')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.replyingTo()).toBe('b');
    const area = host.querySelector<HTMLTextAreaElement>('#comment-b textarea')!;
    expect(area.placeholder).toBe('Reply to user-b…');
    const send = host.querySelector<HTMLButtonElement>('#comment-b .ox-comment-tree-composer-actions button')!;
    expect(send.disabled).toBe(true);
    area.value = '  Thanks  ';
    area.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    send.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.sent).toEqual([{ parentId: 'b', body: 'Thanks' }]);
    expect(host.querySelector('textarea')).toBeNull();
    expect(fixture.componentInstance.replyingTo()).toBeNull();
    fixture.destroy();
  });

  it('closes the composer with Escape, and has no Reply where a comment cannot be answered', () => {
    const fixture = render({ comments: [item('a', null, { canReply: false }), item('b', null)], replyingTo: 'b' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('#comment-a .ox-comment-tree-actions button')).toBeNull();
    const area = host.querySelector<HTMLTextAreaElement>('#comment-b textarea')!;
    area.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(host.querySelector('textarea')).toBeNull();
    fixture.destroy();
  });

  it('reads its words from the Optimus translation', () => {
    const fixture = TestBed.createComponent(OxCommentTree);
    TestBed.inject(Optimus).setTranslation({ oxCommentTreeEmpty: 'Nog geen reacties.', aria: { oxCommentTreeLabel: 'Reacties' } } as never);
    fixture.componentRef.setInput('comments', []);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.ox-comment-tree-empty')?.textContent).toBe('Nog geen reacties.');
    expect(host.getAttribute('aria-label')).toBe('Reacties');
    fixture.destroy();
  });

  it('replaces only the part a slot is for; the fold, header and replies stay', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect([...host.querySelectorAll('.mine')].map((e) => e.textContent)).toEqual(['Text a', 'Text b', 'Text c']);
    expect(host.querySelector('#comment-a .meta')?.textContent).toBe('2');
    expect(host.querySelectorAll('article').length).toBe(4);
    expect(host.querySelectorAll('.ox-comment-tree-head button').length).toBe(4);
    expect(host.querySelector('.ox-comment-tree-text')).toBeNull();
    expect(host.querySelector('.ox-comment-tree-actions button.own-action')).not.toBeNull();
    expect(host.querySelector('.ox-comment-tree-link')).toBeNull();
    // the folded comment shows its header extras
    expect(host.querySelector('#comment-d .meta')?.textContent).toBe('1');
    fixture.destroy();
  });

  it('opens a composer of your own with reply() and sends through submit()', () => {
    const fixture = TestBed.createComponent(Slots);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const tree = fixture.debugElement.children[0].componentInstance as OxCommentTree;
    const sent: CommentReplyEvent[] = [];
    tree.onSubmit.subscribe((event) => sent.push(event));
    host.querySelector<HTMLButtonElement>('#comment-b .own-action')!.click();
    fixture.detectChanges();
    expect(host.querySelector('textarea')).toBeNull();
    expect(host.querySelector('#comment-b .own-send')).not.toBeNull();
    host.querySelector<HTMLButtonElement>('#comment-b .own-send')!.click();
    fixture.detectChanges();
    expect(sent).toEqual([{ parentId: 'b', body: 'hello' }]);
    expect(host.querySelector('.own-send')).toBeNull();
    fixture.destroy();
  });
});
