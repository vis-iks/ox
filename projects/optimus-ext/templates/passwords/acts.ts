import { Injectable, inject } from '@angular/core';
import type { MenuItem } from '@openng/optimus-ui/api';
import { Clip } from './clip';
import { codeAt, readKey } from './codes';
import { Frame } from './frame';
import { Lock } from './lock';
import type { FactId, Item } from './model';
import { KINDS } from './names';
import { Safe } from './safe';
import { Sharing } from './sharing';
import { firstName } from './words';

/** What you can do with one item, the same from the list, the open item, the keyboard and the browser window. */
@Injectable()
export class Acts {
  private readonly clip = inject(Clip);
  private readonly frame = inject(Frame);
  private readonly lock = inject(Lock);
  private readonly safe = inject(Safe);
  private readonly sharing = inject(Sharing);

  /** Whether the hidden parts may be shown and copied at all. */
  sees(item: Item): boolean {
    return this.sharing.may(item, 'see');
  }
  /** Runs it when you may see the hidden parts, after the main password if this item asks for that. */
  secretly(item: Item, run: () => void): void {
    if (this.sees(item)) this.lock.ask(item, run);
    else this.frame.say(`You can fill this in, but not see it. Ask ${this.sharing.keeper(item.vault)}`);
  }
  copy(item: Item, id: FactId): void {
    const fact = KINDS[item.kind].facts.find((own) => own.id === id);
    const text = item.facts[id];
    if (!fact || !text) return this.frame.say(`${item.name} has no ${(fact?.name ?? id).toLowerCase()}`);
    const copy = () => void this.clip.copy(text, fact.name, fact.secret).then(() => this.safe.use(item.id));
    if (fact.secret) this.secretly(item, copy);
    else copy();
  }
  copyCode(item: Item): void {
    const key = readKey(item.facts.code ?? '');
    if (!key) return this.frame.say(`${item.name} has no code that changes`);
    this.secretly(item, () => void codeAt(key, Date.now()).then((code) => this.clip.copy(code, 'Code', true)).then(() => this.safe.use(item.id)));
  }

  edit(item: Item): void {
    if (this.sharing.may(item, 'change')) this.lock.ask(item, () => this.frame.editing.set({ id: item.id, kind: item.kind }));
    else this.frame.say(`Only ${firstName(this.sharing.keeper(item.vault))} can change this`);
  }
  remove(ids: readonly string[]): void {
    if (this.safe.remove(ids) && ids.includes(this.frame.place().item ?? '')) this.frame.close();
  }
  /** Everything you can do with it, for a menu. */
  menu(item: Item, open = false): MenuItem[] {
    if (item.removed) {
      return [
        { label: 'Put back', icon: 'pi pi-undo', command: () => this.safe.restore([item.id]) },
        { label: 'Delete for good', icon: 'pi pi-trash', command: () => this.safe.destroy([item.id]) },
      ];
    }
    const { user, password, code, number } = item.facts;
    const copies: MenuItem[] = [
      ...(user ? [{ label: 'Copy the user name', icon: 'pi pi-user', command: () => this.copy(item, 'user') }] : []),
      ...(password ? [{ label: 'Copy the password', icon: 'pi pi-key', command: () => this.copy(item, 'password') }] : []),
      ...(code ? [{ label: 'Copy the code', icon: 'pi pi-mobile', command: () => this.copyCode(item) }] : []),
      ...(number ? [{ label: 'Copy the number', icon: 'pi pi-credit-card', command: () => this.copy(item, 'number') }] : []),
      ...(item.kind === 'login' && item.sites[0] ? [{ label: 'Open the site', icon: 'pi pi-external-link', url: item.sites[0].address, target: '_blank' }] : []),
    ];
    const may = this.sharing.may(item, 'change');
    return [
      ...(open ? [] : copies),
      ...(open || !copies.length ? [] : [{ separator: true }]),
      ...(may && !open ? [{ label: 'Change', icon: 'pi pi-pencil', command: () => this.edit(item) }] : []),
      ...(open ? [] : [{ label: item.favourite ? 'Take off favourites' : 'Add to favourites', icon: item.favourite ? 'pi pi-star-fill' : 'pi pi-star', command: () => this.safe.star([item.id], !item.favourite) }]),
      ...(this.sees(item) ? [{ label: 'Make a copy', icon: 'pi pi-clone', command: () => this.copyItem(item) }] : []),
      { label: 'Move', icon: 'pi pi-folder', command: () => this.frame.moving.set([item.id]) },
      ...(may ? [{ separator: true }, { label: 'Move to the bin', icon: 'pi pi-trash', command: () => this.remove([item.id]) }] : []),
    ];
  }
  private copyItem(item: Item): void {
    this.lock.ask(item, () => {
      const id = this.safe.copy([item.id]);
      if (id) this.frame.open(id);
    });
  }
}
