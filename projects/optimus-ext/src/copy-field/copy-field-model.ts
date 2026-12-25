/** One pending clear for the whole page: a newer copy restarts the wait. */
let pending: ReturnType<typeof setTimeout> | undefined;

/** Puts text on the clipboard; `false` when the browser refused (a page without focus, a blocked permission). */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies a secret and empties the clipboard `seconds` later (0: never), the way password managers
 * do. The browser gives no way to check what the clipboard holds without asking the viewer for
 * permission, so the clipboard is overwritten whatever it holds by then; copying something else in
 * the meantime through this function restarts the wait. Resolves `false` when the browser refused
 * the copy.
 */
export async function copyAndClear(text: string, seconds = 30): Promise<boolean> {
  const ok = await copyText(text);
  if (!ok) return ok;
  // What was copied before is gone from the clipboard, so its wait ends here.
  clearTimeout(pending);
  if (seconds <= 0) return ok;
  pending = setTimeout(() => {
    pending = undefined;
    // Rejected when the tab has no focus by then; the secret then stays, as in any web app.
    void navigator.clipboard?.writeText('').catch(() => undefined);
  }, seconds * 1000);
  return ok;
}
