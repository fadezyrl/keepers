/**
 * Keepers mobile → Express API base URL from `.env` (via react-native-dotenv).
 *
 * Set `API_BASE_URL` in the project root `.env`:
 * - Production:       https://keepers-admin-portal.onrender.com/api
 * - Staging (debug):  use `.env.staging` swap — see docs/ops/STAGING_ENVIRONMENT_ESTABLISHMENT.md
 * - Android emulator: http://10.0.2.2:4000/api
 * - iOS simulator:    http://127.0.0.1:4000/api
 * - Physical device:  http://<PC_LAN_IP>:4000/api
 *
 * Fallback below is production. Do not change it to staging.
 */
import {API_BASE_URL as ENV_API_BASE_URL} from '@env';

const FALLBACK_API_BASE_URL =
  'https://keepers-admin-portal.onrender.com/api';

export const API_BASE_URL = (ENV_API_BASE_URL || FALLBACK_API_BASE_URL).replace(
  /\/$/,
  '',
);

export const STORAGE_KEYS = {
  accessToken: '@keepers/access_token',
  refreshToken: '@keepers/refresh_token',
  theme: '@keepers/theme',
  /** One-time brand default migration marker (Vision 2030 dark). */
  themeBrandVersion: '@keepers/theme_brand_v',
  cacheUserId: '@keepers/cache_user_id',
  queryCachePrefix: '@keepers/rq/',
  /** Last successful sign-in email — prefilled after logout. */
  lastLoginEmail: '@keepers/last_login_email',
} as const;

/** Bump when product default appearance must reset once for all installs. */
export const THEME_BRAND_VERSION = 'keepers-vision-2030-dark';
