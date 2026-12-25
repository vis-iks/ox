import { shortcutKeyLabel, shortcutText } from 'optimus-ext/shortcuts';

/** Keys pressed together, as one word: `Mod+Shift+F`. `Mod` is Command on a Mac and Ctrl elsewhere. */
export type Chord = string;

const ALONE = ['Control', 'Shift', 'Alt', 'Meta', 'AltGraph', 'Dead', 'Process', 'Unidentified'];
/** With Shift or Alt these give another sign, and the shortcut is about the key. */
const PLACES: Readonly<Record<string, string>> = { Backslash: '\\', Comma: ',', Period: '.', Minus: '-', Slash: '/', Semicolon: ';', Equal: '=' };
/** The keys of an event, or `''` while only Shift or Ctrl is down. */
export function chordOf(event: KeyboardEvent): Chord {
  if (ALONE.includes(event.key)) return '';
  // With Alt a Mac types another sign, so the place of the key counts for letters and numbers.
  const placed = /^(?:Key|Digit)(\w)$/.exec(event.code)?.[1] ?? PLACES[event.code];
  const key = (event.altKey || event.shiftKey) && placed ? placed : event.key.length === 1 ? event.key.toUpperCase() : event.key;
  return [event.ctrlKey || event.metaKey ? 'Mod' : '', event.altKey ? 'Alt' : '', event.shiftKey ? 'Shift' : '', key === ' ' ? 'Space' : key].filter(Boolean).join('+');
}
/** `Mod++` is Mod and the plus key. */
export const partsOf = (chord: Chord): readonly string[] => (chord.endsWith('++') ? [...chord.slice(0, -2).split('+'), '+'] : chord.split('+'));
const SIGNS: Readonly<Record<string, string>> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', PageUp: 'PgUp', PageDown: 'PgDn' };
const shown = (chord: Chord): readonly string[] => partsOf(chord).map((key) => SIGNS[key] ?? key);
/** For the key caps. */
export const capsOf = (chord: Chord): readonly string[] => shown(chord).map(shortcutKeyLabel);
/** For a tooltip or a menu. */
export const chordText = (chord: Chord): string => shortcutText(shown(chord));
/** Whether this can be a shortcut: a letter alone is for typing. */
export const isFree = (chord: Chord): boolean => /^(Mod|Alt)\+/.test(chord) || /^(Shift\+)?F\d+$/.test(chord);
