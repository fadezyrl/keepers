export const TRIP_CATEGORIES = [
  'Desert Drives',
  'Mountain Drives',
  'Campings',
  'Off-Road Classes',
  'Cross-Countries Trips',
  'Events',
] as const;

export type TripCategory = (typeof TRIP_CATEGORIES)[number];

export const TRIP_CATEGORY_VISUAL: Record<
  TripCategory,
  {eyebrow: string; accent: string}
> = {
  'Desert Drives': {eyebrow: 'Sand & dunes', accent: '#D2CEC6'},
  'Mountain Drives': {eyebrow: 'High ground', accent: '#E5E1DA'},
  Campings: {eyebrow: 'Overnight trails', accent: '#A9A49B'},
  'Off-Road Classes': {eyebrow: 'Skill & training', accent: '#C8C2B8'},
  'Cross-Countries Trips': {eyebrow: 'Beyond borders', accent: '#B7B1A6'},
  Events: {eyebrow: 'Club gatherings', accent: '#F3F0EA'},
};

const LEGACY_MAP: Record<string, TripCategory> = {
  'Camping Drives': 'Campings',
  'Trips & Events': 'Events',
};

export function isTripCategory(value: unknown): value is TripCategory {
  return (
    typeof value === 'string' &&
    (TRIP_CATEGORIES as readonly string[]).includes(value)
  );
}

export function normalizeTripCategory(
  value: string | null | undefined,
): TripCategory | null {
  if (!value) {
    return null;
  }
  const mapped = LEGACY_MAP[value.trim()] || value.trim();
  return isTripCategory(mapped) ? mapped : null;
}

export function normalizeTripCategories(
  values: Array<string | null | undefined> | null | undefined,
  fallback?: string | null,
): TripCategory[] {
  const raw = [...(values || [])];
  if (fallback) {
    raw.push(fallback);
  }
  const out: TripCategory[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    const name = normalizeTripCategory(item);
    if (!name || seen.has(name)) {
      continue;
    }
    seen.add(name);
    out.push(name);
  }
  return out;
}
