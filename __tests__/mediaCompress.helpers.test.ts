import {
  IMAGE_MAX_WIDTH,
  IMAGE_QUALITY,
  MAX_UPLOAD_BYTES,
  SKIP_IMAGE_BYTES,
  SKIP_VIDEO_BYTES,
  VIDEO_MAX_SIZE,
  createLocalVideoThumbnail,
  prepareMediaForUpload,
} from '../src/utils/mediaCompress';
import {
  Image as ImageCompressor,
  Video as VideoCompressor,
  createVideoThumbnail,
} from 'react-native-compressor';

describe('media compress thresholds', () => {
  test('skip and upload caps stay in expected ranges', () => {
    expect(SKIP_IMAGE_BYTES).toBeLessThan(1024 * 1024);
    expect(SKIP_VIDEO_BYTES).toBeGreaterThan(1024 * 1024);
    expect(MAX_UPLOAD_BYTES).toBeGreaterThan(30 * 1024 * 1024);
    expect(IMAGE_MAX_WIDTH).toBe(1920);
    expect(IMAGE_QUALITY).toBeGreaterThan(0.5);
    expect(VIDEO_MAX_SIZE).toBe(1280);
  });
});

describe('prepareMediaForUpload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('skips compression for small images', async () => {
    const file = {
      uri: 'file://small.jpg',
      name: 'small.jpg',
      type: 'image/jpeg',
      fileSize: 100 * 1024,
    };
    const out = await prepareMediaForUpload(file);
    expect(out).toEqual(file);
    expect(ImageCompressor.compress).not.toHaveBeenCalled();
  });

  test('compresses larger images to jpeg', async () => {
    (ImageCompressor.compress as jest.Mock).mockResolvedValueOnce(
      'file://compressed.jpg',
    );
    const out = await prepareMediaForUpload({
      uri: 'file://big.png',
      name: 'big.png',
      type: 'image/png',
      fileSize: 2 * 1024 * 1024,
    });
    expect(ImageCompressor.compress).toHaveBeenCalled();
    expect(out.type).toBe('image/jpeg');
    expect(out.name).toMatch(/\.jpg$/);
    expect(out.uri).toBe('file://compressed.jpg');
  });

  test('compresses videos and reports progress', async () => {
    const progress: number[] = [];
    (VideoCompressor.compress as jest.Mock).mockImplementationOnce(
      async (uri: string, _opts: unknown, onProgress?: (n: number) => void) => {
        onProgress?.(0.5);
        onProgress?.(1);
        return 'file://compressed.mp4';
      },
    );
    const out = await prepareMediaForUpload(
      {
        uri: 'file://clip.mov',
        name: 'clip.mov',
        type: 'video/quicktime',
        fileSize: 8 * 1024 * 1024,
      },
      p => progress.push(p.percent),
    );
    expect(out.type).toBe('video/mp4');
    expect(out.name).toMatch(/\.mp4$/);
    expect(progress.length).toBeGreaterThan(0);
  });

  test('keeps original media when compression fails under size limit', async () => {
    (ImageCompressor.compress as jest.Mock).mockRejectedValueOnce(
      new Error('native fail'),
    );
    const file = {
      uri: 'content://media/1',
      name: 'photo.jpg',
      type: 'image/jpeg',
      fileSize: 2 * 1024 * 1024,
    };
    const out = await prepareMediaForUpload(file);
    expect(out).toEqual(file);
  });

  test('throws when oversized video cannot be compressed', async () => {
    (VideoCompressor.compress as jest.Mock).mockRejectedValueOnce(
      new Error('oom'),
    );
    await expect(
      prepareMediaForUpload({
        uri: 'file://huge.mp4',
        name: 'huge.mp4',
        type: 'video/mp4',
        fileSize: MAX_UPLOAD_BYTES + 1,
      }),
    ).rejects.toThrow(/too large/i);
  });
});

describe('createLocalVideoThumbnail', () => {
  test('returns a local image file when thumbnail succeeds', async () => {
    const thumb = await createLocalVideoThumbnail('file://clip.mp4');
    expect(createVideoThumbnail).toHaveBeenCalled();
    expect(thumb?.type).toMatch(/image\//);
    expect(thumb?.uri).toMatch(/file:\/\//);
  });

  test('returns null when thumbnail generation fails', async () => {
    (createVideoThumbnail as jest.Mock).mockRejectedValueOnce(
      new Error('unsupported'),
    );
    const thumb = await createLocalVideoThumbnail('file://bad.mp4');
    expect(thumb).toBeNull();
  });
});
