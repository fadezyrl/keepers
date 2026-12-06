import {academyAssetUrl} from '../src/api/keepersApi';

describe('academyAssetUrl', () => {
  it('returns empty string for missing paths', () => {
    expect(academyAssetUrl(null)).toBe('');
    expect(academyAssetUrl(undefined)).toBe('');
  });

  it('keeps absolute URLs intact', () => {
    expect(academyAssetUrl('https://cdn.example/manual.pdf')).toBe(
      'https://cdn.example/manual.pdf',
    );
  });

  it('prefixes relative Academy media paths with the API base', () => {
    const url = academyAssetUrl(
      '/academy/media?path=pages%2Fpage-01.jpg&exp=1&sig=abc',
    );
    expect(url).toContain('/academy/media?path=pages%2Fpage-01.jpg');
    expect(url.startsWith('http')).toBe(true);
  });
});
