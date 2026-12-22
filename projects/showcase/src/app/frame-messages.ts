/** What a stage and the page in its frame tell each other. */
export type ToFrame = { readonly ox: 'show'; readonly example: string; readonly dark: boolean };
export type FromFrame = { readonly ox: 'ready' } | { readonly ox: 'height'; readonly height: number };

/** The scene's name among a component's examples; the others have the id the docs give them. */
export const SCENE = 'scene';
