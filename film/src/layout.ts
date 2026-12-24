import { useVideoConfig } from 'remotion';

/** The wide film is 1920 x 1080. The posting version is 1080 x 1920. */
export function useTall() {
  const { width, height } = useVideoConfig();
  return height > width;
}
