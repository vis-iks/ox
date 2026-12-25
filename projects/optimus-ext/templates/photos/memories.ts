import type { Show } from './desk';
import type { Album, Photo } from './model';
import { addDays, between, count, daysBetween } from './words';

export interface Memory extends Show {
  readonly cover: string;
}
const DULL = ['paper', 'screenshot', 'whiteboard', 'drops', 'coffee'];
const nice = (photo: Photo): boolean => photo.sharp > 0.4 && !DULL.includes(photo.sketch?.scene ?? '') && (photo.sketch?.hour ?? 12) < 22.5;
/** At most so many, spread over the whole, favourites first in line. */
function best(photos: readonly Photo[], most: number): readonly Photo[] {
  if (photos.length <= most) return photos;
  const loved = photos.filter(({ favourite }) => favourite).slice(0, most / 2);
  const rest = photos.filter((own) => !loved.includes(own));
  const more = most - loved.length;
  return [...loved, ...Array.from({ length: more }, (_, at) => rest[Math.floor((at / more) * rest.length)])].sort((a, b) => a.at.getTime() - b.at.getTime());
}
const memory = (id: string, title: string, about: string, photos: readonly Photo[], cover = photos.find(({ favourite, people }) => favourite || people.length) ?? photos[0]): Memory => ({ id, title, about, cover: cover.id, photos: photos.map((own) => own.id) });

/** What the page brings back today: these days in earlier years, a journey, and the children as they grew. */
export function memoriesOf(timeline: readonly Photo[], albums: readonly Album[], people: readonly { readonly id: string; readonly name: string; readonly born?: string }[], now = new Date()): readonly Memory[] {
  const good = timeline.filter(nice);
  const years = Array.from({ length: 8 }, (_, at) => at + 1).flatMap((ago) => {
    const day = new Date(now.getFullYear() - ago, now.getMonth(), now.getDate());
    const own = best(good.filter(({ at }) => Math.abs(daysBetween(at, day)) <= 3).reverse(), 14);
    return own.length < 4 ? [] : [memory(`year-${ago}`, count(ago, 'year') + ' ago', between(own[0].at, own.at(-1)!.at), own)];
  });
  const byId = new Map(good.map((own) => [own.id, own]));
  const journeys = albums.filter(({ owner, order, entries }) => owner === 'me' && order === 'oldest' && entries.length > 20).slice(0, 3).map((album) => {
    const own = best(album.entries.flatMap((entry) => ('photo' in entry ? (byId.get(entry.photo) ?? []) : [])), 18);
    return own.length > 5 ? memory(`album-${album.id}`, album.name, album.about, own, byId.get(album.cover ?? '') ?? own[0]) : null;
  }).filter((own) => !!own);
  const grown = people.flatMap(({ id, name }) => {
    const all = good.filter((own) => own.people.includes(id) && own.people.length === 1 && ['portrait', 'baby', 'birthday'].includes(own.sketch?.scene ?? ''));
    const perYear = [...new Set(all.map(({ at }) => at.getFullYear()))].reverse().flatMap((year) => best(all.filter(({ at }) => at.getFullYear() === year), 2)).sort((a, b) => a.at.getTime() - b.at.getTime());
    return perYear.length > 5 ? [memory(`grown-${id}`, `${name} through the years`, `${perYear[0].at.getFullYear()} to ${perYear.at(-1)!.at.getFullYear()}`, perYear, perYear.at(-1))] : [];
  });
  const lately = best(good.filter(({ at }) => at > addDays(now, -31)).reverse(), 16);
  return [...years.slice(0, 5), ...journeys.slice(0, 2), ...grown, ...(lately.length > 7 ? [memory('lately', 'The last few weeks', between(lately[0].at, lately.at(-1)!.at), lately)] : []), ...years.slice(5)];
}
