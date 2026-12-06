import {Image as ImageCompressor, Video as VideoCompressor} from 'react-native-compressor';

export type LocalMediaFile = {
  uri: string;
  name: string;
  type: string;
  fileSize?: number;
};

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;
const SKIP_IMAGE_BYTES = 400 * 1024;
const IMAGE_MAX_WIDTH = 1920;
const IMAGE_QUALITY = 0.75;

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
): Promise<LocalMediaFile> {
  if (isImageMime(file.type)) {
    if (file.fileSize != null && file.fileSize <= SKIP_IMAGE_BYTES) {
      return file;
    }
    try {
      const uri = await ImageCompressor.compress(file.uri, {
        compressionMethod: 'auto',
        maxWidth: IMAGE_MAX_WIDTH,
        quality: IMAGE_QUALITY,
        output: 'jpg',
      });
      return {
        uri,
        name: withExt(file.name, 'jpg'),
        type: 'image/jpeg',
        fileSize: file.fileSize,
      };
    } catch {
      // Keep original (including content://) for upload.
      return file;
    }
  }

  if (isVideoMime(file.type)) {
    try {
      const uri = await VideoCompressor.compress(file.uri, {
        compressionMethod: 'auto',
        maxSize: 1280,
      });
      return {
        ...file,
        uri,
        name: withExt(file.name, 'mp4'),
        type: file.type.includes('mp4') ? file.type : 'video/mp4',
      };
    } catch (err) {
      if (file.fileSize != null && file.fileSize > MAX_UPLOAD_BYTES) {
        throw new Error(
          'Video is too large and could not be compressed. Try a shorter clip.',
        );
      }
      // Fall back to original under size limit (works for content:// grants).
      if (err instanceof Error && err.message) {
        return file;
      }
      return file;
    }
  }

  return file;
}

export {MAX_UPLOAD_BYTES};
