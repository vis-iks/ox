/** Which texts are about the same thing. A real one asks a search engine; this one counts the words they share. */
const COMMON = new Set('a an and are as at be but by can cannot could do does for from get have how i in is it me my no not of on or our page see so that the them then there they this to too want was we what when where which who will with would you your'.split(' '));
const stem = (word: string): string => word.replace(/(ings?|ed|es|s)$/, '');
export const wordsOf = (text: string): readonly string[] => [...new Set((text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((own) => own.length > 2 && !COMMON.has(own)).map(stem))];

/** From 0 to 1: how much of the shorter text is in the other. The last word can be half typed. */
export function likeness(a: string, b: string): number {
  const [few, many] = [wordsOf(a), wordsOf(b)].sort((one, other) => one.length - other.length);
  if (!few.length) return 0;
  return few.filter((own) => many.some((other) => own === other || (own.length > 3 && (other.startsWith(own) || own.startsWith(other))))).length / few.length;
}
/** Those most like a text, the best first. */
export function mostLike<T>(text: string, all: readonly T[], textOf: (one: T) => string, least = 0.34): readonly T[] {
  return all.map((one) => ({ one, much: likeness(text, textOf(one)) })).filter(({ much }) => much >= least).sort((a, b) => b.much - a.much).map(({ one }) => one);
}
