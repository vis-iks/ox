import type { SpotId } from './places';
import type { SceneName } from './scenes';

/** What there is to photograph: a scene, how often, and between which hours. */
export type Beat = readonly [scene: SceneName, often: number, from?: number, until?: number];
/** A kind of day. `who` are the groups that may be in a picture together. */
export interface Outing {
  readonly spots: readonly SpotId[];
  readonly beats: readonly Beat[];
  readonly who: readonly (readonly string[])[];
  /** The months in which it happens. */
  readonly months?: readonly number[];
  readonly often: number;
  readonly many: readonly [number, number];
}

const KIDS = [['fenna'], ['otis'], ['fenna', 'otis'], ['fenna', 'otis'], ['otis', 'jonas'], ['fenna', 'jonas'], ['jonas']] as const;
const FAMILY = [...KIDS, ['jonas', 'fenna', 'otis'], ['marit', 'fenna', 'otis'], ['marit', 'jonas'], ['marit', 'jonas', 'fenna', 'otis'], ['marit']] as const;
const GRAND = [['wim', 'greet'], ['greet', 'fenna'], ['wim', 'otis'], ['wim', 'greet', 'fenna', 'otis'], ['greet', 'otis'], ['wim', 'fenna'], ['wim', 'greet', 'marit', 'jonas', 'fenna', 'otis'], ['greet'], ['wim']] as const;
const FRIENDS = [['dewi', 'thijs'], ['dewi', 'marit'], ['loes', 'fenna'], ['thijs', 'jonas'], ['saskia', 'marit'], ['saskia'], ['dewi'], ['loes', 'fenna', 'otis'], ['dewi', 'thijs', 'loes', 'marit', 'jonas'], ['saskia', 'face-2'], ['face-1', 'dewi'], ['face-4', 'fenna'], ['face-3', 'thijs', 'jonas']] as const;
const SUMMER = [5, 6, 7, 8, 9];

/** Days close to home. */
export const OUTINGS: readonly Outing[] = [
  { spots: ['home'], often: 5, many: [3, 11], who: KIDS, beats: [['room', 3, 9, 21], ['toys', 2, 9, 18], ['crayons', 1, 10, 17], ['cat', 2, 8, 22], ['plate', 2, 12, 19.5], ['coffee', 1, 9, 11], ['portrait', 4, 9, 19], ['dog', 2, 8, 21], ['together', 1, 10, 19]] },
  { spots: ['home'], often: 4, many: [5, 16], who: KIDS, months: [4, ...SUMMER, 10], beats: [['garden', 4, 10, 20.5], ['flower', 2, 10, 19], ['dog', 2, 9, 20], ['portrait', 3, 10, 20], ['together', 1, 12, 20], ['plate', 1, 12.5, 19.5], ['found', 1, 10, 18]] },
  { spots: ['shore'], often: 4, many: [9, 26], who: FAMILY, beats: [['beach', 6, 10, 21.5], ['dogRun', 2, 10, 19], ['portrait', 2, 10, 20.5], ['found', 1, 11, 18], ['together', 1, 11, 20], ['coffee', 0.5, 11, 15]] },
  { spots: ['dunes', 'park'], often: 4, many: [6, 18], who: FAMILY, beats: [['forest', 5, 9.5, 18.5], ['found', 1.4, 10, 17], ['dogRun', 2, 10, 18], ['ducks', 1.2, 10, 17], ['portrait', 2, 10, 18], ['dog', 1, 10, 18]] },
  { spots: ['square', 'river'], often: 3, many: [4, 12], who: KIDS, beats: [['northStreet', 2, 10, 20], ['market', 2, 10, 16], ['coffee', 2, 10, 16], ['canal', 2, 10, 21], ['bicycle', 1.2, 10, 19], ['plate', 1, 12, 20], ['portrait', 1.4, 10, 20]] },
  { spots: ['canals', 'gallery'], often: 2, many: [7, 20], who: [...FAMILY, ...FRIENDS], beats: [['canal', 4, 10, 22], ['museum', 3, 11, 17], ['northStreet', 1, 10, 21], ['coffee', 1, 10, 16], ['plate', 1, 12, 21], ['bicycle', 1, 10, 19], ['portrait', 2, 11, 20], ['skyline', 1, 17, 22.5]] },
  { spots: ['zoo'], often: 1.2, many: [8, 20], who: KIDS, beats: [['aquarium', 4, 11, 16], ['ducks', 2, 10, 16], ['portrait', 2, 10, 17], ['together', 1, 10, 17], ['flower', 1, 10, 17]] },
  { spots: ['fields'], often: 5, many: [8, 20], who: FAMILY, months: [4], beats: [['polder', 5, 10, 19.5], ['flower', 3, 10, 18], ['portrait', 2, 10, 19], ['bicycle', 1, 10, 18]] },
  { spots: ['farm', 'heath'], often: 3, many: [9, 24], who: GRAND, beats: [['polder', 3, 9, 20.5], ['garden', 2, 10, 19], ['dog', 1, 9, 19], ['together', 3, 11, 20], ['portrait', 3, 10, 20], ['plate', 2, 12, 19], ['toys', 1, 10, 17], ['road', 1, 9, 19], ['crayons', 0.6, 11, 16]] },
  { spots: ['lakes'], often: 2, many: [10, 24], who: [...FAMILY, ...FRIENDS], months: SUMMER, beats: [['sailing', 6, 10, 21.5], ['portrait', 2, 11, 20], ['together', 1, 11, 20], ['polder', 1, 10, 20], ['ducks', 1, 10, 19]] },
  { spots: ['hall'], often: 1, many: [5, 13], who: FRIENDS, beats: [['concert', 5, 20.5, 23.6], ['together', 1, 19.5, 23]] },
  { spots: ['square'], often: 1.6, many: [6, 14], who: KIDS, months: [4, 10], beats: [['fair', 5, 16, 22.5], ['northStreet', 1, 15, 21], ['portrait', 1, 15, 21]] },
  { spots: ['home'], often: 1.4, many: [6, 16], who: FRIENDS, beats: [['together', 4, 15, 22.5], ['plate', 3, 17, 21], ['portrait', 2, 15, 22], ['garden', 1, 14, 20]] },
];
/** A day on which it snowed. */
export const SNOW_DAY: Outing = { spots: ['park', 'dunes', 'home'], often: 1, many: [10, 24], who: FAMILY, beats: [['snow', 4, 9, 16.5], ['forest', 3, 9.5, 16.5], ['garden', 2, 9, 16.5], ['portrait', 3, 9, 17], ['drops', 0.5, 9, 17]] };
/** Bits and pieces of a working day. */
export const BITS: Outing = { spots: ['home', 'square', 'canals'], often: 1, many: [1, 3], who: [...KIDS, ['marit']], beats: [['screenshot', 1.6, 8, 23], ['paper', 1.3, 9, 18], ['whiteboard', 0.9, 9, 17], ['coffee', 1.2, 8.5, 11], ['cat', 1.4, 7.5, 22.5], ['dog', 1.4, 7.5, 21], ['crayons', 0.8, 15, 18], ['drops', 0.7, 8, 22], ['portrait', 1.6, 8, 20], ['plate', 1, 12, 20], ['room', 0.8, 17, 21], ['bicycle', 0.6, 8, 18], ['northStreet', 0.6, 8, 19]] };

/** What comes back every year. */
export const YEARLY: readonly { readonly month: number; readonly day: number; readonly outing: Outing }[] = [
  { month: 1, day: 1, outing: { spots: ['shore'], often: 1, many: [9, 16], who: FAMILY, beats: [['beach', 5, 11, 15], ['together', 1, 12, 16], ['coffee', 1, 13, 15], ['dogRun', 2, 11, 15]] } },
  { month: 4, day: 27, outing: { spots: ['square', 'river'], often: 1, many: [10, 18], who: FAMILY, beats: [['northStreet', 2, 10, 18], ['market', 2, 9, 14], ['fair', 3, 13, 21], ['canal', 2, 10, 18], ['portrait', 2, 10, 18]] } },
  { month: 12, day: 24, outing: { spots: ['home'], often: 1, many: [8, 14], who: FAMILY, beats: [['room', 4, 9, 20], ['plate', 2, 13, 20], ['portrait', 2, 10, 20], ['northStreet', 2, 10, 19], ['dog', 1, 9, 20], ['together', 2, 11, 20]] } },
  { month: 12, day: 25, outing: { spots: ['home'], often: 1, many: [12, 22], who: [...GRAND, ...FAMILY], beats: [['room', 5, 8.5, 21], ['together', 4, 12, 21], ['plate', 3, 13, 20], ['toys', 2, 9, 17], ['portrait', 3, 10, 20], ['cat', 1, 9, 22]] } },
  { month: 12, day: 26, outing: { spots: ['farm', 'heath'], often: 1, many: [8, 16], who: GRAND, beats: [['together', 3, 12, 20], ['forest', 3, 11, 16], ['room', 2, 12, 20], ['dogRun', 1, 11, 16], ['plate', 2, 13, 19]] } },
  { month: 12, day: 31, outing: { spots: ['river', 'square'], often: 1, many: [10, 18], who: [...FAMILY, ...FRIENDS], beats: [['fireworks', 6, 23.5, 23.95], ['together', 3, 19, 23], ['plate', 1, 18, 21], ['northStreet', 1, 17, 22]] } },
];
const cake = (id: string, more: readonly (readonly string[])[]): Outing => ({ spots: ['home'], often: 1, many: [8, 17], who: [[id], [id], [id, ...more[0]], ...more], beats: [['birthday', 5, 15, 20.5], ['portrait', 2, 10, 20], ['together', 2, 13, 20], ['room', 1, 9, 20], ['plate', 1, 12, 20], ['toys', 1, 10, 18]] });
/** Birthdays, as month and day. */
export const BIRTHDAYS: readonly { readonly id: string; readonly month: number; readonly day: number; readonly outing: Outing }[] = [
  { id: 'fenna', month: 5, day: 28, outing: cake('fenna', [['loes', 'otis'], ['greet', 'wim'], ['face-4', 'loes']]) },
  { id: 'otis', month: 8, day: 7, outing: cake('otis', [['fenna', 'jonas'], ['greet', 'wim'], ['fenna']]) },
  { id: 'marit', month: 3, day: 14, outing: cake('marit', [['fenna', 'otis'], ['saskia', 'dewi'], ['jonas']]) },
  { id: 'jonas', month: 10, day: 5, outing: cake('jonas', [['fenna', 'otis'], ['thijs', 'face-3'], ['marit']]) },
  { id: 'greet', month: 11, day: 18, outing: { ...cake('greet', [['wim', 'fenna'], ['marit', 'saskia'], ['otis']]), spots: ['farm'] } },
];

/** A journey. It is `ago` times back that this month and day came by, so it is always over and in its own season. */
export interface Trip {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly ago: number;
  readonly month: number;
  readonly day: number;
  readonly many: readonly [number, number];
  readonly who: readonly (readonly string[])[];
  /** Day by day: where, and what the album says there. */
  readonly days: readonly { readonly spots: readonly SpotId[]; readonly beats: readonly Beat[]; readonly text?: string }[];
}
const FLY: Beat = ['wing', 3, 8, 13];
const LISBON: readonly Beat[] = [['southStreet', 5, 9, 22], ['roofs', 4, 10, 22], ['plate', 2, 12, 21.5], ['portrait', 3, 10, 21], ['coffee', 1, 9, 12], ['together', 1, 10, 21], ['market', 1, 9, 13]];
const COAST: readonly Beat[] = [['cliffs', 6, 9.5, 21], ['beach', 2, 10, 20.5], ['portrait', 2, 10, 20.5], ['pool', 4, 11, 18], ['plate', 1, 13, 21], ['together', 1, 11, 20]];
const PEAKS: readonly Beat[] = [['mountains', 7, 7.5, 20.6], ['forest', 2, 9, 18], ['portrait', 2, 9, 20], ['flower', 1, 9, 18], ['plate', 1, 12, 20], ['together', 1, 10, 20]];
const ISLAND: readonly Beat[] = [['beach', 6, 10, 21.6], ['polder', 2, 9, 21], ['dogRun', 2, 10, 20], ['portrait', 2, 10, 21], ['bicycle', 1, 10, 19], ['found', 1, 10, 18], ['plate', 1, 12, 20]];
const SLOPES: readonly Beat[] = [['snow', 7, 9, 16.8], ['mountains', 3, 8.5, 17], ['portrait', 2, 9, 17], ['together', 1, 10, 20], ['plate', 1.5, 12, 20], ['forest', 1, 10, 16]];

export const TRIPS: readonly Trip[] = [
  { id: 'dolomites', name: 'Dolomites', about: 'A week of walking with two children and a rucksack full of biscuits.', ago: 0, month: 8, day: 21, many: [16, 32], who: FAMILY, days: [
    { spots: ['tyrol'], beats: [['road', 1, 7, 13], ['portrait', 2, 8, 17], ['mountains', 5, 14, 19.5], ['plate', 1, 12, 19], ['together', 2, 12, 19], ['flower', 1, 14, 19]], text: 'Eleven hours in the car, and then the first real mountain.' },
    { spots: ['dolomites'], beats: PEAKS, text: 'Alpe di Siusi. Otis walked all the way up and wanted to be carried down.' }, { spots: ['dolomites'], beats: PEAKS }, { spots: ['dolomites'], beats: PEAKS }, { spots: ['dolomites'], beats: PEAKS },
    { spots: ['braies'], beats: [['mountains', 6, 7, 20], ['sailing', 2, 10, 17], ['portrait', 2, 9, 20], ['ducks', 1, 9, 18]], text: 'The lake at Braies, before everybody else was awake.' }, { spots: ['braies'], beats: PEAKS }, { spots: ['tyrol'], beats: [['road', 3, 8, 18], ['mountains', 1, 9, 12]] },
  ] },
  { id: 'texel', name: 'Texel this summer', about: 'The same house behind the dunes as always.', ago: 0, month: 7, day: 11, many: [12, 28], who: [...FAMILY, ...GRAND], days: Array.from({ length: 7 }, (_, at) => ({ spots: [at % 3 === 2 ? 'lighthouse' : 'texel'] as const, beats: ISLAND, text: ['Everybody on the ferry.', undefined, 'By bicycle to the lighthouse, against the wind both ways.', undefined, undefined, 'The last evening.'][at] })) },
  { id: 'copenhagen', name: 'Copenhagen', about: 'Autumn holiday by train.', ago: 0, month: 10, day: 17, many: [14, 28], who: FAMILY, days: [
    { spots: ['copenhagen'], beats: [['canal', 4, 10, 20], ['northStreet', 3, 10, 21], ['coffee', 1, 9, 12], ['portrait', 2, 10, 19], ['bicycle', 2, 10, 18]], text: 'Nyhavn in the rain, and in the sun ten minutes later.' }, { spots: ['tivoli'], beats: [['fair', 6, 14, 22], ['portrait', 2, 14, 21], ['plate', 1, 17, 20]], text: 'Tivoli. Fenna went on everything twice.' },
    { spots: ['copenhagen'], beats: [['museum', 4, 10, 17], ['canal', 2, 10, 20], ['plate', 2, 12, 20], ['aquarium', 3, 11, 16]] },
  ] },
  { id: 'tyrol', name: 'Snow in Zillertal', about: 'Otis on skis for the first time.', ago: 0, month: 2, day: 14, many: [14, 26], who: [...FAMILY, ...FRIENDS], days: Array.from({ length: 6 }, (_, at) => ({ spots: ['tyrol'] as const, beats: SLOPES, text: ['Fresh snow on the first morning.', undefined, undefined, 'The day everybody came down by themselves.'][at] })) },
  { id: 'lisbon', name: 'Lisbon and the Algarve', about: 'First hills and trams, then nothing at all.', ago: 1, month: 5, day: 3, many: [18, 36], who: FAMILY, days: [
    { spots: ['lisbon'], beats: [FLY, ...LISBON], text: 'Off the plane and straight up the hill, with the cases.' }, { spots: ['lisbon', 'view'], beats: LISBON }, { spots: ['view'], beats: LISBON, text: 'Every evening we went to look at the same roofs.' }, { spots: ['lisbon'], beats: LISBON },
    { spots: ['algarve'], beats: [['road', 2, 9, 14], ...COAST], text: 'Down to the coast.' }, { spots: ['algarve'], beats: COAST }, { spots: ['algarve'], beats: COAST }, { spots: ['algarve'], beats: COAST }, { spots: ['algarve'], beats: [FLY, ...COAST] },
  ] },
  { id: 'cabin', name: 'The cabin in Sweden', about: 'No signal, a boat, and a great many mosquitoes.', ago: 1, month: 7, day: 19, many: [14, 28], who: [...FAMILY, ...FRIENDS], days: Array.from({ length: 8 }, (_, at) => ({ spots: ['cabin'] as const, beats: [['forest', 4, 8, 21.5], ['sailing', 3, 9, 21.8], ['stars', at % 3 === 1 ? 2 : 0, 23, 23.9], ['portrait', 2, 9, 21], ['plate', 1, 11, 20], ['flower', 1, 9, 20], ['together', 1, 10, 21], ['ducks', 1, 8, 21]] as const, text: ['Two days of driving, and then this.', undefined, undefined, 'It got dark for about an hour.'][at] })) },
  { id: 'ardennes', name: 'A weekend in the Ardennes', about: 'With Dewi, Thijs and Loes.', ago: 1, month: 11, day: 8, many: [14, 26], who: FRIENDS, days: [{ spots: ['ardennes'], beats: [['forest', 6, 9, 16.5], ['together', 2, 12, 21], ['found', 2, 10, 16], ['plate', 2, 18, 21], ['dogRun', 1, 10, 16]], text: 'Fog, mud and a very good fire.' }, { spots: ['ardennes'], beats: [['forest', 6, 9, 16.5], ['road', 2, 13, 18], ['portrait', 2, 10, 16]] }] },
  { id: 'barcelona', name: 'Barcelona', about: 'Four days without the children.', ago: 2, month: 9, day: 12, many: [18, 34], who: [['marit', 'jonas'], ['jonas'], ['marit']], days: [{ spots: ['barcelona'], beats: [FLY, ...LISBON], text: 'A hotel room with one bed and no toys.' }, { spots: ['barcelona'], beats: [...LISBON, ['museum', 3, 11, 18]] }, { spots: ['barceloneta'], beats: [['beach', 4, 11, 20.5], ['plate', 3, 13, 22], ['skyline', 3, 18, 22], ['portrait', 2, 12, 20]] }, { spots: ['barcelona'], beats: [...LISBON, ['concert', 3, 21, 23.5]] }] },
  { id: 'scotland', name: 'Scotland', about: 'Marit and Dewi, a week on foot.', ago: 3, month: 6, day: 6, many: [16, 30], who: [['dewi'], ['dewi', 'marit'], ['marit']], days: [{ spots: ['glencoe'], beats: PEAKS, text: 'Glen Coe, in every kind of weather in one afternoon.' }, { spots: ['glencoe'], beats: PEAKS }, { spots: ['skye'], beats: [['mountains', 5, 7, 22], ['cliffs', 3, 9, 21], ['polder', 2, 9, 21], ['portrait', 2, 9, 21]], text: 'Skye.' }, { spots: ['skye'], beats: [['mountains', 5, 7, 22], ['cliffs', 3, 9, 21], ['polder', 2, 9, 21], ['plate', 1, 18, 21]] }, { spots: ['skye'], beats: [['mountains', 5, 7, 22], ['road', 3, 9, 19]] }] },
  { id: 'texel-before', name: 'Texel with everybody', about: 'Three generations in one house.', ago: 3, month: 7, day: 15, many: [12, 24], who: [...GRAND, ...FAMILY], days: Array.from({ length: 6 }, () => ({ spots: ['texel'] as const, beats: ISLAND })) },
  { id: 'north', name: 'Northern lights', about: 'Three nights of waiting, and one of these.', ago: 4, month: 3, day: 2, many: [12, 24], who: [['marit', 'jonas'], ['jonas'], ['marit']], days: [{ spots: ['tromso'], beats: [FLY, ['snow', 4, 9, 17], ['mountains', 3, 9, 18]], text: 'Snow up to the windows.' }, { spots: ['tromso'], beats: [['stars', 7, 20.5, 23.8], ['snow', 3, 10, 17], ['coffee', 1, 9, 12]], text: 'And then it began.' }, { spots: ['tromso'], beats: [['mountains', 4, 9, 18], ['stars', 4, 20.5, 23.8], ['portrait', 1, 10, 17]] }] },
  { id: 'paris', name: 'Paris', about: 'The first weekend away in two years.', ago: 5, month: 9, day: 24, many: [16, 28], who: [['marit', 'jonas'], ['jonas'], ['marit']], days: [{ spots: ['paris'], beats: [['canal', 3, 10, 21], ['northStreet', 3, 10, 22], ['plate', 2, 12, 22], ['coffee', 2, 9, 12], ['portrait', 2, 10, 21]] }, { spots: ['louvre'], beats: [['museum', 6, 10, 17], ['roofs', 2, 16, 21], ['plate', 2, 12, 22], ['portrait', 1, 10, 20]] }] },
];
