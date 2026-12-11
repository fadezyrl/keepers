import {API_BASE_URL} from '../config/api';
import {
  migrateLegacyTokensIfNeeded,
  secureClearTokens,
  secureGetToken,
  secureSetToken,
} from './secureTokenStore';

export type ApiError = {
  code: string;
  message: string;
  details?: unknown;
};

type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
};

type ApiFailure = {
  success: false;
  error: ApiError;
  data?: unknown;
};

let memoryAccessToken: string | null = null;
let migrationPromise: Promise<void> | null = null;

async function ensureTokenMigration(): Promise<void> {
  if (!migrationPromise) {
    migrationPromise = migrateLegacyTokensIfNeeded();
  }
  await migrationPromise;
}

export async function setTokens(
  accessToken: string | null,
  refreshToken?: string | null,
) {
  await ensureTokenMigration();
  memoryAccessToken = accessToken;
  await secureSetToken('access', accessToken);
  if (refreshToken !== undefined) {
    await secureSetToken('refresh', refreshToken);
  }
}

export async function loadStoredAccessToken() {
  if (memoryAccessToken) return memoryAccessToken;
  await ensureTokenMigration();
  memoryAccessToken = await secureGetToken('access');
  return memoryAccessToken;
}

export async function clearTokens() {
  memoryAccessToken = null;
  await ensureTokenMigration();
  await secureClearTokens();
}

async function refreshAccessToken(): Promise<string | null> {
  await ensureTokenMigration();
  const refreshToken = await secureGetToken('refresh');
  if (!refreshToken) return null;
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({refreshToken}),
  });
  const json = (await res.json()) as
    | ApiSuccess<{session: {access_token: string; refresh_token: string}}>
    | ApiFailure;
  if (!res.ok || !json.success) return null;
  await setTokens(
    json.data.session.access_token,
    json.data.session.refresh_token,
  );
  return json.data.session.access_token;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & {
    auth?: boolean;
    retry?: boolean;
    timeoutMs?: number;
  } = {},
): Promise<T> {
  const {auth = true, retry = true, timeoutMs, headers, ...rest} = options;
  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  if (!(rest.body instanceof FormData)) {
    finalHeaders['Content-Type'] = finalHeaders['Content-Type'] || 'application/json';
  }

  if (auth) {
    const token = await loadStoredAccessToken();
    if (token) finalHeaders.Authorization = `Bearer ${token}`;
  }

  const controller =
    timeoutMs && timeoutMs > 0 ? new AbortController() : null;
  const timer =
    controller && timeoutMs
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      signal: controller?.signal ?? rest.signal,
    });
  } catch (err) {
    if (controller?.signal.aborted) {
      throw {
        code: 'TIMEOUT',
        message: 'Request timed out. Please try again.',
      } as ApiError;
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (res.status === 401 && auth && retry) {
    const next = await refreshAccessToken();
    if (next) {
      return apiRequest<T>(path, {...options, retry: false});
    }
  }

  let json: ApiSuccess<T> | ApiFailure;
  try {
    json = (await res.json()) as ApiSuccess<T> | ApiFailure;
  } catch {
    throw {code: 'INVALID_RESPONSE', message: 'Invalid server response'} as ApiError;
  }

  if (!res.ok || !json.success) {
    const err = (json as ApiFailure).error || {
      code: 'REQUEST_FAILED',
      message: `Request failed (${res.status})`,
    };
    throw err;
  }

  return json.data;
}

/**
 * Hit /health to wake a sleeping Render free-tier service before auth.
 * Never throws — login/signup should still be attempted even if wake fails.
 */
export async function wakeApiIfNeeded(timeoutMs = 90000): Promise<boolean> {
  try {
    await apiRequest<{status?: string}>('/health', {
      method: 'GET',
      auth: false,
      timeoutMs,
    });
    return true;
  } catch {
    return false;
  }
}

export type UploadProgress = {
  loaded: number;
  total: number;
  percent: number;
};

export type UploadCancelHandle = {
  current: (() => void) | null;
};

export async function apiUpload<T>(
  path: string,
  file: {uri: string; name: string; type: string},
  fields: Record<string, string> = {},
  onProgress?: (progress: UploadProgress) => void,
  cancelHandle?: UploadCancelHandle,
): Promise<T> {
  const form = new FormData();
  form.append('file', file as unknown as Blob);
  Object.entries(fields).forEach(([k, v]) => form.append(k, v));

  if (!onProgress && !cancelHandle) {
    return apiRequest<T>(path, {
      method: 'POST',
      body: form,
    });
  }

  const token = await loadStoredAccessToken();
  const url = `${API_BASE_URL}${path}`;

  const attempt = (authHeader: string | null, allowRetry: boolean) =>
    new Promise<T>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      if (cancelHandle) {
        cancelHandle.current = () => {
          xhr.abort();
        };
      }
      xhr.open('POST', url);
      xhr.setRequestHeader('Accept', 'application/json');
      if (authHeader) {
        xhr.setRequestHeader('Authorization', authHeader);
      }
      xhr.upload.onprogress = event => {
        if (!onProgress || !event.lengthComputable || event.total <= 0) return;
        const percent = Math.min(
          100,
          Math.round((event.loaded / event.total) * 100),
        );
        onProgress({loaded: event.loaded, total: event.total, percent});
      };
      xhr.onload = () => {
        if (cancelHandle) cancelHandle.current = null;
        void (async () => {
          if (xhr.status === 401 && allowRetry) {
            const next = await refreshAccessToken();
            if (next) {
              try {
                resolve(await attempt(`Bearer ${next}`, false));
              } catch (err) {
                reject(err);
              }
              return;
            }
          }
          let json: ApiSuccess<T> | ApiFailure;
          try {
            json = JSON.parse(xhr.responseText) as ApiSuccess<T> | ApiFailure;
          } catch {
            reject({
              code: 'INVALID_RESPONSE',
              message: 'Invalid server response',
            } as ApiError);
            return;
          }
          if (xhr.status < 200 || xhr.status >= 300 || !json.success) {
            const err = (json as ApiFailure).error || {
              code: 'REQUEST_FAILED',
              message: `Request failed (${xhr.status})`,
            };
            reject(err);
            return;
          }
          resolve(json.data);
        })();
      };
      xhr.onerror = () => {
        if (cancelHandle) cancelHandle.current = null;
        reject({
          code: 'NETWORK_ERROR',
          message: 'Network request failed',
        } as ApiError);
      };
      xhr.onabort = () => {
        if (cancelHandle) cancelHandle.current = null;
        reject({
          code: 'UPLOAD_CANCELLED',
          message: 'Upload cancelled',
        } as ApiError);
      };
      xhr.send(form);
    });

  return attempt(token ? `Bearer ${token}` : null, true);
}
