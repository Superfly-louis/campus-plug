import { router, useSegments, type Href } from 'expo-router';
import { createContext, useContext, useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Platform } from 'react-native';
import { usePanGesture, type PanGesture } from 'react-native-gesture-handler';

const pages = ['index', 'explore', 'messages', 'orders', 'profile'] as const;

const hrefs = ['/', '/explore', '/messages', '/orders', '/profile'] as const satisfies readonly Href[];

export const TabSwipeContext = createContext<PanGesture | null>(null);

export function useTabSwipe() {
  return useContext(TabSwipeContext);
}

function tabIndex(segments: readonly string[]): number {
  if (!segments.includes('(main)')) return -1;
  const name = segments[segments.length - 1];
  if (name === '(main)' || name === 'index') return 0;
  return pages.indexOf(name as (typeof pages)[number]);
}

const MainTabsContext = createContext<RefObject<number> | null>(null);

/**
 * Marks everything inside the tab navigator as a tab page. Pages read this instead of the current
 * route, because the route changes for every mounted page whenever any screen opens.
 */
export function MainTabsProvider({ children }: { children: ReactNode }) {
  const index = tabIndex(useSegments());
  const current = useRef(index);
  useEffect(() => {
    current.current = index;
  }, [index]);
  return <MainTabsContext.Provider value={current}>{children}</MainTabsContext.Provider>;
}

export function useInMainTabs(): boolean {
  return useContext(MainTabsContext) !== null;
}

export function useMainTabSwipe(): PanGesture | null {
  const currentTab = useContext(MainTabsContext);
  // Android's gesture wrapper uses display:contents, which hides the page.
  const enabled = currentTab !== null && Platform.OS !== 'android';

  const gesture = usePanGesture({
    enabled,
    activeOffsetX: [-48, 48],
    failOffsetY: [-28, 28],
    disableReanimated: true,
    runOnJS: true,
    onDeactivate: (event) => {
      if (event.canceled) return;
      const current = currentTab?.current ?? -1;
      if (current < 0) return;
      if (event.translationX <= -48 && current < hrefs.length - 1) {
        router.navigate(hrefs[current + 1]);
        return;
      }
      if (event.translationX >= 48 && current > 0) router.navigate(hrefs[current - 1]);
    },
  });

  return enabled ? gesture : null;
}
