import {hasValidCoords, parseMapsUrl} from '../src/utils/mapsLinks';

describe('parseMapsUrl', () => {
  test('parses @lat,lng Google Maps URLs', () => {
    const result = parseMapsUrl(
      'https://www.google.com/maps/place/Foo/@24.4539,54.3773,17z',
    );
    expect(result.latitude).toBeCloseTo(24.4539);
    expect(result.longitude).toBeCloseTo(54.3773);
  });

  test('parses geo: URLs', () => {
    const result = parseMapsUrl('geo:25.2048,55.2708');
    expect(result.latitude).toBeCloseTo(25.2048);
    expect(result.longitude).toBeCloseTo(55.2708);
  });

  test('returns nulls for plain destination text', () => {
    const result = parseMapsUrl('Liwa Oasis');
    expect(result.latitude).toBeNull();
    expect(result.longitude).toBeNull();
  });
});

describe('hasValidCoords', () => {
  test('rejects null island and missing values', () => {
    expect(hasValidCoords(0, 0)).toBe(false);
    expect(hasValidCoords(null, null)).toBe(false);
    expect(hasValidCoords(24.4, 54.3)).toBe(true);
  });
});
