import type { Database } from '../../types/database.types';

export type Profile = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'id' | 'full_name' | 'phone' | 'avatar_url' | 'campus_location' | 'role'
>;

export type UserRole = Profile['role'];

export function roleLabel(role: UserRole): string {
  if (role === 'admin') return 'Admin';
  if (role === 'vendor') return 'Vendor';
  return 'Buyer';
}
