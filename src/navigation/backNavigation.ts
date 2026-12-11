import {useEffect, useRef} from 'react';
import {BackHandler} from 'react-native';
import {CommonActions} from '@react-navigation/native';

export type LinkingRoute = {
  name: string;
  params?: object;
  path?: string;
  state?: LinkingState;
};

export type LinkingState = {
  index?: number;
  routes: LinkingRoute[];
};

export type BackTarget = {
  name: string;
  params?: object;
  state?: LinkingState;
};

export interface BackNavigation {
  canGoBack(): boolean;
  goBack(): void;
  // `any` keeps this bivariant with native-stack's dispatch signature.
  dispatch?(action: any): void;
}

type TabName = 'Home' | 'Explore' | 'Community' | 'Profile';

function mainTab(tab: TabName): BackTarget {
  return {
    name: 'Main',
    state: {routes: [{name: tab}]},
  };
}

/**
 * Screens that sit above a tab. Used when a cold deep link (or a reset-password
 * entry) has no real history, so Back still lands on the logical parent instead
 * of finishing the activity.
 */
const PARENTS: Record<string, BackTarget[]> = {
  Signup: [{name: 'Login'}],
  ForgotPassword: [{name: 'Login'}],
  ResetPassword: [{name: 'Login'}],

  Trips: [mainTab('Explore')],
  TripDetails: [mainTab('Explore'), {name: 'Trips'}],
  Notifications: [mainTab('Home')],
  NotificationPreferences: [mainTab('Profile')],
  HomepagePreferences: [mainTab('Profile')],
  EditProfile: [mainTab('Profile')],
  Garage: [mainTab('Profile')],
  GarageVehicleForm: [mainTab('Profile'), {name: 'Garage'}],
  Sponsors: [mainTab('Home')],
  Gallery: [mainTab('Community')],
  GalleryViewer: [mainTab('Community'), {name: 'Gallery'}],
  Legal: [mainTab('Profile')],
  ForgotPasswordModal: [mainTab('Profile')],
  MembersDirectory: [mainTab('Community')],
  MemberProfile: [mainTab('Community'), {name: 'MembersDirectory'}],
  About: [mainTab('Profile')],
  DisplayMode: [mainTab('Profile')],
  ClubProtocols: [mainTab('Profile'), {name: 'About'}],
  SafetyBriefing: [mainTab('Profile'), {name: 'About'}],
  ClubBrochure: [mainTab('Profile'), {name: 'About'}],
  MarshallHub: [mainTab('Profile')],
  CreateDrive: [mainTab('Profile'), {name: 'MarshallHub'}],
  DriveParticipants: [mainTab('Profile'), {name: 'MarshallHub'}],
  ManageTripMedia: [mainTab('Profile'), {name: 'MarshallHub'}],
  ChatInbox: [mainTab('Home')],
  ChatThread: [mainTab('Home'), {name: 'ChatInbox'}],
  BlockedMembers: [mainTab('Profile')],
  RateMember: [mainTab('Profile')],
  MarshallUpgrades: [mainTab('Profile'), {name: 'MarshallHub'}],
  MyProgress: [mainTab('Profile')],
  MyAdventureHistory: [mainTab('Profile')],
  MyTripPerformance: [mainTab('Profile'), {name: 'MyProgress'}],
  ReviewAdventure: [mainTab('Explore'), {name: 'Trips'}],
  AcademyHub: [mainTab('Profile')],
  AcademyLesson: [mainTab('Profile'), {name: 'AcademyHub'}],
  AcademyAssessment: [mainTab('Profile'), {name: 'AcademyHub'}],
  AcademyCertificates: [mainTab('Profile'), {name: 'AcademyHub'}],
  AdventureIntelligenceHub: [mainTab('Explore')],
  ExplorerMap: [mainTab('Explore')],
  AdventureRouteDetail: [mainTab('Explore'), {name: 'ExplorerMap'}],
  GpsRecorder: [mainTab('Explore'), {name: 'AdventureIntelligenceHub'}],
  ScoutSubmit: [mainTab('Explore'), {name: 'AdventureIntelligenceHub'}],
  OfflinePacks: [mainTab('Explore'), {name: 'AdventureIntelligenceHub'}],
  OfflinePackDetail: [
    mainTab('Explore'),
    {name: 'AdventureIntelligenceHub'},
    {name: 'OfflinePacks'},
  ],
  AdventureRadar: [mainTab('Explore'), {name: 'AdventureIntelligenceHub'}],
  RecoveryAssist: [mainTab('Explore'), {name: 'AdventureIntelligenceHub'}],
  RecoveryRequestDetail: [
    mainTab('Explore'),
    {name: 'AdventureIntelligenceHub'},
    {name: 'RecoveryAssist'},
  ],
  LiveConvoy: [mainTab('Explore'), {name: 'Trips'}],
  CommunityFeed: [mainTab('Community')],
  CommunityPostDetail: [mainTab('Community')],
  CommunityCompose: [mainTab('Community')],
  CommunityMemberDiscovery: [mainTab('Community')],
  AdventurePassport: [mainTab('Profile')],
  RewardsHub: [mainTab('Profile')],
  MarketplaceHome: [mainTab('Community')],
  MarketplaceListingDetail: [mainTab('Community'), {name: 'MarketplaceHome'}],
  MarketplaceCart: [mainTab('Community'), {name: 'MarketplaceHome'}],
  MarketplaceOrders: [mainTab('Community'), {name: 'MarketplaceHome'}],
  MarketplaceSellerListings: [mainTab('Community'), {name: 'MarketplaceHome'}],
  MarketplaceListingEditor: [
    mainTab('Community'),
    {name: 'MarketplaceHome'},
    {name: 'MarketplaceSellerListings'},
  ],
};

export function parentsFor(
  name: string | undefined,
  params?: object,
): BackTarget[] | undefined {
  if (!name) return undefined;
  const record = params as {tripId?: unknown} | undefined;
  if (name === 'RegistrationConfirm' && typeof record?.tripId === 'string') {
    return [
      mainTab('Explore'),
      {name: 'Trips'},
      {name: 'TripDetails', params: {tripId: record.tripId}},
    ];
  }
  if (name === 'RegistrationConfirm') {
    return [mainTab('Explore'), {name: 'Trips'}];
  }
  if (name === 'RateMember' && typeof record?.tripId === 'string') {
    return [
      mainTab('Profile'),
      {name: 'MarshallHub'},
      {name: 'DriveParticipants', params: {tripId: record.tripId}},
    ];
  }
  if (name === 'LiveConvoy' && typeof record?.tripId === 'string') {
    return [
      mainTab('Explore'),
      {name: 'Trips'},
      {name: 'TripDetails', params: {tripId: record.tripId}},
    ];
  }
  return PARENTS[name];
}

const EXIT_WINDOW_MS = 2000;

/**
 * Pure helper for tab-root double-tap-to-exit. Returns whether the app should
 * exit now, and the timestamp to store for the next press.
 */
export function shouldExitOnTabBack(
  lastPressAt: number | null,
  now = Date.now(),
  windowMs = EXIT_WINDOW_MS,
): {exit: boolean; nextLastPressAt: number} {
  if (lastPressAt != null && now - lastPressAt < windowMs) {
    return {exit: true, nextLastPressAt: now};
  }
  return {exit: false, nextLastPressAt: now};
}

/**
 * Android hardware back on bottom-tab roots: first press shows a toast via
 * `onFirstPress`; second press within 2s allows the default exit behavior.
 * Pass `enabled=false` when a stack screen is focused above Main.
 */
export function useTabRootDoubleBack(
  onFirstPress: () => void,
  enabled = true,
) {
  const lastPressRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const result = shouldExitOnTabBack(lastPressRef.current);
      lastPressRef.current = result.nextLastPressAt;
      if (result.exit) {
        return false;
      }
      onFirstPress();
      return true;
    });
    return () => sub.remove();
  }, [enabled, onFirstPress]);
}

/**
 * Pop when this screen was pushed. Otherwise reset to the logical parents so a
 * deep link cannot finish the app from a nested screen.
 */
export function goBackSafely(
  navigation: BackNavigation,
  fallback?: BackTarget[],
): 'pop' | 'reset' | 'none' {
  if (typeof navigation?.canGoBack === 'function' && navigation.canGoBack()) {
    navigation.goBack?.();
    return 'pop';
  }
  if (fallback?.length && typeof navigation?.dispatch === 'function') {
    navigation.dispatch(
      CommonActions.reset({
        index: fallback.length - 1,
        routes: fallback,
      }),
    );
    return 'reset';
  }
  return 'none';
}

/**
 * Android hardware back. Always consume when we can pop or reset so the
 * activity is not finished (predictive back is off in the manifest until
 * React Navigation supports it).
 */
export function useNestedHardwareBack(
  navigation: BackNavigation,
  fallback: BackTarget[] | undefined,
) {
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const target = fallbackRef.current;
      if (
        typeof navigation.canGoBack === 'function' &&
        navigation.canGoBack()
      ) {
        navigation.goBack();
        return true;
      }
      if (!target?.length) return false;
      goBackSafely(navigation, target);
      return true;
    });
    return () => sub.remove();
  }, [navigation]);
}

function tabOf(route: BackTarget | LinkingRoute | undefined): string | undefined {
  return route?.state?.routes?.[0]?.name;
}

function reconcileMain(existing: LinkingRoute, desired: BackTarget): LinkingRoute {
  const desiredTab = tabOf(desired);
  const existingRoutes = existing.state?.routes;
  if (!existingRoutes?.length) {
    return {...existing, state: desired.state};
  }
  const implicitHome =
    !existing.path &&
    existingRoutes.length === 1 &&
    (existingRoutes[0].name === 'Home' ||
      existingRoutes[0].name === 'Discover');
  if (
    implicitHome &&
    desiredTab &&
    desiredTab !== 'Home' &&
    desiredTab !== 'Discover'
  ) {
    return {...existing, state: desired.state};
  }
  return existing;
}

/**
 * Deep links match a single screen. Insert the tab and intermediate screens
 * underneath so Back returns through the real hierarchy.
 */
export function ensureLinkingBackStack(state: LinkingState): LinkingState {
  const routes = state.routes.map(route =>
    route.state
      ? {...route, state: ensureLinkingBackStack(route.state)}
      : route,
  );
  const leaf = routes[routes.length - 1];
  if (!leaf || leaf.name === 'Main') {
    return {...state, routes};
  }

  const parents = parentsFor(leaf.name, leaf.params);
  if (!parents?.length) {
    return {...state, routes};
  }

  const prefix = routes.slice(0, -1);
  const merged: LinkingRoute[] = [];
  for (const parent of parents) {
    const existing = prefix.find(route => route.name === parent.name);
    if (!existing) {
      merged.push(parent as LinkingRoute);
      continue;
    }
    merged.push(
      parent.name === 'Main' ? reconcileMain(existing, parent) : existing,
    );
  }
  const extras = prefix.filter(
    route => !parents.some(parent => parent.name === route.name),
  );
  const next = [...extras, ...merged, leaf];
  return {
    ...state,
    routes: next,
    index: next.length - 1,
  };
}
