// Parts of the app that are loaded when they are needed. Vite asks for a style sheet only once: when
// it did not come, the next try to open the same part would go on without it and look wrong. So the
// style sheets that failed are kept here and asked for again.

const failed = new Set<HTMLLinkElement>();

// The error of a link does not bubble, but it can be caught on its way down.
document.addEventListener(
  'error',
  ({ target }) => {
    if (target instanceof HTMLLinkElement && target.rel === 'stylesheet') failed.add(target);
  },
  true,
);

const again = (old: HTMLLinkElement): Promise<void> =>
  new Promise((done, fail) => {
    const link = old.cloneNode() as HTMLLinkElement;
    link.onload = () => done();
    link.onerror = () => fail(new Error(`No style sheet: ${link.href}`));
    failed.delete(old);
    old.replaceWith(link);
  });

/** Loads a part of the app, after the style sheets that are missing so far. */
export async function loadPart<Part>(load: () => Promise<Part>): Promise<Part> {
  await Promise.all([...failed].map(again));
  return load();
}
