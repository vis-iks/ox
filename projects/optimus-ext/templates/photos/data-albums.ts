import { startOf } from './data';
import { TRIPS } from './events';
import type { Album, Contact, Entry, Link, Photo, Remark } from './model';
import { addDays, daysBetween, dayStart } from './words';

/** Who you share with. Your partner is one of them. */
export const CONTACTS: readonly Contact[] = [
  { id: 'jonas', name: 'Jonas Adeyemi', email: 'jonas@hoekstra.example', face: 'jonas' },
  { id: 'greet', name: 'Greet Hoekstra', email: 'greet@hoekstra.example', face: 'greet' },
  { id: 'wim', name: 'Wim Hoekstra', email: 'wim@hoekstra.example', face: 'wim' },
  { id: 'saskia', name: 'Saskia Hoekstra', email: 'saskia@hoekstra.example', face: 'saskia' },
  { id: 'dewi', name: 'Dewi Santoso', email: 'dewi@santoso.example', face: 'dewi' },
  { id: 'thijs', name: 'Thijs Bakker', email: 'thijs@bakker.example', face: 'thijs' },
];
/** What people write under a journey, a while after it. */
const SAID: Readonly<Record<string, readonly (readonly [who: string, text: string, days: number, onPhoto?: boolean])[]>> = {
  dolomites: [['greet', 'What a view! And how brown you all are.', 2], ['saskia', 'Is that Otis at the very top?', 3, true], ['jonas', 'It is. He did not want to come down.', 3, true], ['wim', 'We walked there in 1979. The hut had no door then.', 6]],
  texel: [['wim', 'The bicycle ride counts double with that wind.', 1], ['greet', 'This one goes on the wall.', 2, true]],
  copenhagen: [['dewi', 'We go in spring, please send the name of the hotel.', 4], ['greet', 'Fenna looks so grown-up here.', 5, true]],
  lisbon: [['saskia', 'I can smell the fish from here.', 2], ['dewi', 'That blue! Did you change anything?', 4, true], ['greet', 'Lovely. When do you come and tell us everything?', 5]],
  cabin: [['jonas', 'I miss the boat.', 9], ['wim', 'Good knots.', 10, true]],
  ardennes: [['dewi', 'Added ours too.', 1], ['thijs', 'My shoes are still not dry.', 3]],
};
const id = (() => { let made = 0; return (kind: string): string => `${kind}-${++made}`; })();
const photoEntry = (photo: string): Entry => ({ id: id('e'), photo });
/** At most so many, spread over the whole. */
const spread = <T>(all: readonly T[], most: number): readonly T[] => (all.length <= most ? all : Array.from({ length: most }, (_, at) => all[Math.floor((at / most) * all.length)]));
const shows = (photo: Photo): boolean => !['paper', 'screenshot', 'whiteboard', 'drops'].includes(photo.sketch?.scene ?? '') && photo.sharp > 0.3;

/** An album for every journey, with a text where a new part begins, and a few that grew over the years. */
export function makeAlbums(all: readonly Photo[], now = new Date()): readonly Album[] {
  const old = all.filter((own) => !own.binned && !own.locked && shows(own) && (!own.stack || own.print.endsWith('-0'))).reverse();
  const today = dayStart(now);
  const trips = TRIPS.map((trip): Album => {
    const start = startOf(trip, today);
    const end = addDays(start, trip.days.length);
    const own = spread(old.filter(({ at }) => at >= start && at < end), 90);
    const entries = trip.days.flatMap((day, at): readonly Entry[] => [...(day.text ? [{ id: id('e'), text: day.text }] : []), ...own.filter((photo) => daysBetween(start, photo.at) === at).map((photo) => photoEntry(photo.id))]);
    const faces = own.filter(({ people, sketch }) => people.length && ['portrait', 'together'].includes(sketch!.scene));
    const said = SAID[trip.id] ?? [];
    const remarks = said.map(([who, text, days, onPhoto]): Remark => ({ id: id('r'), who, text, at: new Date(Math.min(now.getTime() - 3_600_000, addDays(end, days).getTime() + 50_000_000)), photo: onPhoto ? faces[1]?.id : undefined }));
    const cover = own.filter(({ width, height, kind, sketch }) => width > height && kind === 'photo' && ['mountains', 'beach', 'canal', 'cliffs', 'roofs', 'sailing', 'snow', 'stars', 'forest', 'museum'].includes(sketch!.scene));
    return {
      id: trip.id, name: trip.name, about: trip.about, owner: 'me', order: 'oldest', entries, talk: true, remarks, made: end, cover: cover[Math.floor(cover.length * 0.6)]?.id,
      members: said.length ? [{ who: 'jonas', may: 'add' }, ...[...new Set(said.map(([who]) => who))].filter((who) => who !== 'jonas').map((who) => ({ who, may: who === 'dewi' && trip.id === 'ardennes' ? 'add' : 'see' }) as const)] : [],
      likes: said.length ? faces.slice(0, 6).flatMap((photo, at) => ['greet', 'saskia', 'dewi'].slice(0, (at % 3) + 1).map((who) => ({ who, photo: photo.id }))) : [],
    };
  });
  const collect = (key: string, name: string, about: string, which: (photo: Photo) => boolean, most: number, more: Partial<Album> = {}): Album => {
    const own = spread(old.filter(which), most);
    const cover = own.filter(({ width, height }) => width >= height);
    return { id: key, name, about, owner: 'me', order: 'newest', entries: own.map((photo) => photoEntry(photo.id)), talk: true, members: [], remarks: [], likes: [], made: addDays(today, -400), cover: cover[Math.floor(cover.length * 0.8)]?.id, ...more };
  };
  const of = (...scenes: readonly string[]) => ({ sketch }: Photo): boolean => scenes.includes(sketch!.scene);
  return [
    ...trips,
    collect('children', 'Fenna and Otis', 'One for every month, more or less.', (own) => of('portrait', 'together', 'baby', 'birthday')(own) && own.people.length < 3 && own.people.some((who) => who === 'fenna' || who === 'otis'), 120, { members: [{ who: 'jonas', may: 'add' }, { who: 'greet', may: 'see' }, { who: 'wim', may: 'see' }], remarks: [{ id: id('r'), who: 'greet', at: addDays(now, -2), text: 'I look at this one every morning with my coffee.' }] }),
    collect('pip', 'Pip', 'A dog who does not know what sitting still is.', of('dog', 'dogRun'), 80),
    collect('table', 'On the table', 'So we remember what was good.', of('plate', 'coffee'), 60),
    collect('drawings', 'Drawings', 'The paper goes, the photo stays.', of('crayons'), 60),
    collect('farm', 'The farm', '', ({ spot }) => spot?.town === 'Dwingeloo', 90, { owner: 'greet', members: [{ who: 'me', may: 'add' }, { who: 'jonas', may: 'see' }, { who: 'saskia', may: 'add' }], remarks: [{ id: id('r'), who: 'wim', at: addDays(now, -9), text: 'The barn door is painted again. Photo follows.' }] }),
    collect('concerts', 'Concerts', '', of('concert'), 50, { owner: 'saskia', members: [{ who: 'me', may: 'add' }] }),
    { id: 'empty', name: 'For the calendar', about: 'Twelve of the best. Still to choose.', owner: 'me', order: 'own', entries: [], talk: false, members: [], remarks: [], likes: [], made: addDays(today, -200) },
  ];
}
export function makeLinks(albums: readonly Album[], all: readonly Photo[], now = new Date()): readonly Link[] {
  const parties = all.filter(({ sketch, binned, locked }) => sketch?.scene === 'birthday' && !binned && !locked).slice(0, 14).map((own) => own.id);
  return [
    { id: 'k7Qm2x', name: 'Texel this summer', album: 'texel', photos: [], password: 'schapen', until: addDays(now, 24), download: true, upload: true, details: false, made: addDays(now, -20), views: 41 },
    { id: 'Zp04dw', name: 'The party', photos: parties, password: '', until: addDays(now, 6), download: true, upload: false, details: false, made: addDays(now, -8), views: 12 },
    { id: 'b91LsT', name: 'Lisbon and the Algarve', album: 'lisbon', photos: [], password: '', until: addDays(now, -11), download: false, upload: false, details: true, made: addDays(now, -72), views: 87 },
  ].filter(({ album }) => !album || albums.some(({ id: own }) => own === album));
}
