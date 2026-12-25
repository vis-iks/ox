import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Message } from '@openng/optimus-ui/message';
import { OxInlineEdit } from 'optimus-ext/inline-edit';
import { Editor } from './editor';
import { Fields } from './fields';
import { Issues } from './issues';
import { LinksList } from './links-list';
import { LOOK } from './look';
import { ME } from './model';
import { KINDS, WORK_KINDS } from './names';
import { IssueLinkTo, KindIcon } from './parts';
import { PartsList } from './parts-list';
import { Pick } from './pick';
import { Project } from './project';
import { Talk } from './talk';
import { TextView } from './text';
import { copyText } from './words';

/** One issue, beside the page or as a page of its own. The fields go to the side as soon as there is room. */
@Component({
  selector: 'ox-tracker-issue',
  imports: [Button, Editor, Fields, IssueLinkTo, KindIcon, LinksList, Menu, Message, OxInlineEdit, PartsList, Pick, Talk, TextView],
  template: `
    @if (issue(); as own) {
      <header class="line">
        <nav class="line grow small muted" aria-label="Where it belongs">
          @if (above(); as above) { <ox-tracker-kind class="above" [kind]="above.kind" /><a class="link cut above" [oxIssue]="above.key" [title]="above.title">{{ above.title }}</a><span class="above" aria-hidden="true">/</span> }
          <ox-tracker-kind [kind]="own.kind" /><span class="key">{{ own.key }}</span>
        </nav>
        <span class="line acts">
          <ng-content select="ox-pager-stepper" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="own.watched ? 'pi pi-eye' : 'pi pi-eye-slash'" [ariaLabel]="own.watched ? 'Stop watching' : 'Watch'" [title]="own.watched ? 'You hear what happens here' : 'You hear nothing of this'" (onClick)="issues.watch(own.key)" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-link" ariaLabel="Copy the link" title="Copy the link" (onClick)="copyLink()" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-h" ariaLabel="More" title="More" (onClick)="menu.toggle($event)" />
          <p-menu #menu [popup]="true" appendTo="body" [model]="more()" />
          <ng-content />
        </span>
      </header>
      <div class="columns">
        <div class="stack main">
          <h2><ox-inline-edit ariaLabel="Title" [value]="own.title" (onCommit)="rename($event)" /></h2>
          <div class="line wrap">
            <ox-tracker-pick class="status" field="status" [issue]="own" />
            @if (own.assignee !== me) { <p-button size="small" severity="secondary" [text]="true" icon="pi pi-user-plus" label="Take it" (onClick)="issues.set([own.key], { assignee: me }, own.key + ' is yours')" /> }
          </div>
          @if (own.flagged) { <p-message severity="warn" icon="pi pi-flag-fill"><span class="line wrap"><span>Flagged: it cannot go on.</span><p-button size="small" severity="secondary" [text]="true" label="Take the flag off" (onClick)="issues.change([own.key], { flagged: false })" /></span></p-message> }
          @if (blocker(); as other) { <p-message severity="error" icon="pi pi-ban"><span>It has to wait for <a [oxIssue]="other.key">{{ other.key }}</a>, {{ other.title }}.</span></p-message> }
          <section class="stack tight" aria-label="Text">
            @if (writing()) {
              <ox-tracker-editor closable focused optional send="Save" label="Text" placeholder="What is it about, and when is it ready?" [key]="'text-' + own.key" [start]="own.html" (sent)="write($event)" (left)="writing.set(false)" />
            } @else if (own.html) {
              <div class="text"><ox-tracker-text class="grow" [html]="own.html" /><p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-pencil" ariaLabel="Change the text" title="Change the text" (onClick)="writing.set(true)" /></div>
            } @else { <div><p-button size="small" severity="secondary" [outlined]="true" icon="pi pi-align-left" label="Write what it is about" (onClick)="writing.set(true)" /></div> }
          </section>
          @if (own.kind !== 'part') { <ox-tracker-parts [issue]="own" /> }
          @if (own.kind !== 'part' && own.kind !== 'epic') { <ox-tracker-links [issue]="own" /> }
          <ox-tracker-talk class="talk" [issue]="own" />
        </div>
        <ox-tracker-fields class="side" role="complementary" aria-label="Details" [issue]="own" />
      </div>
    }
  `,
  styles: [
    LOOK,
    `
      :host { display: block; container-type: inline-size; }
      header { min-height: 2.25rem; margin-bottom: 0.5rem; }
      nav .key { white-space: nowrap; }
      .acts { flex: none; gap: 0; }
      .columns { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
      .main { display: contents; }
      .main > * { order: 0; min-width: 0; }
      .side { order: 0; padding-block: 0.75rem; border-block: 1px solid var(--p-content-border-color); }
      .columns > .main > :is(ox-tracker-parts, ox-tracker-links, ox-tracker-talk) { order: 1; }
      h2 ::ng-deep .ox-inline-edit-text { overflow-wrap: anywhere; white-space: normal; }
      h2 + .line { margin-top: -0.75rem; }
      .status { --p-oxitempicker-value-padding: 0.25rem 0; }
      .text { display: flex; align-items: flex-start; gap: 0.5rem; }
      p-message a { color: inherit; font-weight: 600; }
      @container (max-width: 26rem) { .above { display: none; } }
      @container (min-width: 52rem) {
        .columns { grid-template-columns: minmax(0, 1fr) 19rem; gap: 2.5rem; }
        .main { display: grid; }
        .side { align-self: start; padding: 0 0 0 1.5rem; border-block: 0; border-inline-start: 1px solid var(--p-content-border-color); }
      }
    `,
  ],
})
export class IssueView {
  protected readonly project = inject(Project);
  protected readonly issues = inject(Issues);
  readonly key = input.required<string>();
  protected readonly me = ME;
  protected readonly issue = computed(() => this.issues.get(this.key()));
  protected readonly above = computed(() => this.issues.get(this.issue()?.parent ?? this.issue()?.epic));
  protected readonly blocker = computed(() => (this.issue() && !this.issues.isDone(this.issue()!) ? this.issues.blocker(this.issue()!) : undefined));
  /** A text you did not save is there when you come back. */
  protected readonly writing = signal(false);
  private readonly talk = viewChild(Talk);

  protected readonly more = computed(() => {
    const own = this.issue();
    if (!own) return [];
    const work = own.kind !== 'epic' && own.kind !== 'part';
    return [
      { label: own.flagged ? 'Take the flag off' : 'Flag: it cannot go on', icon: 'pi pi-flag', command: () => this.issues.change([own.key], { flagged: !own.flagged }) },
      ...(work ? WORK_KINDS.filter((kind) => kind !== own.kind).map((kind) => ({ label: `Make it a ${KINDS[kind].name.toLowerCase()}`, icon: KINDS[kind].icon, command: () => void this.issues.change([own.key], { kind }) })) : []),
      ...(work ? [{ label: 'Copy the issue', icon: 'pi pi-clone', command: () => this.copy() }] : []),
      { separator: true },
      { label: 'Delete', icon: 'pi pi-trash', command: () => this.issues.remove([own.key]) },
    ];
  });

  protected rename(title: unknown): void {
    if (typeof title === 'string' && title.trim()) this.issues.change([this.key()], { title: title.trim() });
  }
  protected write(html: string): void {
    this.issues.change([this.key()], { html });
    this.writing.set(false);
  }
  protected async copyLink(): Promise<void> {
    this.project.say((await copyText(`https://tracker.example.org/${this.key()}`)) ? 'The link is copied' : 'Your browser does not let this page copy');
  }
  private copy(): void {
    const key = this.issues.copy(this.key());
    this.project.say(`${key} is a copy of ${this.key()}`, { label: 'Open', run: () => this.project.open(key) });
  }
  /** For the key `M`: straight to your answer. */
  answer(): void {
    this.talk()?.focus();
  }
}
