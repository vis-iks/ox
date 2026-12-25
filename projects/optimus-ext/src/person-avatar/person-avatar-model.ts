/** `Ada Vermeer` is `AV`, `Jan van der Berg` is `JB`, `noor` is `N`: the first letters of the first and the last word. */
export function personInitials(name: string): string {
  const words = name.split(/[\s._-]+/).map((word) => word.match(/[\p{L}\p{N}]/u)?.[0]).filter((letter) => letter !== undefined);
  return (words.length > 1 ? `${words[0]}${words.at(-1)}` : (words[0] ?? '')).toUpperCase();
}
