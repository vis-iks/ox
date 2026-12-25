import { Injectable, inject } from '@angular/core';
import type { Editor } from '@tiptap/core';
import type { Insert } from './blocks';
import { Desk } from './desk';
import type { VaultFile } from './model';
import { Options } from './options';
import { Vault } from './vault';
import { formatDate } from './words';

/** What the menu after `/` puts in besides blocks, and where a pasted picture goes. */
@Injectable()
export class Inserts {
  private readonly desk = inject(Desk);
  private readonly vault = inject(Vault);
  private readonly options = inject(Options);

  readonly all: readonly Insert[] = [
    { id: 'link', name: 'Link to a note', icon: 'pi pi-link', run: (editor) => void editor.chain().focus().insertContent('[[').run() },
    { id: 'embed', name: 'Picture or other note', icon: 'pi pi-image', run: (editor) => void editor.chain().focus().insertContent('![[').run() },
    { id: 'template', name: 'Template', icon: 'pi pi-clone', run: () => this.desk.asking.set('templates') },
    { id: 'date', name: 'Date of today', icon: 'pi pi-calendar', run: (editor) => void editor.chain().focus().insertContent(formatDate(new Date(), this.options.dateForm())).run() },
    { id: 'time', name: 'Time now', icon: 'pi pi-clock', run: (editor) => void editor.chain().focus().insertContent(formatDate(new Date(), this.options.timeForm())).run() },
  ];

  /** A pasted or dropped picture becomes a file, and the note shows it. */
  async files(files: readonly File[], _note: VaultFile, editor: Editor): Promise<void> {
    const pictures = files.filter(({ type }) => type.startsWith('image/'));
    if (!pictures.length) return this.desk.say('Only pictures can go in a note');
    for (const picture of pictures) {
      const text = await new Promise<string>((done, failed) => {
        const reader = Object.assign(new FileReader(), { onload: () => done(String(reader.result)), onerror: () => failed(reader.error) });
        reader.readAsDataURL(picture);
      });
      const ending = /\.\w+$/.exec(picture.name)?.[0] ?? `.${picture.type.slice(6).replace(/\+.*/, '')}`;
      const pasted = !picture.name || /^image\.\w+$/.test(picture.name);
      const name = pasted ? `Pasted ${formatDate(new Date(), 'YYYY-MM-DD HHmmss')}${ending}` : picture.name.replace(/[\\/:#^[\]|]/g, ' ');
      const file = this.vault.create(this.options.pictureFolder(), name, text, 'picture');
      editor.chain().focus().insertContent({ type: 'embed', attrs: { target: file.name, heading: '', alias: '', embed: true } }).run();
    }
  }
}
