import type { Photo } from './model';

/** The same picture more than once: the one worth keeping first. */
export interface Twins {
  readonly id: string;
  readonly photos: readonly Photo[];
}
/** From how much a file is big. */
export const BIG = 200e6;

/** The best of the same: with everything the camera wrote down, then the biggest, then the oldest file. */
const better = (a: Photo, b: Photo): number => Number(!!b.shot) - Number(!!a.shot) || b.width * b.height - a.width * a.height || a.added.getTime() - b.added.getTime();
export function twinsOf(photos: readonly Photo[]): readonly Twins[] {
  const all = new Map<string, Photo[]>();
  for (const own of photos) all.set(own.print, [...(all.get(own.print) ?? []), own]);
  return [...all].filter(([, own]) => own.length > 1).map(([id, own]) => ({ id, photos: own.sort(better) }));
}
export const bigOf = (photos: readonly Photo[]): readonly Photo[] => photos.filter(({ bytes }) => bytes >= BIG).sort((a, b) => b.bytes - a.bytes);
export const blurredOf = (photos: readonly Photo[]): readonly Photo[] => photos.filter(({ sharp, kind }) => sharp < 0.25 && kind === 'photo');
/** Screenshots older than a year: they were useful for a day. */
export const oldScreensOf = (photos: readonly Photo[], now = new Date()): readonly Photo[] => photos.filter(({ sketch, at, favourite }) => sketch?.scene === 'screenshot' && !favourite && at < new Date(now.getFullYear() - 1, now.getMonth(), now.getDate()));
