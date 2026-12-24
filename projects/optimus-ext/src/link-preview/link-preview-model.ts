/** The site of an address, as a reader knows it: `https://www.example.com/a` is `example.com`. What is no address comes back as it is. */
export function siteOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return href;
  }
}

/** The first web address in a text, or `null`: what a preview can be made of. A full stop or bracket after it is not part of it. */
export function firstLink(text: string): string | null {
  return /https?:\/\/[^\s<>"]+/.exec(text)?.[0].replace(/[).,!?:;'\]]+$/, '') ?? null;
}
