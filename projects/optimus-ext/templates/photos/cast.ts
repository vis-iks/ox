import type { Looks } from './draw-face';

/** Somebody who is in the pictures again and again. Without a name they are a face nobody named yet. */
export interface Cast {
  readonly id: string;
  readonly name?: string;
  readonly born: number;
  readonly looks: Looks;
  /** From which year until which year they had a beard. */
  readonly beard?: readonly [number, number];
}

export const CAST: readonly Cast[] = [
  { id: 'marit', name: 'Marit Hoekstra', born: 1986, looks: { skin: '#f0c4a4', hair: '#a4552b', cut: 'bob', eyes: '#4f7a5a', freckles: true, wears: ['#2f6f6a', '#e0a83a', '#f1e6d6', '#24405e'] } },
  { id: 'jonas', name: 'Jonas Adeyemi', born: 1984, looks: { skin: '#8a5a3c', hair: '#1f1815', cut: 'crop', eyes: '#3a241a', wears: ['#c8653f', '#e6dccb', '#3f5f8f', '#6a7f4a'] }, beard: [2021, 2030] },
  { id: 'fenna', name: 'Fenna', born: 2016.4, looks: { skin: '#c48e69', hair: '#4a2a1a', cut: 'curls', eyes: '#4a3020', freckles: true, wears: ['#e8829a', '#f0b632', '#5aa0a6', '#c8453f'] } },
  { id: 'otis', name: 'Otis', born: 2019.6, looks: { skin: '#b9805a', hair: '#2f1e16', cut: 'short', eyes: '#3a241a', wears: ['#3b82b5', '#4f9c5f', '#f0b632', '#d8433b'] } },
  { id: 'wim', name: 'Wim', born: 1953, looks: { skin: '#eec1a2', hair: '#b9b4ab', cut: 'bald', glasses: true, wears: ['#5a6b7a', '#8a5a48', '#e6dccb'] } },
  { id: 'greet', name: 'Greet', born: 1955, looks: { skin: '#f2cbb0', hair: '#cfcac0', cut: 'curls', eyes: '#5a7f9a', glasses: true, wears: ['#7a5a9c', '#c86a7a', '#5aa0a6'] } },
  { id: 'saskia', name: 'Saskia', born: 1990, looks: { skin: '#f0c6a8', hair: '#d9a95c', cut: 'long', eyes: '#4f7f9a', wears: ['#c8453f', '#24405e', '#f0c2b0'] } },
  { id: 'dewi', name: 'Dewi', born: 1987, looks: { skin: '#c9966c', hair: '#17120f', cut: 'bun', eyes: '#2f1f16', wears: ['#e0a83a', '#8f3f52', '#e6dccb'] } },
  { id: 'thijs', name: 'Thijs', born: 1985, looks: { skin: '#efc3a2', hair: '#c98f4e', cut: 'side', eyes: '#5a7f9a', beard: true, glasses: true, wears: ['#3f7d5a', '#24405e', '#d9805a'] } },
  { id: 'loes', name: 'Loes', born: 2016.8, looks: { skin: '#f1cbae', hair: '#e0b46a', cut: 'pigtails', eyes: '#5a8f9a', wears: ['#7a5a9c', '#e8829a', '#5aa0a6'] } },
  { id: 'face-1', born: 1979, looks: { skin: '#e6b48e', hair: '#5a3a26', cut: 'tail', eyes: '#4a3020' } },
  { id: 'face-2', born: 1992, looks: { skin: '#6f452d', hair: '#120e0c', cut: 'curls', eyes: '#2a1a12' } },
  { id: 'face-3', born: 1970, looks: { skin: '#edbf9f', hair: '#8a8379', cut: 'short', beard: true } },
  { id: 'face-4', born: 2017.2, looks: { skin: '#e9bb98', hair: '#8a5a34', cut: 'side' } },
];
const byId = new Map(CAST.map((one) => [one.id, one]));
export const castOf = (id: string): Cast | undefined => byId.get(id);
