import { Extension } from '@tiptap/core';
import { PluginKey } from '@tiptap/pm/state';
import { Suggestion, type SuggestionKeyDownProps, type SuggestionProps } from '@tiptap/suggestion';
import type { LinkChoice } from './link-choices';
import { putLink } from './note-link';

export interface LinkSuggestSetup {
  choices(typed: string, embed: boolean): readonly LinkChoice[];
  show(props: SuggestionProps<LinkChoice> | null): void;
  key(event: KeyboardEvent): boolean;
}
const OPEN = /(!?)\[\[([^[\]\n]*)$/;

/** The list after `[[`. The triggers of `ox-rich-text` take one character and no spaces, and a note has spaces in its name. */
export const linkSuggest = ({ choices, show, key }: LinkSuggestSetup): Extension =>
  Extension.create({
    name: 'linkSuggest',
    addProseMirrorPlugins() {
      return [
        Suggestion<LinkChoice, LinkChoice>({
          editor: this.editor,
          pluginKey: new PluginKey('linkSuggest'),
          char: '[[',
          allowSpaces: true,
          findSuggestionMatch({ $position }) {
            const before = $position.nodeBefore?.isText ? $position.nodeBefore.text! : '';
            const found = $position.parent.type.spec.code ? null : OPEN.exec(before);
            return found && { range: { from: $position.pos - found[0].length, to: $position.pos }, query: found[1] + found[2], text: found[0] };
          },
          items: ({ query }) => [...choices(query.replace(/^!/, ''), query.startsWith('!'))],
          command({ editor, range, props: { link } }) {
            putLink(editor.chain().focus(), editor.state.doc, range, link);
          },
          render: () => ({ onStart: show, onUpdate: show, onExit: () => show(null), onKeyDown: ({ event }: SuggestionKeyDownProps) => key(event) }),
        }),
      ];
    },
  });
