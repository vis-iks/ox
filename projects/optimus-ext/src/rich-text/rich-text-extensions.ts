import { Extension, type Extensions } from '@tiptap/core';
import { Image } from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { Mention } from '@tiptap/extension-mention';
import { Placeholder } from '@tiptap/extensions';
import StarterKit from '@tiptap/starter-kit';
import type { SuggestionOptions } from '@tiptap/suggestion';

/** What the field tells its extensions; each is asked at the moment it is needed, so it may change. */
export interface RichTextSetup {
  placeholder(): string;
  /** Enter was pressed, or with `mod` Ctrl or Command with Enter; `true` when it was used. */
  enter(mod: boolean): boolean;
  /** Ctrl or Command with K; `true` when it was used. */
  link(): boolean;
  /** One per character that completes something. */
  readonly suggestions: readonly Omit<SuggestionOptions, 'editor'>[];
}

const ALONE: RichTextSetup = { placeholder: () => '', enter: () => false, link: () => false, suggestions: [] };

/**
 * What the field can hold: the starter kit, tasks, pictures and mentions, with the classes the style draws. Without
 * a field they turn other text into what `ox-rich-text-view` shows: Markdown with `@tiptap/markdown`, or JSON.
 */
export function richTextExtensions(setup: RichTextSetup = ALONE): Extensions {
  return [
    // Before the lists and paragraphs, which take Enter too.
    Extension.create({
      name: 'oxKeys',
      priority: 1000,
      addKeyboardShortcuts: () => ({ Enter: () => setup.enter(false), 'Mod-Enter': () => setup.enter(true), 'Mod-k': () => setup.link() }),
    }),
    // Without the empty paragraph it keeps after a list: that would be saved too.
    StarterKit.configure({ trailingNode: false, heading: { levels: [1, 2, 3] }, link: { openOnClick: false, defaultProtocol: 'https', HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' } } }),
    Placeholder.configure({ placeholder: () => setup.placeholder() }),
    TaskList.configure({ HTMLAttributes: { class: 'ox-rich-text-tasks' } }),
    TaskItem.extend({
      // Saved as a class too: a sanitizer takes `data-` attributes and form fields away.
      addAttributes() {
        return {
          checked: {
            default: false,
            keepOnSplit: false,
            parseHTML: (element) => ['', 'true'].includes(element.getAttribute('data-checked') ?? 'false'),
            renderHTML: ({ checked }) => ({ 'data-checked': checked, class: checked ? 'ox-rich-text-done' : null }),
          },
        };
      },
    }).configure({ nested: true }),
    Image.configure({ allowBase64: true }),
    ...(setup.suggestions.length ? [Mention.configure({ HTMLAttributes: { class: 'ox-rich-text-mention' }, suggestions: [...setup.suggestions] })] : []),
  ];
}
