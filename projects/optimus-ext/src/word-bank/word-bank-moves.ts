/** The moves on an answer (a list of tile ids), pure so they test without a component. */

/** `answer` with tile `id` put at `index` (the end without one); a tile already in it moves there. */
export function placeTile(answer: readonly string[], id: string, index = answer.length): readonly string[] {
  const rest = answer.filter((one) => one !== id);
  const at = Math.max(0, Math.min(index, rest.length));
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

/** `answer` without tile `id`. */
export function removeTile(answer: readonly string[], id: string): readonly string[] {
  return answer.filter((one) => one !== id);
}

/** `answer` with the tile at `from` moved to `to` (both clamped); the same array when nothing moves. */
export function moveTile(answer: readonly string[], from: number, to: number): readonly string[] {
  if (from < 0 || from >= answer.length) return answer;
  const target = Math.max(0, Math.min(to, answer.length - 1));
  if (target === from) return answer;
  const next = [...answer];
  const [id] = next.splice(from, 1);
  next.splice(target, 0, id);
  return next;
}
