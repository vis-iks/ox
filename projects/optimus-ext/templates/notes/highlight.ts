import { Mark, markInputRule } from '@tiptap/core';

/** `==marked words==`, as with a yellow pen. */
export const Highlight = Mark.create({
  name: 'highlight',
  parseHTML: () => [{ tag: 'mark' }],
  renderHTML: () => ['mark', 0],
  markdownTokenizer: {
    name: 'highlight',
    level: 'inline',
    start: (source) => source.indexOf('=='),
    tokenize(source, _tokens, lexer) {
      const [raw, inner] = /^==(?=\S)([^\n]*?\S)==(?!=)/.exec(source) ?? [];
      return raw ? { type: 'highlight', raw, tokens: lexer.inlineTokens(inner) } : undefined;
    },
  },
  parseMarkdown: (token, helpers) => helpers.applyMark('highlight', helpers.parseInline(token.tokens ?? [])),
  renderMarkdown: (node, helpers) => `==${helpers.renderChildren(node)}==`,
  addInputRules() {
    return [markInputRule({ find: /(?:^|\s)(==(?!\s)([^=]+)(?<!\s)==)$/, type: this.type })];
  },
  addKeyboardShortcuts() {
    return { 'Mod-Shift-h': () => this.editor.commands.toggleMark(this.name) };
  },
});
