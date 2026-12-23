/** A piece of text, marked when it matched the search. */
export interface TextSegment {
  readonly text: string;
  readonly match: boolean;
}

/**
 * `text` cut into plain and matching pieces for every case-insensitive occurrence of `query`, so a
 * template can wrap the matches in `<mark>` without HTML. An empty query gives one plain piece.
 */
export function highlightSegments(text: string, query: string): readonly TextSegment[] {
  const needle = query.toLowerCase();
  if (!needle || !text) return [{ text, match: false }];
  const haystack = text.toLowerCase();
  const segments: TextSegment[] = [];
  let from = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, at + needle.length)) {
    if (at > from) segments.push({ text: text.slice(from, at), match: false });
    segments.push({ text: text.slice(at, at + needle.length), match: true });
    from = at + needle.length;
  }
  if (from < text.length) segments.push({ text: text.slice(from), match: false });
  return segments;
}

/** Whether `text` contains `query`, case-insensitive; an empty query matches everything. */
export function matchesQuery(text: string, query: string): boolean {
  return !query || text.toLowerCase().includes(query.toLowerCase());
}
