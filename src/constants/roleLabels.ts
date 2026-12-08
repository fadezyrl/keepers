/** User-facing club role labels. Internal codes stay marshall / pre_marshall. */
export const ROLE_DISPLAY_NAMES: Record<string, string> = {
  super_admin: 'Super Admin',
  admin: 'Admin',
  marshall: 'Ranger',
  pre_marshall: 'Pre-Ranger',
  member: 'Member',
  ranger: 'Ranger',
  pre_ranger: 'Pre-Ranger',
};

export function roleDisplayName(code?: string | null): string | null {
  if (!code) return null;
  const key = String(code).trim().toLowerCase();
  return ROLE_DISPLAY_NAMES[key] || null;
}
