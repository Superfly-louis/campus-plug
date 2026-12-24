import { Audio } from '@remotion/media';
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

import { c } from './brand';
import { End } from './End';
import { Journey } from './Journey';
import { Power } from './Power';

export function LaunchFilm() {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <AbsoluteFill style={{ background: c.white, overflow: 'hidden' }}>
      <Power t={t} />
      <Journey t={t} />
      <End t={t} />
      <Audio src={staticFile('sound.wav')} />
    </AbsoluteFill>
  );
}
