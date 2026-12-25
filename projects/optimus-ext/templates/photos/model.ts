import type { Sketch } from './pictures';

export type Page = 'photos' | 'search' | 'map' | 'people' | 'albums' | 'sharing' | 'favourites' | 'archive' | 'locked' | 'bin' | 'tidy';
/** Where you are: a page, and what is open on it. */
export interface Place {
  readonly page: Page;
  readonly album?: string;
  readonly person?: string;
  /** What is searched for. */
  readonly words?: string;
  /** A link, seen as somebody who got it. */
  readonly link?: string;
}

/** A `moving` picture is a photo with the second and a half around it. */
export type Kind = 'photo' | 'video' | 'moving';

/** A spot on the map with a name. */
export interface Spot {
  readonly name: string;
  readonly town: string;
  readonly country: string;
  readonly lat: number;
  readonly lng: number;
}
/** What the camera wrote down. */
export interface Shot {
  readonly camera: string;
  readonly lens: string;
  readonly focal: number;
  readonly aperture: number;
  /** One part of a second: `250` is 1/250. */
  readonly speed: number;
  readonly iso: number;
}

/** How light and colour are changed, each from -100 to 100. */
export interface Tones {
  readonly light: number;
  readonly contrast: number;
  readonly bright: number;
  readonly shadows: number;
  readonly warmth: number;
  readonly tint: number;
  readonly colour: number;
  readonly edges: number;
}
/** A piece of the picture, as shares of its width and height. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
/** What was changed in the editor. The original stays as it is; without an edit you see that. */
export interface Edit extends Tones {
  /** Quarter turns to the right. */
  readonly turns: 0 | 1 | 2 | 3;
  readonly flip: boolean;
  /** A few degrees, to get the horizon level. */
  readonly lean: number;
  readonly frame: Frame;
  readonly look: string;
}

export interface Photo {
  readonly id: string;
  readonly kind: Kind;
  /** Of the original, in points. */
  readonly width: number;
  readonly height: number;
  readonly at: Date;
  readonly name: string;
  /** What it is drawn from, or for your own files: the picture itself. */
  readonly sketch?: Sketch;
  readonly source?: string;
  /** Your own video: where it plays from. */
  readonly film?: string;
  readonly spot?: Spot;
  readonly shot?: Shot;
  readonly bytes: number;
  /** Who is in it. */
  readonly people: readonly string[];
  /** What is in it, in words to search for. */
  readonly things: readonly string[];
  readonly about: string;
  readonly favourite: boolean;
  readonly archived: boolean;
  readonly locked: boolean;
  /** When it went to the bin. */
  readonly binned?: Date;
  /** `me`, or who it belongs to: your partner, or somebody whose album you see. */
  readonly owner: string;
  readonly edit?: Edit;
  /** Pictures of the same moment have the same one. The first is on top. */
  readonly stack?: string;
  /** How long a video is. */
  readonly seconds: number;
  /** 0 is a blur, 1 is sharp. */
  readonly sharp: number;
  /** The same for two files that are exactly the same. */
  readonly print: string;
  readonly added: Date;
}

export interface Person {
  readonly id: string;
  /** Empty for a face that has no name yet. */
  readonly name: string;
  /** The photo their face is taken from; without one it is the clearest. */
  readonly cover?: string;
  readonly hidden: boolean;
  readonly favourite: boolean;
  readonly born?: string;
  /** Who they are in the pictures; more than one after a merge. */
  readonly faces: readonly string[];
}

/** A photo in an album, or a text between the photos. */
export type Entry = { readonly id: string; readonly photo: string } | { readonly id: string; readonly text: string };
export interface Remark {
  readonly id: string;
  readonly who: string;
  readonly at: Date;
  readonly text: string;
  /** The photo it is about; without one it is about the album. */
  readonly photo?: string;
}
export interface Member {
  readonly who: string;
  readonly may: 'see' | 'add';
}
export interface Album {
  readonly id: string;
  readonly name: string;
  readonly about: string;
  readonly owner: string;
  readonly cover?: string;
  readonly order: 'oldest' | 'newest' | 'own';
  readonly entries: readonly Entry[];
  readonly members: readonly Member[];
  /** Whether others may write and like. */
  readonly talk: boolean;
  readonly remarks: readonly Remark[];
  readonly likes: readonly { readonly who: string; readonly photo: string }[];
  readonly made: Date;
}
/** A link that opens an album or a few photos for whoever has it. */
export interface Link {
  readonly id: string;
  readonly name: string;
  readonly album?: string;
  readonly photos: readonly string[];
  readonly password: string;
  readonly until?: Date;
  readonly download: boolean;
  readonly upload: boolean;
  /** Whether place and camera are shown too. */
  readonly details: boolean;
  readonly made: Date;
  readonly views: number;
}
/** Somebody you share with. */
export interface Contact {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  /** Who they are in the pictures. */
  readonly face?: string;
}
