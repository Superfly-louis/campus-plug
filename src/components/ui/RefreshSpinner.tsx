import { RefreshControl } from 'react-native';

import type { Palette } from '@/constants/theme';

type RefreshControlArgs = {
  colors: Palette;
  refreshing: boolean;
  onRefresh: () => void;
};

export function refreshControlFor({ colors, refreshing, onRefresh }: RefreshControlArgs) {
  return (
    <RefreshControl
      colors={[colors.primaryInk]}
      onRefresh={onRefresh}
      progressBackgroundColor={colors.surface}
      refreshing={refreshing}
      tintColor={colors.primaryInk}
    />
  );
}
