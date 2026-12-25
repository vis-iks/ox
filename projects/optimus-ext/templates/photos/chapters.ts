import type { Album, Entry, Photo } from './model';

/** A text with the photos that follow it. Before the first text there may be photos without one. */
export interface Chapter {
  readonly text?: { readonly id: string; readonly text: string };
  readonly photos: readonly Photo[];
}

/** An album as it reads: chapters in the order you chose. By date, a chapter goes where its first photo goes, and its text goes with it. */
export function chaptersOf({ entries, order }: Pick<Album, 'entries' | 'order'>, photo: (id: string) => Photo | undefined): readonly Chapter[] {
  const all: { text?: { id: string; text: string }; photos: Photo[] }[] = [{ photos: [] }];
  for (const entry of entries) {
    if ('text' in entry) all.push({ text: entry, photos: [] });
    else {
      const own = photo(entry.photo);
      if (own && !own.binned) all.at(-1)!.photos.push(own);
    }
  }
  const used = all.filter(({ text, photos }) => text || photos.length);
  if (order === 'own') return used;
  const way = order === 'oldest' ? 1 : -1;
  const byDate = (a: Photo, b: Photo): number => way * (a.at.getTime() - b.at.getTime());
  used.forEach(({ photos }) => photos.sort(byDate));
  // A text without photos stays behind the chapter it was behind.
  let last = 0;
  const places = used.map((own) => [own, (last = own.photos[0]?.at.getTime() ?? last)] as const);
  return places.sort((a, b) => way * (a[1] - b[1])).map(([own]) => own);
}

/** Puts photos into an album where they belong: by date in the chapter around that day, or at the end when you arrange it yourself. What is in it already is not put in twice. */
export function placeIn({ entries, order }: Pick<Album, 'entries' | 'order'>, photos: readonly Photo[], photo: (id: string) => Photo | undefined, id: (photo: Photo) => string): readonly Entry[] {
  const known = new Set(entries.flatMap((own) => ('photo' in own ? own.photo : [])));
  const all = [...entries];
  for (const own of photos) {
    if (known.has(own.id)) continue;
    known.add(own.id);
    const entry: Entry = { id: id(own), photo: own.id };
    const after = order === 'own' ? all.length - 1 : all.reduce((last, one, index) => { const at = 'photo' in one ? photo(one.photo)?.at : undefined; return at && (order === 'oldest' ? at <= own.at : at >= own.at) ? index : last; }, -1);
    // Before everything else means behind the first text, not above it.
    all.splice(after < 0 ? (all[0] && 'text' in all[0] ? 1 : 0) : after + 1, 0, entry);
  }
  return all;
}
/** Moves entries so they come before another one, or to the end. */
export function moveBefore(entries: readonly Entry[], ids: readonly string[], before: string | null): readonly Entry[] {
  const these = new Set(ids);
  const moving = entries.filter((own) => these.has(own.id));
  const rest = entries.filter((own) => !these.has(own.id));
  const at = before ? rest.findIndex((own) => own.id === before) : -1;
  return at < 0 ? [...rest, ...moving] : [...rest.slice(0, at), ...moving, ...rest.slice(at)];
}
