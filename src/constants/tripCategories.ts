import {ImageSourcePropType} from 'react-native';

export const TRIP_CATEGORIES = [
  'Desert Drives',
  'Mountain Drives',
  'Campings',
  'Off-Road Classes',
  'Cross-Countries Trips',
  'Events',
] as const;

export type TripCategory = (typeof TRIP_CATEGORIES)[number];

export type TripCategoryVisual = {
  code?: string;
  eyebrow: string;
  accent: string;
  image: ImageSourcePropType;
  imageUrl?: string | null;
};

export const CATEGORY_FALLBACK_IMAGES: Record<string, ImageSourcePropType> = {
  desert_drives: require('../../assets/images/trips/liwa.jpg'),
  mountain_drives: require('../../assets/images/trips/jebel.jpg'),
  campings: require('../../assets/images/trips/night-drive.jpg'),
  off_road_classes: require('../../assets/images/events/workshop.jpg'),
  cross_countries_trips: require('../../assets/images/trips/empty-quarter.jpg'),
  events: require('../../assets/images/events/meetup.jpg'),
};

export const TRIP_CATEGORY_VISUAL: Record<TripCategory, TripCategoryVisual> = {
  'Desert Drives': {
    code: 'desert_drives',
    eyebrow: 'Sand & dunes',
    accent: '#D2CEC6',
    image: CATEGORY_FALLBACK_IMAGES.desert_drives,
  },
  'Mountain Drives': {
    code: 'mountain_drives',
    eyebrow: 'High ground',
    accent: '#E5E1DA',
    image: CATEGORY_FALLBACK_IMAGES.mountain_drives,
  },
  Campings: {
    code: 'campings',
    eyebrow: 'Overnight trails',
    accent: '#A9A49B',
    image: CATEGORY_FALLBACK_IMAGES.campings,
  },
  'Off-Road Classes': {
    code: 'off_road_classes',
    eyebrow: 'Skill & training',
    accent: '#C8C2B8',
    image: CATEGORY_FALLBACK_IMAGES.off_road_classes,
  },
  'Cross-Countries Trips': {
    code: 'cross_countries_trips',
    eyebrow: 'Beyond borders',
    accent: '#B7B1A6',
    image: CATEGORY_FALLBACK_IMAGES.cross_countries_trips,
  },
  Events: {
    code: 'events',
    eyebrow: 'Club gatherings',
    accent: '#F3F0EA',
    image: CATEGORY_FALLBACK_IMAGES.events,
  },
};

export const ALL_TRIPS_CATEGORY_VISUAL = {
  eyebrow: 'Full catalogue',
  label: 'All Trips',
  image: require('../../assets/images/heroes/home.jpg') as ImageSourcePropType,
} as const;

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

export function fallbackImageForCategoryCode(
  code?: string | null,
): ImageSourcePropType {
  if (code && CATEGORY_FALLBACK_IMAGES[code]) {
    return CATEGORY_FALLBACK_IMAGES[code];
  }
  return ALL_TRIPS_CATEGORY_VISUAL.image;
}
