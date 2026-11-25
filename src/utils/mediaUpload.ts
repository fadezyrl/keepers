import {uploadMediaRequest} from '../api/keepersApi';
import type {UploadProgress} from '../api/client';
import {prepareMediaForUpload, type LocalMediaFile} from './mediaCompress';

export async function uploadProfileImage(
  file: LocalMediaFile,
  kind: 'avatar' | 'vehicle',
  onProgress?: (progress: UploadProgress) => void,
) {
  const bucket = kind === 'avatar' ? 'avatars' : 'vehicles';
  const prepared = await prepareMediaForUpload(file);
  const result = await uploadMediaRequest(prepared, bucket, onProgress);
  return result.publicUrl;
}

export async function uploadTripMedia(
  file: LocalMediaFile,
  onProgress?: (progress: UploadProgress) => void,
) {
  const prepared = await prepareMediaForUpload(file);
  const result = await uploadMediaRequest(prepared, 'trips', onProgress);
  return result.publicUrl;
}
