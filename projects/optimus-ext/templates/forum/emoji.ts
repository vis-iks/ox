import type { RichTextTrigger } from 'optimus-ext/rich-text';

/** A few of them, found by typing `:` and a name. Give the field your own list. */
const NAMES: Readonly<Record<string, string>> = { smile: '😄', wink: '😉', laughing: '😂', thinking: '🤔', sad: '😢', heart: '❤️', 'thumbs up': '👍', 'thumbs down': '👎', clap: '👏', party: '🎉', fire: '🔥', eyes: '👀', wave: '👋', bread: '🍞', baguette: '🥖', croissant: '🥐', pizza: '🍕', cake: '🍰', coffee: '☕', star: '⭐' };
export const EMOJI: RichTextTrigger = { char: ':', asText: true, options: Object.entries(NAMES).map(([label, value]) => ({ value, label })) };
export const EMOJI_LIST: readonly { readonly value: string; readonly label: string }[] = Object.entries(NAMES).map(([label, value]) => ({ value, label }));
