import {
  resolveChatImagePreviewUri,
  resolveChatImageViewerUri,
} from '../src/chat/chatImageUri';

describe('resolveChatImageViewerUri', () => {
  it('prefers the full-resolution url over thumbnail', () => {
    expect(
      resolveChatImageViewerUri({
        url: 'https://cdn.example/full.jpg',
        thumbnailUrl: 'https://cdn.example/thumb.jpg',
      }),
    ).toBe('https://cdn.example/full.jpg');
  });

  it('falls back to thumbnail when full url is missing', () => {
    expect(
      resolveChatImageViewerUri({
        url: null,
        thumbnailUrl: 'https://cdn.example/thumb.jpg',
      }),
    ).toBe('https://cdn.example/thumb.jpg');
  });

  it('returns null when no image urls exist', () => {
    expect(resolveChatImageViewerUri({url: '  ', thumbnailUrl: null})).toBe(
      null,
    );
  });
});

describe('resolveChatImagePreviewUri', () => {
  it('prefers thumbnail for bubble preview', () => {
    expect(
      resolveChatImagePreviewUri({
        url: 'https://cdn.example/full.jpg',
        thumbnailUrl: 'https://cdn.example/thumb.jpg',
      }),
    ).toBe('https://cdn.example/thumb.jpg');
  });

  it('uses full url when thumbnail is absent', () => {
    expect(
      resolveChatImagePreviewUri({
        url: 'https://cdn.example/full.jpg',
        thumbnailUrl: undefined,
      }),
    ).toBe('https://cdn.example/full.jpg');
  });
});
