import { Composition, registerRoot } from 'remotion';

import { DURATION, FPS } from './cues';
import { LaunchFilm } from './LaunchFilm';

registerRoot(() => (
  <Composition component={LaunchFilm} durationInFrames={DURATION * FPS} fps={FPS} height={1080} id="LaunchFilm" width={1920} />
));
