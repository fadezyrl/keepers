import {
  Image as ImageCompressor,
  Video as VideoCompressor,
  createVideoThumbnail,
  getFileSize,
} from 'react-native-compressor';

export type LocalMediaFile = {
  uri: string;
  name: string;
  type: string;
  fileSize?: number;
};

export type CompressProgress = {
  phase: 'compressing' | 'ready';
  percent: number;
};

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const SKIP_IMAGE_BYTES = 400 * 1024;
const SKIP_VIDEO_BYTES = 2 * 1024 * 1024;
const IMAGE_MAX_WIDTH = 1920;
const IMAGE_QUALITY = 0.75;
const VIDEO_MAX_SIZE = 1280;
const VIDEO_BITRATE = 2_500_000;

function isImageMime(type: string) {
  return type.startsWith('image/');
}

function isVideoMime(type: string) {
  return type.startsWith('video/');
}

function withExt(name: string, ext: string) {
  const base = name.replace(/\.[^.]+$/, '') || 'media';
  return `${base}.${ext}`;
}

function ensureFileUri(path: string) {
  if (!path) return path;
  if (path.startsWith('file://') || path.startsWith('content://')) return path;
  return `file://${path}`;
}

async function readSize(uri: string, fallback?: number): Promise<number | undefined> {
  try {
    const raw = await getFileSize(uri);
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return n;
  } catch {
    /* keep fallback */
  }
  return fallback;
}

/**
 * Compresses images/videos before upload. Skips already-small images.
 * On video compression failure, returns the original if under the size limit.
 *
 * Android Photo Picker / image-picker normally copies selected media into
 * app-specific storage (file://). If a read-only content:// URI still arrives,
 * compression may fail — we fall back to uploading the original URI so FormData
 * can stream it with the temporary read grant.
 */
export async function prepareMediaForUpload(
  file: LocalMediaFile,
  onProgress?: (progress: CompressProgress) => void,
): Promise<LocalMediaFile> {
  if (isImageMime(file.type)) {
    if (file.fileSize != null && file.fileSize <= SKIP_IMAGE_BYTES) {
      onProgress?.({phase: 'ready', percent: 100});
      return file;
    }
    try {
      onProgress?.({phase: 'compressing', percent: 5});
      const uri = await ImageCompressor.compress(file.uri, {
        compressionMethod: 'auto',
        maxWidth: IMAGE_MAX_WIDTH,
        quality: IMAGE_QUALITY,
        output: 'jpg',
      });
      const fileSize = await readSize(uri, file.fileSize);
      onProgress?.({phase: 'ready', percent: 100});
      return {
        uri,
        name: withExt(file.name, 'jpg'),
        type: 'image/jpeg',
        fileSize,
      };
    } catch (err) {
      if (file.fileSize != null && file.fileSize > MAX_UPLOAD_BYTES) {
        throw new Error(
          err instanceof Error
            ? err.message
            : 'Image is too large and could not be compressed.',
        );
      }
      // Keep original (including content://) for upload — never silently discard.
      onProgress?.({phase: 'ready', percent: 100});
      return file;
    }
  }

  if (isVideoMime(file.type)) {
    try {
      onProgress?.({phase: 'compressing', percent: 5});
      const uri = await VideoCompressor.compress(
        file.uri,
        {
          compressionMethod: 'auto',
          maxSize: VIDEO_MAX_SIZE,
          bitrate: VIDEO_BITRATE,
          minimumFileSizeForCompress: SKIP_VIDEO_BYTES,
          progressDivider: 5,
        },
        percent => {
          const pct = Math.max(5, Math.min(99, Math.round(percent * 100)));
          onProgress?.({phase: 'compressing', percent: pct});
        },
      );
      const fileSize = await readSize(uri, file.fileSize);
      if (fileSize != null && fileSize > MAX_UPLOAD_BYTES) {
        throw new Error(
          'Compressed video is still too large. Try a shorter clip.',
        );
      }
      onProgress?.({phase: 'ready', percent: 100});
      return {
        ...file,
        uri,
        name: withExt(file.name, 'mp4'),
        type: file.type.includes('mp4') ? file.type : 'video/mp4',
        fileSize,
      };
    } catch (err) {
      if (file.fileSize != null && file.fileSize > MAX_UPLOAD_BYTES) {
        throw new Error(
          'Video is too large and could not be compressed. Try a shorter clip.',
        );
      }
      // Fall back to original under size limit (works for content:// grants).
      onProgress?.({phase: 'ready', percent: 100});
      return file;
    }
  }

  onProgress?.({phase: 'ready', percent: 100});
  return file;
}

/** Local poster frame for community video uploads (optional; never blocks publish). */
export async function createLocalVideoThumbnail(
  videoUri: string,
): Promise<LocalMediaFile | null> {
  try {
    const thumb = await createVideoThumbnail(videoUri, {quality: 0.7});
    if (!thumb?.path) return null;
    return {
      uri: ensureFileUri(thumb.path),
      name: 'video-thumb.jpg',
      type: thumb.mime || 'image/jpeg',
      fileSize: thumb.size,
    };
  } catch {
    return null;
  }
}

export {
  MAX_UPLOAD_BYTES,
  SKIP_IMAGE_BYTES,
  SKIP_VIDEO_BYTES,
  IMAGE_MAX_WIDTH,
  IMAGE_QUALITY,
  VIDEO_MAX_SIZE,
};
