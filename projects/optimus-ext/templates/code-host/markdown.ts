import { generateHTML } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { richTextExtensions } from 'optimus-ext/rich-text';

const extensions = richTextExtensions();
const markdown = new MarkdownManager({ extensions });

/** The Markdown a repository is written in, as HTML for `ox-rich-text-view`. Tiptap reads it, with what the comments are written with. */
export const markdownToHtml = (text: string): string => generateHTML(markdown.parse(text), extensions);
