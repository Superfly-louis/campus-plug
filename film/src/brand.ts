import { loadFont } from '@remotion/fonts';
import { staticFile } from 'remotion';

/** App colours, white mode. Kept in step with src/constants/theme.ts. */
export const c = {
  night: '#0D0722',
  nightBuilding: '#1A1040',
  white: '#FFFFFF',
  mist: '#F4F0FA',
  border: '#E4DEEF',
  violet: '#5B33EE',
  violetDeep: '#4420C9',
  violetSoft: '#A48CFF',
  indigo: '#323CA1',
  lilac: '#B07AEF',
  lilacInk: '#743BBA',
  lime: '#B5F94D',
  limeSoft: 'rgba(181, 249, 77, 0.45)',
  limeDeep: '#8FD91F',
  limeInk: '#3A6A10',
  warning: '#FCCE51',
  text: '#1B1233',
  muted: '#5C5670',
  onVioletMuted: '#E6DEFB',
  navy: '#071B36',
  haze: '#C9BEFA',
} as const;

export const font = {
  display: 'Anybody',
  dm: 'DM Sans',
  jakarta: 'Plus Jakarta Sans',
} as const;

void loadFont({ family: font.display, url: staticFile('fonts/anybody.woff2'), weight: '100 900', stretch: '50% 150%' });
for (const [family, file, weight] of [
  [font.dm, 'DMSans_400Regular', '400'],
  [font.dm, 'DMSans_500Medium', '500'],
  [font.dm, 'DMSans_600SemiBold', '600'],
  [font.jakarta, 'PlusJakartaSans_600SemiBold', '600'],
  [font.jakarta, 'PlusJakartaSans_700Bold', '700'],
  [font.jakarta, 'PlusJakartaSans_800ExtraBold', '800'],
] as const) {
  void loadFont({ family, url: staticFile(`fonts/${file}.ttf`), weight });
}
