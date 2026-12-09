export function entryPath(input: { signedIn: boolean; recovery: boolean }) {
  if (input.recovery) return '/reset-password';
  if (!input.signedIn) return '/welcome';
  return '/' as const;
}
