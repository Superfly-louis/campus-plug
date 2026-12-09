import { router } from 'expo-router';

import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { useAuth } from '@/lib/auth';
import { entryPath } from '@/lib/entry';

export default function NotFound() {
  const { session, recovery } = useAuth();

  return (
    <Screen>
      <EmptyState
        icon="search"
        title="Page not found"
        body="That screen is not in Campus Plug."
        actionLabel="Go home"
        onAction={() =>
          router.replace(
            entryPath({
              signedIn: Boolean(session),
              recovery,
            }),
          )
        }
      />
    </Screen>
  );
}
