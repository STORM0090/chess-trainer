import './realistic.css';

const files = import.meta.glob<string>('../../../../content/styles/realistic/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** The pictures of the pieces and of the wooden board. They are kept, so the browser keeps them too. */
const pictures: HTMLImageElement[] = [];

/** Resolves when every picture is here: a board is never shown without its pieces or squares. */
export async function loadPictures(): Promise<void> {
  if (pictures.length > 0) return;
  const loaded = Object.values(files).map((src) => Object.assign(new Image(), { src }));
  await Promise.all(loaded.map((picture) => picture.decode()));
  pictures.push(...loaded);
}
