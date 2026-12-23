import type { ImageMetadata } from 'astro';
import type { PhotoName } from '../content/imageAlts';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/images/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

/** Finds a photo by name, whatever its extension. Returns undefined when the file is missing. */
export function getPhoto(name: PhotoName): ImageMetadata | undefined {
  const match = Object.entries(files).find(([file]) => file.split('/').pop()?.replace(/\.\w+$/, '') === name);
  return match?.[1].default;
}
