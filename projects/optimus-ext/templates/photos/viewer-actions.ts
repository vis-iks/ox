import { Component, computed, inject, input, model, output } from '@angular/core';
import { ConfirmationService, type MenuItem } from '@openng/optimus-ui/api';
import { Button } from '@openng/optimus-ui/button';
import { Menu } from '@openng/optimus-ui/menu';
import { Albums } from './albums';
import { Desk } from './desk';
import { download } from './download';
import { Library } from './library';
import { Links } from './links';
import type { Photo } from './model';
import { People } from './people';
import { listed } from './words';

/** The buttons above an open photo. What there is depends on where you came from and whose photo it is. */
@Component({
  selector: 'ox-photos-viewer-actions',
  imports: [Button, Menu],
  template: `
    @let own = photo();
    @if (own.kind === 'moving') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="moving() ? 'pi pi-pause' : 'pi pi-bullseye'" [ariaLabel]="moving() ? 'Stop moving' : 'See it move'" [title]="moving() ? 'Stop moving' : 'See it move'" (onClick)="moving.set(!moving())" /> }
    @switch (from()) {
      @case ('link') { @if (mayDownload()) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-download" ariaLabel="Download" title="Download" (onClick)="save()" /> } }
      @case ('bin') {
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-undo" label="Put back" (onClick)="library.restore([own.id])" />
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-trash" label="Delete for good" (onClick)="erase()" />
      }
      @case ('locked') {
        <p-button size="small" severity="secondary" [text]="true" icon="pi pi-lock-open" label="Take out of the folder" (onClick)="library.lock([own.id], false)" />
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Move to the bin" title="Move to the bin" (onClick)="library.toBin([own.id])" />
      }
      @default {
        @if (likes(); as who) { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="who.mine ? 'pi pi-thumbs-up-fill' : 'pi pi-thumbs-up'" [label]="who.many ? '' + who.many : undefined" [ariaLabel]="(who.mine ? 'Take your like back' : 'Like') + (who.names ? '. Liked by ' + who.names : '')" [title]="who.names ? 'Liked by ' + who.names : 'Like'" (onClick)="like()" /> }
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-share-alt" ariaLabel="Share" title="Share" (onClick)="desk.sharing.set({ photos: [own.id] })" />
        @if (mine()) {
          @if (own.kind !== 'video') { <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-sliders-h" ariaLabel="Edit" title="Edit (E)" (onClick)="desk.editing.set(own.id)" /> }
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" [icon]="own.favourite ? 'pi pi-heart-fill' : 'pi pi-heart'" [ariaLabel]="own.favourite ? 'Take out of favourites' : 'Add to favourites'" [title]="own.favourite ? 'Take out of favourites (F)' : 'Add to favourites (F)'" (onClick)="library.favourite([own.id], !own.favourite)" />
          <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-trash" ariaLabel="Move to the bin" title="Move to the bin (Delete)" (onClick)="library.toBin([own.id])" />
        }
        <p-button size="small" severity="secondary" [text]="true" [rounded]="true" icon="pi pi-ellipsis-v" ariaLabel="More to do with this" title="More" (onClick)="more.toggle($event)" />
      }
    }
    <p-menu #more appendTo="body" [popup]="true" [model]="actions()" />
  `,
  styles: `:host { display: flex; align-items: center; gap: 0.25rem; } p-menu { display: contents; } @media (max-width: 40rem) { :host { flex: 1; justify-content: space-around; } }`,
})
export class ViewerActions {
  protected readonly desk = inject(Desk);
  protected readonly library = inject(Library);
  private readonly albums = inject(Albums);
  private readonly links = inject(Links);
  private readonly people = inject(People);
  private readonly ask = inject(ConfirmationService);
  readonly photo = input.required<Photo>();
  readonly moving = model(false);
  readonly show = output<void>();
  protected readonly from = computed(() => this.desk.viewing()?.from);
  protected readonly mine = computed(() => this.photo().owner === 'me');
  protected readonly mayDownload = computed(() => this.links.link(this.desk.place().link)?.download ?? false);
  private readonly album = computed(() => this.albums.album(this.desk.viewing()?.album));
  protected readonly likes = computed(() => {
    const album = this.album();
    if (!album?.talk || (!album.members.length && album.owner === 'me')) return null;
    const who = this.albums.likes(album.id, this.photo().id);
    return { mine: who.includes('me'), many: who.length, names: listed(who.map((id) => (id === 'me' ? 'you' : this.people.contact(id).name))) };
  });
  protected readonly actions = computed<MenuItem[]>(() => {
    const [own, album, mine] = [this.photo(), this.album(), this.mine()];
    const ids = [own.id];
    return [
      { label: 'Slideshow', icon: 'pi pi-play', command: () => this.show.emit() },
      { label: 'Download', icon: 'pi pi-download', command: () => this.save() },
      { label: 'Add to an album', icon: 'pi pi-plus', command: () => this.desk.collecting.set(ids) },
      { label: 'Go to this day', icon: 'pi pi-calendar', command: () => this.desk.toDay(own.at) },
      ...(album && this.albums.mayAdd(album) ? [{ label: 'Use as cover of the album', icon: 'pi pi-image', command: () => this.albums.setCover(album.id, own.id) }, { label: 'Take out of the album', icon: 'pi pi-minus-circle', command: () => this.takeOut(album.id) }] : []),
      ...own.people.filter((id) => this.people.person(id)?.name).slice(0, 3).map((id) => ({ label: `Use as picture of ${this.people.nameOf(id)}`, icon: 'pi pi-user', command: () => this.people.setCover(id, own.id) })),
      ...(mine ? [
        { separator: true },
        { label: 'Change date and time', icon: 'pi pi-clock', command: () => this.desk.dating.set(ids) },
        { label: 'Change place', icon: 'pi pi-map-marker', command: () => this.desk.placing.set(ids) },
        ...(own.edit ? [{ label: 'Back to the original', icon: 'pi pi-replay', command: () => this.library.edit(own.id, undefined) }] : []),
        { label: own.archived ? 'Back in the timeline' : 'Archive', icon: own.archived ? 'pi pi-replay' : 'pi pi-inbox', command: () => this.library.toArchive(ids, !own.archived) },
        { label: 'Move to the locked folder', icon: 'pi pi-lock', command: () => this.library.lock(ids, true) },
      ] : []),
    ];
  });

  protected save(): void {
    void download([this.photo()]);
    this.desk.say('On the way to your downloads');
  }
  protected like(): void {
    this.albums.like(this.album()!.id, this.photo().id);
  }
  private takeOut(album: string): void {
    const id = this.photo().id;
    this.desk.viewing.update((viewing) => viewing && { ...viewing, ids: viewing.ids.filter((own) => own !== id) });
    this.albums.takeOut(album, [id]);
  }
  protected erase(): void {
    const id = this.photo().id;
    this.ask.confirm({
      header: 'Delete this photo for good?', message: 'This cannot be undone. It is gone from all albums and links too.',
      acceptButtonProps: { label: 'Delete for good', severity: 'danger' }, rejectButtonProps: { label: 'Cancel', severity: 'secondary', text: true },
      accept: () => this.library.erase([id]),
    });
  }
}
