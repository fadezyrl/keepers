import {Linking, Platform} from 'react-native';

export type MapCoords = {
  latitude: number | null;
  longitude: number | null;
};

/**
 * Parse common Google Maps / Apple Maps / geo URLs for lat/lng.
 * Returns nulls when no coordinates are present.
 */
export function parseMapsUrl(input: string): MapCoords & {label?: string} {
  const raw = (input || '').trim();
  if (!raw) {
    return {latitude: null, longitude: null};
  }

  // geo:lat,lng or geo:0,0?q=lat,lng(label)
  const geo = raw.match(/^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (geo) {
    return {latitude: Number(geo[1]), longitude: Number(geo[2])};
  }

  // @lat,lng in Google Maps share URLs
  const at = raw.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (at) {
    return {latitude: Number(at[1]), longitude: Number(at[2])};
  }

  // ?q=lat,lng or query=lat,lng
  const q = raw.match(/[?&](?:q|query)=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (q) {
    return {latitude: Number(q[1]), longitude: Number(q[2])};
  }

  // ll=lat,lng
  const ll = raw.match(/[?&]ll=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i);
  if (ll) {
    return {latitude: Number(ll[1]), longitude: Number(ll[2])};
  }

  // destination=lat,lng
  const dest = raw.match(
    /[?&]destination=(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i,
  );
  if (dest) {
    return {latitude: Number(dest[1]), longitude: Number(dest[2])};
  }

  return {latitude: null, longitude: null};
}

export function hasValidCoords(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
): latitude is number {
  return (
    latitude != null &&
    longitude != null &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    !(latitude === 0 && longitude === 0)
  );
}

export async function openInMaps(opts: {
  label: string;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const label = (opts.label || '').trim() || 'Destination';
  const encoded = encodeURIComponent(label);
  const hasCoords = hasValidCoords(opts.latitude, opts.longitude);

  const primary = hasCoords
    ? Platform.select({
        ios: `maps:0,0?q=${encoded}&ll=${opts.latitude},${opts.longitude}`,
        android: `geo:${opts.latitude},${opts.longitude}?q=${encoded}`,
        default: `https://www.google.com/maps/search/?api=1&query=${opts.latitude},${opts.longitude}`,
      })
    : Platform.select({
        ios: `maps:0,0?q=${encoded}`,
        android: `geo:0,0?q=${encoded}`,
        default: `https://www.google.com/maps/search/?api=1&query=${encoded}`,
      });

  const fallback = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${opts.latitude},${opts.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encoded}`;

  try {
    await Linking.openURL(primary!);
  } catch {
    await Linking.openURL(fallback);
  }
}
