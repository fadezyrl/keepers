import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  cancelTripRequest,
  changePasswordRequest,
  deleteAccountRequest,
  fetchDirectory,
  fetchHome,
  fetchMe,
  fetchNotifications,
  fetchTrips,
  forgotPasswordRequest,
  joinTripRequest,
  loginRequest,
  mapMeToProfile,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
  resetPasswordWithTokenRequest,
  signupRequest,
  updateProfileRequest,
} from '../api/keepersApi';
import {
  ApiError,
  clearTokens,
  loadStoredAccessToken,
  setTokens,
  wakeApiIfNeeded,
} from '../api/client';
import {
  cachePolicy,
  invalidateAfterNotificationMutation,
  invalidateAfterProfileMutation,
  invalidateAfterTripMutation,
  queryKeys,
  useCacheSession,
} from '../cache';
import {RESET_REDIRECT_URL} from '../config/linking';
import {STORAGE_KEYS, THEME_BRAND_VERSION} from '../config/api';
import {useNetworkStatus} from '../hooks/useNetworkStatus';
import {
  AppNotification,
  ClubMember,
  DisplayMode,
  GalleryItem,
  HeroSlide,
  Sponsor,
  Trip,
  TripFilter,
  TripStatus,
  UserProfile,
} from '../types';

const EMPTY_USER: UserProfile = {
  id: '',
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  phone: '',
  nationality: '',
  gender: '',
  emergencyContact: '',
  avatar: '',
  membership: 'Junior',
  completedTrips: 0,
  vehicle: {
    manufacturer: '',
    model: '',
    year: '',
    vin: '',
    image: '',
  },
  social: {
    instagram: '',
    facebook: '',
    tiktok: '',
  },
  notificationPrefs: {
    trips: true,
    events: true,
    club: true,
  },
  privacy: {
    showVehicle: true,
    showSocial: true,
  },
  roles: [],
  permissions: [],
};

type AuthMode = 'splash' | 'auth' | 'app';

type JoinResult = {ok: boolean; status?: TripStatus; message: string};
type CancelResult = {ok: boolean; status?: TripStatus; message: string};

interface AppContextValue {
  bootstrapped: boolean;
  authMode: AuthMode;
  displayMode: DisplayMode;
  setDisplayMode: (mode: DisplayMode) => Promise<void>;
  user: UserProfile;
  trips: Trip[];
  /** True once trips list has been hydrated from cache or network for this session. */
  tripsReady: boolean;
  /** True once home/hero payload has been hydrated from cache or network. */
  heroReady: boolean;
  /** Set when initial home/trips hydration fails with nothing usable cached. */
  homeError: string | null;
  retryHomeData: () => Promise<void>;
  notifications: AppNotification[];
  unreadCount: number;
  isOffline: boolean;
  setOffline: (value: boolean) => void;
  recoveryAccessToken: string | null;
  setRecoveryAccessToken: (token: string | null) => void;
  bootstrap: () => Promise<void>;
  refreshAppData: () => Promise<void>;
  refreshNotificationsQuiet: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  signup: (
    partial: Partial<UserProfile> & {
      email: string;
      password: string;
      membershipLevelCode: string;
    },
  ) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  updateProfile: (next: UserProfile) => Promise<void>;
  changePassword: (
    currentPassword: string,
    nextPassword: string,
  ) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  completePasswordReset: (
    accessToken: string,
    nextPassword: string,
  ) => Promise<void>;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  getTrip: (id: string) => Trip | undefined;
  upsertLocalTrip: (trip: Trip) => void;
  removeLocalTrip: (tripId: string) => void;
  filterTrips: (
    filter: TripFilter,
    query: string,
    date?: string | null,
  ) => Trip[];
  joinTrip: (
    id: string,
    requirementIdsOrOptions?: string[] | import('../types').JoinTripOptions,
  ) => Promise<JoinResult>;
  cancelRegistration: (id: string) => Promise<CancelResult>;
  hasPermission: (code: string) => boolean;
  hasRole: (code: string) => boolean;
  sponsors: Sponsor[];
  gallery: GalleryItem[];
  heroSlides: HeroSlide[];
  members: ClubMember[];
  ensureDirectory: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function asError(err: unknown, fallback: string): Error {
  if (err instanceof Error) {
    return err;
  }
  const apiErr = err as ApiError | undefined;
  if (apiErr?.message) {
    return new Error(apiErr.message);
  }
  return new Error(fallback);
}

function isNetworkError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    return err instanceof TypeError;
  }
  const e = err as {message?: string; code?: string; name?: string};
  if (e.name === 'TypeError') {
    return true;
  }
  const msg = (e.message || '').toLowerCase();
  return (
    msg.includes('network') ||
    msg.includes('failed to fetch') ||
    msg.includes('network request failed')
  );
}

function upsertTrip(list: Trip[], trip: Trip): Trip[] {
  const idx = list.findIndex(t => t.id === trip.id);
  if (idx === -1) {
    return [trip, ...list];
  }
  const next = [...list];
  next[idx] = trip;
  return next;
}

export function AppProvider({children}: {children: React.ReactNode}) {
  const {
    queryClient,
    hydrated,
    activeUserId,
    setActiveUser,
    clearAccountCache,
    revalidateInBackground,
  } = useCacheSession();

  const [bootstrapped, setBootstrapped] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('splash');
  const [displayMode, setDisplayModeState] = useState<DisplayMode>('dark');
  const [user, setUser] = useState<UserProfile>(EMPTY_USER);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [tripsReady, setTripsReady] = useState(false);
  const [heroReady, setHeroReady] = useState(false);
  const [homeError, setHomeError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [isOffline, setOffline] = useState(false);
  const [recoveryAccessToken, setRecoveryAccessTokenState] = useState<
    string | null
  >(null);

  const setters = useMemo(
    () => ({
      setUser,
      setTrips,
      setNotifications,
      setHeroSlides,
      setSponsors,
      setGallery,
      setMembers,
    }),
    [],
  );

  const setRecoveryAccessToken = useCallback((token: string | null) => {
    setRecoveryAccessTokenState(token);
    if (token) {
      setAuthMode('auth');
    }
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read).length,
    [notifications],
  );

  const hasPermission = useCallback(
    (code: string) => (user.permissions || []).includes(code),
    [user.permissions],
  );

  const hasRole = useCallback(
    (code: string) => (user.roles || []).includes(code),
    [user.roles],
  );

  const hydrateFromQueryCache = useCallback(
    (userId: string): boolean => {
      const me = queryClient.getQueryData(queryKeys.me(userId));
      const nextTrips = queryClient.getQueryData<Trip[]>(
        queryKeys.trips.list(userId, 'all'),
      );
      const nextNotes = queryClient.getQueryData<AppNotification[]>(
        queryKeys.notifications(userId),
      );
      const home = queryClient.getQueryData<
        Awaited<ReturnType<typeof fetchHome>>
      >(queryKeys.home(userId));
      const directory = queryClient.getQueryData<ClubMember[]>(
        queryKeys.members.directory(userId),
      );

      if (!me) {
        return false;
      }

      setUser(mapMeToProfile(me));

      if (home) {
        setHeroSlides(home.heroSlides || []);
        setSponsors(home.sponsors || []);
        setGallery(home.gallery || []);
        setHeroReady(true);
      }

      if (nextTrips) {
        setTrips(nextTrips);
        setTripsReady(true);
      }

      if (nextNotes) {
        setNotifications(nextNotes);
      }

      if (directory) {
        setMembers(directory);
      }

      // Enough cached shell data to enter the app without a blank Discover.
      return Boolean(me && home && nextTrips);
    },
    [queryClient],
  );

  const loadSessionData = useCallback(
    async (
      knownUserId?: string | null,
      options?: {includeDirectory?: boolean},
    ) => {
      // Resolve user id: prefer known, else probe /me (uses network or throws)
      let userId = knownUserId || activeUserId || '';
      const includeDirectory = options?.includeDirectory === true;

      const me = await queryClient.fetchQuery({
        queryKey: userId
          ? queryKeys.me(userId)
          : (['keepers', 'bootstrap', 'me'] as const),
        queryFn: fetchMe,
        ...cachePolicy.sensitive,
      });

      const profile = mapMeToProfile(me);
      userId = profile.id;
      await setActiveUser(userId);

      // Re-key bootstrap me into user-scoped cache
      queryClient.setQueryData(queryKeys.me(userId), me);
      setters.setUser(profile);

      // Critical home modules resolve independently so hero/trips are not blocked
      // by notifications (or each other) after a cold start.
      const tripsPromise = queryClient
        .fetchQuery({
          queryKey: queryKeys.trips.list(userId, 'all'),
          queryFn: () => fetchTrips(),
          ...cachePolicy.frequent,
        })
        .then(nextTrips => {
          nextTrips.forEach(trip => {
            const existing = queryClient.getQueryData(
              queryKeys.trips.detail(userId, trip.id),
            );
            if (!existing) {
              queryClient.setQueryData(
                queryKeys.trips.detail(userId, trip.id),
                trip,
              );
            }
          });
          setters.setTrips(nextTrips);
          setTripsReady(true);
          return nextTrips;
        });

      const homePromise = queryClient
        .fetchQuery({
          queryKey: queryKeys.home(userId),
          queryFn: fetchHome,
          ...cachePolicy.moderate,
        })
        .then(home => {
          setters.setHeroSlides(home.heroSlides || []);
          setters.setSponsors(home.sponsors || []);
          setters.setGallery(home.gallery || []);
          setHeroReady(true);
          return home;
        });

      const notesPromise = queryClient
        .fetchQuery({
          queryKey: queryKeys.notifications(userId),
          queryFn: fetchNotifications,
          ...cachePolicy.frequent,
        })
        .then(nextNotes => {
          setters.setNotifications(nextNotes);
          return nextNotes;
        });

      const directoryPromise = includeDirectory
        ? queryClient
            .fetchQuery({
              queryKey: queryKeys.members.directory(userId),
              queryFn: () => fetchDirectory(),
              ...cachePolicy.moderate,
            })
            .then(directory => {
              setters.setMembers(directory);
              return directory;
            })
        : Promise.resolve(
            queryClient.getQueryData<ClubMember[]>(
              queryKeys.members.directory(userId),
            ) || [],
          ).then(directory => {
            if (directory.length) {
              setters.setMembers(directory);
            }
            return directory;
          });

      const settled = await Promise.allSettled([
        tripsPromise,
        homePromise,
        notesPromise,
        directoryPromise,
      ]);

      const criticalFailed = settled
        .slice(0, 2)
        .every(result => result.status === 'rejected');
      if (criticalFailed) {
        const firstReject = settled.find(
          (result): result is PromiseRejectedResult =>
            result.status === 'rejected',
        );
        throw firstReject?.reason || new Error('Unable to load home data.');
      }

      setHomeError(null);
      setOffline(false);
      return userId;
    },
    [activeUserId, queryClient, setActiveUser, setters],
  );

  const ensureDirectory = useCallback(async () => {
    const userId = user.id || activeUserId;
    if (!userId) return;
    try {
      const directory = await queryClient.fetchQuery({
        queryKey: queryKeys.members.directory(userId),
        queryFn: () => fetchDirectory(),
        ...cachePolicy.moderate,
      });
      setMembers(directory);
    } catch (err) {
      if (isNetworkError(err)) {
        setOffline(true);
      }
    }
  }, [activeUserId, queryClient, user.id]);

  const silentRevalidate = useCallback(async () => {
    const userId = user.id || activeUserId;
    if (!userId || authMode !== 'app') {
      return;
    }
    try {
      const changed = await revalidateInBackground(userId);
      if (changed) {
        await loadSessionData(userId);
      }
    } catch (err) {
      if (isNetworkError(err)) {
        setOffline(true);
      }
    }
  }, [
    activeUserId,
    authMode,
    loadSessionData,
    revalidateInBackground,
    user.id,
  ]);

  useNetworkStatus({
    onOfflineChange: setOffline,
    onReconnect: silentRevalidate,
  });

  useEffect(() => {
    const onChange = (state: AppStateStatus) => {
      if (state === 'active') {
        silentRevalidate();
      }
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [silentRevalidate]);

  const refreshAppData = useCallback(async () => {
    try {
      const userId = user.id || activeUserId;
      if (userId) {
        await revalidateInBackground(userId);
      }
      await loadSessionData(userId);
    } catch (err) {
      if (isNetworkError(err)) {
        setOffline(true);
      }
      throw asError(err, 'Unable to refresh data.');
    }
  }, [
    activeUserId,
    loadSessionData,
    revalidateInBackground,
    user.id,
  ]);

  const retryHomeData = useCallback(async () => {
    const userId = user.id || activeUserId;
    if (!userId) {
      return;
    }
    setHomeError(null);
    try {
      await loadSessionData(userId);
    } catch (err) {
      if (isNetworkError(err)) {
        setOffline(true);
      }
      setHomeError(
        err instanceof Error
          ? err.message
          : (err as ApiError)?.message || 'Unable to load home data.',
      );
      throw asError(err, 'Unable to load home data.');
    }
  }, [activeUserId, loadSessionData, user.id]);

  const bootstrap = useCallback(async () => {
    if (!hydrated) {
      return;
    }
    try {
      const [theme, themeBrand, token] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.theme),
        AsyncStorage.getItem(STORAGE_KEYS.themeBrandVersion),
        loadStoredAccessToken(),
      ]);

      // Product default is dark (Keepers Vision 2030). Migrate once so older
      // installs that still have light from the previous brand default switch over.
      if (themeBrand !== THEME_BRAND_VERSION) {
        setDisplayModeState('dark');
        await AsyncStorage.multiSet([
          [STORAGE_KEYS.theme, 'dark'],
          [STORAGE_KEYS.themeBrandVersion, THEME_BRAND_VERSION],
        ]);
      } else if (theme === 'dark' || theme === 'light') {
        setDisplayModeState(theme);
      } else {
        setDisplayModeState('dark');
        await AsyncStorage.setItem(STORAGE_KEYS.theme, 'dark');
      }

      if (!token) {
        setAuthMode('auth');
        return;
      }

      const cachedUserId = activeUserId;
      const hadCache = cachedUserId
        ? hydrateFromQueryCache(cachedUserId)
        : false;

      if (hadCache) {
        // Instant UI from persistent cache; versions sync, reload only if changed
        setHomeError(null);
        setAuthMode('app');
        setBootstrapped(true);
        revalidateInBackground(cachedUserId)
          .then(changed => {
            if (changed) {
              return loadSessionData(cachedUserId);
            }
            return cachedUserId;
          })
          .catch(err => {
            if (isNetworkError(err)) {
              setOffline(true);
            } else {
              const apiErr = err as ApiError;
              const code = (apiErr?.code || '').toUpperCase();
              if (
                code === 'UNAUTHORIZED' ||
                code === 'FORBIDDEN' ||
                code.includes('AUTH') ||
                code.includes('TOKEN')
              ) {
                clearTokens().then(() => {
                  clearAccountCache(cachedUserId);
                  setUser(EMPTY_USER);
                  setAuthMode('auth');
                });
              }
            }
          });
        return;
      }

      try {
        await loadSessionData(cachedUserId);
        setAuthMode('app');
        revalidateInBackground().catch(() => undefined);
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
          setAuthMode('auth');
          return;
        }
        const apiErr = err as ApiError;
        const code = (apiErr?.code || '').toUpperCase();
        if (
          code === 'UNAUTHORIZED' ||
          code === 'FORBIDDEN' ||
          code.includes('AUTH') ||
          code.includes('TOKEN')
        ) {
          await clearTokens();
          await clearAccountCache(cachedUserId);
          setUser(EMPTY_USER);
        }
        setAuthMode('auth');
      }
    } catch {
      setAuthMode('auth');
    } finally {
      setBootstrapped(true);
    }
  }, [
    activeUserId,
    clearAccountCache,
    hydrateFromQueryCache,
    hydrated,
    loadSessionData,
    revalidateInBackground,
  ]);

  useEffect(() => {
    if (hydrated && !bootstrapped) {
      bootstrap();
    }
  }, [bootstrap, bootstrapped, hydrated]);

  const setDisplayMode = useCallback(async (mode: DisplayMode) => {
    setDisplayModeState(mode);
    await AsyncStorage.setItem(STORAGE_KEYS.theme, mode);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      try {
        // Wake sleeping Render before auth — does not gate post-login home work.
        await wakeApiIfNeeded(90000);
        const data = await loginRequest(email.trim(), password);
        if (data.accessBlocked) {
          throw new Error(
            'Your account is pending approval. You will be notified once an admin activates membership.',
          );
        }
        await setTokens(
          data.session.access_token,
          data.session.refresh_token,
        );
        await AsyncStorage.setItem(
          STORAGE_KEYS.lastLoginEmail,
          email.trim().toLowerCase(),
        );

        // Enter app immediately from login payload; hydrate full session in background.
        const profile = mapMeToProfile(data.user);
        if ((profile.status || '').toLowerCase() === 'pending') {
          await clearTokens();
          throw new Error(
            'Your account is pending approval. You will be notified once an admin activates membership.',
          );
        }
        await setActiveUser(profile.id);
        queryClient.setQueryData(queryKeys.me(profile.id), data.user);
        setUser(profile);
        setOffline(false);
        setHomeError(null);

        const hadTripsCache = Boolean(
          queryClient.getQueryData(queryKeys.trips.list(profile.id, 'all')),
        );
        const hadHomeCache = Boolean(
          queryClient.getQueryData(queryKeys.home(profile.id)),
        );
        hydrateFromQueryCache(profile.id);
        // Login profile always wins over stale cache identity.
        setUser(profile);
        setTripsReady(hadTripsCache);
        setHeroReady(hadHomeCache);

        setAuthMode('app');
        setBootstrapped(true);

        // Fresh session fetch only — skip immediate version revalidate to avoid
        // a duplicate full reload right after login.
        loadSessionData(profile.id).catch(err => {
          if (isNetworkError(err)) {
            setOffline(true);
          }
          if (!hadTripsCache || !hadHomeCache) {
            setHomeError(
              err instanceof Error
                ? err.message
                : (err as ApiError)?.message || 'Unable to load home data.',
            );
          }
        });
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        const apiErr = err as ApiError;
        if (
          apiErr?.code === 'PENDING_APPROVAL' ||
          apiErr?.code === 'ACCESS_BLOCKED'
        ) {
          throw new Error(
            'Your account is pending approval. You will be notified once an admin activates membership.',
          );
        }
        throw asError(err, 'Sign in failed. Please try again.');
      }
    },
    [
      hydrateFromQueryCache,
      loadSessionData,
      queryClient,
      setActiveUser,
    ],
  );

  const signup = useCallback(
    async (
      partial: Partial<UserProfile> & {
        email: string;
        password: string;
        membershipLevelCode: string;
      },
    ) => {
      try {
        await wakeApiIfNeeded(90000);
        const username =
          partial.username ||
          `${partial.firstName || 'keeper'}.${partial.lastName || 'member'}`
            .toLowerCase()
            .replace(/\s+/g, '');

        await signupRequest({
          firstName: partial.firstName || '',
          lastName: partial.lastName || '',
          username,
          email: partial.email.trim(),
          password: partial.password,
          phone: partial.phone || '',
          nationality: partial.nationality || '',
          gender: partial.gender || '',
          emergencyContact: partial.emergencyContact || '',
          vehicle: partial.vehicle,
          social: partial.social,
          membershipLevelCode: partial.membershipLevelCode,
          agreementAccepted: true,
        });

        await clearTokens();
        setAuthMode('auth');
        setUser(EMPTY_USER);
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        const apiErr = err as ApiError;
        if (apiErr?.code === 'EMAIL_TAKEN') {
          throw new Error(
            apiErr.message ||
              'An account with this email already exists. Sign in or reset your password.',
          );
        }
        if (apiErr?.code === 'USERNAME_TAKEN') {
          throw new Error(apiErr.message || 'Username is already taken.');
        }
        if (
          apiErr?.code === 'LEVEL_REQUIRED' ||
          apiErr?.code === 'LEVEL_NOT_ALLOWED' ||
          apiErr?.code === 'LEVEL_NOT_FOUND'
        ) {
          throw new Error(
            apiErr.message ||
              'Choose a valid driving level below Pre-Marshall.',
          );
        }
        throw asError(err, 'Signup failed. Please try again.');
      }
    },
    [],
  );

  const resetLocalSession = useCallback(() => {
    setUser(EMPTY_USER);
    setTrips([]);
    setTripsReady(false);
    setHeroReady(false);
    setHomeError(null);
    setNotifications([]);
    setHeroSlides([]);
    setSponsors([]);
    setGallery([]);
    setMembers([]);
    setAuthMode('auth');
  }, []);

  const refreshNotificationsQuiet = useCallback(async () => {
    const uid = user.id || activeUserId;
    if (!uid) return;
    try {
      const nextNotes = await queryClient.fetchQuery({
        queryKey: queryKeys.notifications(uid),
        queryFn: fetchNotifications,
        ...cachePolicy.frequent,
      });
      setNotifications(nextNotes);
    } catch {
      // Quiet refresh — ignore offline / auth races.
    }
  }, [activeUserId, queryClient, user.id]);

  const logout = useCallback(async () => {
    const uid = user.id || activeUserId;
    const email = (user.email || '').trim().toLowerCase();
    if (email) {
      await AsyncStorage.setItem(STORAGE_KEYS.lastLoginEmail, email);
    }
    try {
      const {deactivatePushDevicesRequest} = await import('../api/keepersApi');
      await deactivatePushDevicesRequest();
    } catch {
      // Best-effort token cleanup.
    }
    try {
      const {disconnectChatSocket} = await import('../chat/chatSocket');
      disconnectChatSocket();
    } catch {
      // Best-effort socket cleanup.
    }
    await clearTokens();
    await clearAccountCache(uid);
    resetLocalSession();
  }, [
    activeUserId,
    clearAccountCache,
    resetLocalSession,
    user.email,
    user.id,
  ]);

  const deleteAccount = useCallback(
    async (password: string) => {
      const uid = user.id || activeUserId;
      const finishLocalDelete = async () => {
        await clearTokens();
        await clearAccountCache(uid);
        resetLocalSession();
      };

      try {
        await deleteAccountRequest(password);
        await finishLocalDelete();
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }

        // Auth may already be gone after a partial server delete (token revoked /
        // user removed). Clear local session so the user lands on login.
        const apiErr = err as ApiError | undefined;
        const code = String(apiErr?.code || '');
        const msg = String(apiErr?.message || '').toLowerCase();
        const accountLikelyGone =
          code === 'FOREIGN_KEY' ||
          code === 'UNAUTHORIZED' ||
          code === 'INVALID_TOKEN' ||
          msg.includes('invalid or expired token') ||
          msg.includes('user not found') ||
          msg.includes('related record not found');

        if (accountLikelyGone) {
          await finishLocalDelete();
          return;
        }

        throw asError(err, 'Unable to delete account.');
      }
    },
    [activeUserId, clearAccountCache, resetLocalSession, user.id],
  );

  const updateProfile = useCallback(
    async (next: UserProfile) => {
      try {
        const updated = await updateProfileRequest({
          firstName: next.firstName,
          lastName: next.lastName,
          username: next.username,
          phone: next.phone,
          nationality: next.nationality,
          gender: next.gender,
          emergencyContact: next.emergencyContact,
          avatar: next.avatar,
          vehicle: next.vehicle,
          social: next.social,
          notificationPrefs: next.notificationPrefs,
          privacy: next.privacy,
          interests: next.interests,
          homepagePreferences: next.homepagePreferences,
        });
        // PATCH /members/me returns member detail; /auth/me shape is also supported
        const profile = mapMeToProfile({
          ...updated,
          avatar: updated.avatar || updated.avatarUrl || next.avatar || '',
          vehicle: updated.vehicle || next.vehicle,
        });
        setUser(profile);
        const uid = profile.id;
        queryClient.setQueryData(queryKeys.me(uid), updated);
        await invalidateAfterProfileMutation(queryClient, uid);
        setOffline(false);
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        throw asError(err, 'Unable to update profile.');
      }
    },
    [queryClient],
  );

  const changePassword = useCallback(
    async (currentPassword: string, nextPassword: string) => {
      try {
        await changePasswordRequest(currentPassword, nextPassword);
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        throw asError(err, 'Unable to change password.');
      }
    },
    [],
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    try {
      await forgotPasswordRequest(email.trim(), RESET_REDIRECT_URL);
    } catch (err) {
      if (isNetworkError(err)) {
        setOffline(true);
      }
      throw asError(err, 'Unable to send reset email.');
    }
  }, []);

  const completePasswordReset = useCallback(
    async (accessToken: string, nextPassword: string) => {
      try {
        await resetPasswordWithTokenRequest(accessToken, nextPassword);
        setRecoveryAccessToken(null);
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        throw asError(err, 'Unable to reset password.');
      }
    },
    [setRecoveryAccessToken],
  );

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications(prev =>
        prev.map(n => (n.id === id ? {...n, read: true} : n)),
      );
      const uid = user.id || activeUserId;
      if (uid) {
        queryClient.setQueryData<AppNotification[]>(
          queryKeys.notifications(uid),
          old => (old || []).map(n => (n.id === id ? {...n, read: true} : n)),
        );
      }
      markNotificationReadRequest(id)
        .then(() => {
          if (uid) {
            return invalidateAfterNotificationMutation(queryClient, uid);
          }
        })
        .catch(err => {
          if (isNetworkError(err)) {
            setOffline(true);
          }
        });
    },
    [activeUserId, queryClient, user.id],
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({...n, read: true})));
    const uid = user.id || activeUserId;
    if (uid) {
      queryClient.setQueryData<AppNotification[]>(
        queryKeys.notifications(uid),
        old => (old || []).map(n => ({...n, read: true})),
      );
    }
    markAllNotificationsReadRequest()
      .then(() => {
        if (uid) {
          return invalidateAfterNotificationMutation(queryClient, uid);
        }
      })
      .catch(err => {
        if (isNetworkError(err)) {
          setOffline(true);
        }
      });
  }, [activeUserId, queryClient, user.id]);

  const getTrip = useCallback(
    (id: string) => {
      const fromState = trips.find(t => t.id === id);
      if (fromState) return fromState;
      const uid = user.id || activeUserId;
      if (!uid) return undefined;
      return queryClient.getQueryData<Trip>(queryKeys.trips.detail(uid, id));
    },
    [activeUserId, queryClient, trips, user.id],
  );

  const upsertLocalTrip = useCallback(
    (trip: Trip) => {
      setTrips(prev => upsertTrip(prev, trip));
      const uid = user.id || activeUserId;
      if (uid) {
        queryClient.setQueryData(queryKeys.trips.detail(uid, trip.id), trip);
        queryClient.setQueryData<Trip[]>(
          queryKeys.trips.list(uid, 'all'),
          old => (old ? upsertTrip(old, trip) : [trip]),
        );
      }
    },
    [activeUserId, queryClient, user.id],
  );

  const removeLocalTrip = useCallback(
    (tripId: string) => {
      setTrips(prev => prev.filter(t => t.id !== tripId));
      const uid = user.id || activeUserId;
      if (uid) {
        queryClient.removeQueries({
          queryKey: queryKeys.trips.detail(uid, tripId),
        });
        queryClient.setQueryData<Trip[]>(
          queryKeys.trips.list(uid, 'all'),
          old => (old ? old.filter(t => t.id !== tripId) : old),
        );
        queryClient.setQueryData<Trip[]>(
          queryKeys.trips.organized(uid),
          old => (old ? old.filter(t => t.id !== tripId) : old),
        );
        queryClient.setQueryData<Trip[]>(
          queryKeys.trips.assigned(uid),
          old => (old ? old.filter(t => t.id !== tripId) : old),
        );
      }
    },
    [activeUserId, queryClient, user.id],
  );

  const filterTrips = useCallback(
    (filter: TripFilter, query: string, date?: string | null) => {
      const q = query.trim().toLowerCase();
      return trips.filter(trip => {
        const matchesQuery =
          !q ||
          trip.title.toLowerCase().includes(q) ||
          trip.destination.toLowerCase().includes(q) ||
          trip.difficulty.toLowerCase().includes(q) ||
          trip.organizer.name.toLowerCase().includes(q);

        if (!matchesQuery) {
          return false;
        }

        if (date && trip.date !== date) {
          return false;
        }

        if (filter === 'joined') {
          return (
            trip.status === 'registered' ||
            trip.status === 'pending' ||
            trip.status === 'waitlist'
          );
        }

        // 'all' — callers that need upcoming/past should use tripPresentation helpers
        return true;
      });
    },
    [trips],
  );

  const joinTrip = useCallback(
    async (
      id: string,
      requirementIdsOrOptions: string[] | import('../types').JoinTripOptions = [],
    ): Promise<JoinResult> => {
      try {
        const trip = await joinTripRequest(id, requirementIdsOrOptions);
        upsertLocalTrip(trip);
        const uid = user.id || activeUserId;
        if (uid) {
          await invalidateAfterTripMutation(queryClient, uid, id);
          try {
            const nextNotes = await queryClient.fetchQuery({
              queryKey: queryKeys.notifications(uid),
              queryFn: fetchNotifications,
              staleTime: 0,
            });
            setNotifications(nextNotes);
          } catch {
            // non-fatal
          }
        }
        setOffline(false);
        return {
          ok: true,
          status: trip.status,
          message:
            trip.status === 'waitlist'
              ? 'Trip is full. You have been added to the waiting list.'
              : trip.status === 'pending'
                ? 'Registration submitted and awaiting approval.'
                : 'Registration confirmed. See you on the trail.',
        };
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        const apiErr = err as ApiError;
        return {
          ok: false,
          message: apiErr?.message || 'Unable to join this trip.',
        };
      }
    },
    [activeUserId, queryClient, upsertLocalTrip, user.id],
  );

  const cancelRegistration = useCallback(
    async (id: string): Promise<CancelResult> => {
      try {
        const trip = await cancelTripRequest(id);
        upsertLocalTrip(trip);
        const uid = user.id || activeUserId;
        if (uid) {
          await invalidateAfterTripMutation(queryClient, uid, id);
          try {
            const nextNotes = await queryClient.fetchQuery({
              queryKey: queryKeys.notifications(uid),
              queryFn: fetchNotifications,
              staleTime: 0,
            });
            setNotifications(nextNotes);
          } catch {
            // non-fatal
          }
        }
        setOffline(false);
        return {
          ok: true,
          status: trip.status,
          message: 'Registration cancelled',
        };
      } catch (err) {
        if (isNetworkError(err)) {
          setOffline(true);
        }
        const apiErr = err as ApiError;
        return {
          ok: false,
          message: apiErr?.message || 'Unable to cancel registration',
        };
      }
    },
    [activeUserId, queryClient, upsertLocalTrip, user.id],
  );

  const value = useMemo(
    () => ({
      bootstrapped,
      authMode,
      displayMode,
      setDisplayMode,
      user,
      trips,
      tripsReady,
      heroReady,
      homeError,
      retryHomeData,
      notifications,
      unreadCount,
      isOffline,
      setOffline,
      recoveryAccessToken,
      setRecoveryAccessToken,
      bootstrap,
      refreshAppData,
      refreshNotificationsQuiet,
      login,
      signup,
      logout,
      deleteAccount,
      updateProfile,
      changePassword,
      requestPasswordReset,
      completePasswordReset,
      markNotificationRead,
      markAllNotificationsRead,
      getTrip,
      upsertLocalTrip,
      removeLocalTrip,
      filterTrips,
      joinTrip,
      cancelRegistration,
      hasPermission,
      hasRole,
      sponsors,
      gallery,
      heroSlides,
      members,
      ensureDirectory,
    }),
    [
      bootstrapped,
      authMode,
      displayMode,
      setDisplayMode,
      user,
      trips,
      tripsReady,
      heroReady,
      homeError,
      retryHomeData,
      notifications,
      unreadCount,
      isOffline,
      recoveryAccessToken,
      bootstrap,
      refreshAppData,
      refreshNotificationsQuiet,
      login,
      signup,
      logout,
      deleteAccount,
      updateProfile,
      changePassword,
      requestPasswordReset,
      completePasswordReset,
      markNotificationRead,
      markAllNotificationsRead,
      getTrip,
      upsertLocalTrip,
      removeLocalTrip,
      filterTrips,
      joinTrip,
      cancelRegistration,
      hasPermission,
      hasRole,
      sponsors,
      gallery,
      heroSlides,
      members,
      ensureDirectory,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
