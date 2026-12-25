import { addDays, dayStart, monthName, upper } from './words';

export type ClueKind = 'person' | 'place' | 'thing' | 'time' | 'camera' | 'kind' | 'text';
/** One thing a search asks for. */
export interface Clue {
  readonly kind: ClueKind;
  /** What it is compared with: an id, a name, or a word. */
  readonly value: string;
  readonly label: string;
  /** The words it was read from, to take it out again. */
  readonly words: string;
  readonly when?: (at: Date) => boolean;
}
/** Everything there is to find, so a word can be recognised. */
export interface Known {
  readonly people: readonly { readonly id: string; readonly name: string }[];
  readonly places: readonly string[];
  readonly things: readonly string[];
  readonly cameras: readonly string[];
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const SEASONS: Readonly<Record<string, readonly number[]>> = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], fall: [9, 10, 11], winter: [12, 1, 2] };
const SMALL = new Set(['a', 'an', 'and', 'at', 'by', 'during', 'from', 'in', 'my', 'of', 'on', 'our', 'photo', 'photos', 'picture', 'pictures', 'the', 'to', 'with', 'all', 'show', 'me']);
/** Other words for the same thing. */
const SAME: Readonly<Record<string, string>> = {
  ocean: 'sea', seaside: 'beach', coast: 'sea', puppy: 'dog', pip: 'dog', kitten: 'cat', bike: 'bicycle', bikes: 'bicycle', cycling: 'bicycle', boats: 'boat', ship: 'boat', plane: 'plane', flight: 'plane', airplane: 'plane', woods: 'forest', wood: 'forest', mountain: 'mountains', hills: 'mountains', meal: 'food', dinner: 'food', lunch: 'food', breakfast: 'food', cakes: 'cake', flowers: 'flower', tulips: 'flower', receipt: 'document', receipts: 'document', documents: 'document', paper: 'document',
  party: 'birthday', birthdays: 'birthday', drawings: 'drawing', music: 'concert', concerts: 'concert', gig: 'concert', museums: 'museum', art: 'museum', painting: 'painting', sunsets: 'sunset', sunrise: 'sunset', duck: 'ducks', cow: 'cows', screenshots: 'screenshot', pool: 'swimming pool', swimming: 'swimming pool', aurora: 'stars', 'northern lights': 'stars', portraits: 'portrait', groups: 'group', streets: 'street', canals: 'canal', selfie: 'portrait', lego: 'blocks', star: 'stars', windmills: 'windmill',
};
const KINDS: Readonly<Record<string, readonly [string, string]>> = {
  video: ['video', 'Videos'], videos: ['video', 'Videos'], movie: ['video', 'Videos'], movies: ['video', 'Videos'], film: ['video', 'Videos'], favourites: ['favourite', 'Favourites'], favourite: ['favourite', 'Favourites'], favorites: ['favourite', 'Favourites'],
  panorama: ['panorama', 'Panoramas'], panoramas: ['panorama', 'Panoramas'], 'moving pictures': ['moving', 'Moving pictures'], 'live photos': ['moving', 'Moving pictures'],
};
const HOURS: Readonly<Record<string, (hour: number) => boolean>> = { morning: (hour) => hour >= 6 && hour < 12, afternoon: (hour) => hour >= 12 && hour < 18, evening: (hour) => hour >= 18 && hour < 23, night: (hour) => hour >= 22 || hour < 5 };

const seasonOf = (name: string, year?: number) => (at: Date): boolean => {
  const month = at.getMonth() + 1;
  // Winter 2024 begins in December of 2024.
  return SEASONS[name].includes(month) && (year === undefined || (name === 'winter' && month < 3 ? at.getFullYear() - 1 : at.getFullYear()) === year);
};

/** Reads when something was: `june 2023`, `last summer`, `yesterday`, `christmas`. Gives how many words it took. */
function time(words: readonly string[], now: Date): { readonly took: number; readonly label: string; readonly when: (at: Date) => boolean } | null {
  const [one, two] = words;
  const year = (word: string | undefined): number | undefined => (/^(19|20)\d\d$/.test(word ?? '') ? Number(word) : undefined);
  const today = dayStart(now);
  const span = (from: Date, to: Date) => (at: Date): boolean => at >= from && at < to;
  if (year(one)) return { took: 1, label: one, when: (at) => at.getFullYear() === year(one) };
  if (MONTHS.includes(one)) {
    const [month, own] = [MONTHS.indexOf(one), year(two)];
    return { took: own ? 2 : 1, label: own ? monthName(new Date(own, month)) : upper(one), when: (at) => at.getMonth() === month && (!own || at.getFullYear() === own) };
  }
  if (SEASONS[one]) { const own = year(two); return { took: own ? 2 : 1, label: `${upper(one)}${own ? ` ${own}` : ''}`, when: seasonOf(one, own) }; }
  if (one === 'christmas' || one === 'xmas') { const own = year(two); return { took: own ? 2 : 1, label: `Christmas${own ? ` ${own}` : ''}`, when: (at) => at.getMonth() === 11 && at.getDate() >= 24 && at.getDate() <= 26 && (!own || at.getFullYear() === own) }; }
  if (one === 'today') return { took: 1, label: 'Today', when: span(today, addDays(today, 1)) };
  if (one === 'yesterday') return { took: 1, label: 'Yesterday', when: span(addDays(today, -1), today) };
  if (one === 'weekend' || one === 'weekends') return { took: 1, label: 'Weekends', when: (at) => at.getDay() % 6 === 0 };
  if (HOURS[one]) return { took: 1, label: `In the ${one === 'night' ? 'night' : one}`, when: (at) => HOURS[one](at.getHours()) };
  if ((one === 'last' || one === 'this') && two) {
    const back = one === 'last' ? 1 : 0;
    const label = `${upper(one)} ${two}`;
    if (two === 'year') return { took: 2, label, when: (at) => at.getFullYear() === now.getFullYear() - back };
    if (two === 'month') { const first = new Date(now.getFullYear(), now.getMonth() - back, 1); return { took: 2, label, when: span(first, new Date(first.getFullYear(), first.getMonth() + 1, 1)) }; }
    if (two === 'week') { const monday = addDays(today, -((today.getDay() + 6) % 7) - back * 7); return { took: 2, label, when: span(monday, addDays(monday, 7)) }; }
    if (SEASONS[two]) {
      // The last summer that is over, or the one that is going on.
      let own = now.getFullYear();
      const over = (): boolean => (back ? new Date(own, SEASONS[two][2] % 12 + (two === 'winter' ? 12 : 0), 1) > now : new Date(own, SEASONS[two][0] - 1, 1) > now);
      while (over()) own--;
      return { took: 2, label, when: seasonOf(two, own) };
    }
  }
  return null;
}

const clean = (word: string): string => word.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').replace(/['’]s$/, '');

/** Reads a search in plain words. What it does not know stays a word to look for in names and descriptions. */
export function understand(text: string, known: Known, now = new Date()): readonly Clue[] {
  const raw = text.split(/\s+/).filter(Boolean);
  const words = raw.map(clean);
  const clues: Clue[] = [];
  const add = (took: number, at: number, clue: Omit<Clue, 'words'>): number => {
    if (!clues.some((own) => own.kind === clue.kind && own.value === clue.value)) clues.push({ ...clue, words: raw.slice(at, at + took).join(' ') });
    return at + took;
  };
  /** A name of a few words goes before a date, so `christmas tree` is not a tree at Christmas. */
  const longer = (at: number): boolean => [4, 3, 2].some((many) => at + many <= words.length && known.things.includes(words.slice(at, at + many).join(' ')));
  for (let at = 0; at < words.length;) {
    const when = longer(at) ? null : time(words.slice(at), now);
    if (when) { at = add(when.took, at, { kind: 'time', value: when.label, label: when.label, when: when.when }); continue; }
    let took = 0;
    // The longest name first.
    for (let many = Math.min(4, words.length - at); many > 0 && !took; many--) {
      const phrase = words.slice(at, at + many).join(' ');
      if (!phrase) continue;
      const person = known.people.find(({ name }) => name.toLowerCase() === phrase || (many === 1 && name.toLowerCase().split(' ')[0] === phrase));
      const same = SAME[phrase] ?? phrase;
      const thing = known.things.find((own) => own === same) ?? known.things.find((own) => own === same.replace(/s$/, ''));
      const place = known.places.find((own) => own.toLowerCase() === phrase);
      const camera = known.cameras.find((own) => own.toLowerCase() === phrase || own.toLowerCase().split(' ')[0] === phrase);
      const clue: Omit<Clue, 'words'> | null = person ? { kind: 'person', value: person.id, label: person.name } : KINDS[phrase] ? { kind: 'kind', value: KINDS[phrase][0], label: KINDS[phrase][1] } : place ? { kind: 'place', value: place, label: place } : camera ? { kind: 'camera', value: camera, label: camera } : thing ? { kind: 'thing', value: thing, label: upper(thing) } : null;
      if (clue) { at = add(many, at, clue); took = many; }
    }
    if (took) continue;
    if (words[at] && !SMALL.has(words[at])) add(1, at, { kind: 'text', value: words[at], label: `“${raw[at]}”` });
    at++;
  }
  return clues;
}

/** The search without one of its clues. */
export const without = (text: string, clue: Clue): string => ` ${text.replace(/\s+/g, ' ')} `.replace(` ${clue.words} `, ' ').trim();
