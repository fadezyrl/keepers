import {Linking} from 'react-native';
import type {NavigationContainerRefWithCurrent} from '@react-navigation/native';
import {queueCelebrationFromDeepLink} from '../celebrations/CelebrationBootstrap';
import type {RootStackParamList} from '../navigation/types';

type NavRef = NavigationContainerRefWithCurrent<RootStackParamList> | null;

let pendingDeepLink: string | null = null;
let navigationRef: NavRef = null;

export function setPushNavigationRef(ref: NavRef) {
  navigationRef = ref;
  if (ref && pendingDeepLink) {
    const link = pendingDeepLink;
    pendingDeepLink = null;
    navigateFromDeepLink(link);
  }
}

export function stashPendingDeepLink(link: string | null | undefined) {
  if (link) pendingDeepLink = link;
}

export function consumePendingDeepLink(): string | null {
  const link = pendingDeepLink;
  pendingDeepLink = null;
  return link;
}

function openTrip(tripId: string) {
  if (!navigationRef?.isReady()) return false;
  navigationRef.navigate('TripDetails', {tripId});
  return true;
}

export function navigateFromDeepLink(raw: string | null | undefined): boolean {
  if (!raw) return false;
  const link = String(raw);

  try {
    if (!navigationRef?.isReady()) {
      stashPendingDeepLink(link);
      return false;
    }

    if (link.includes('/notifications') || link.endsWith('notifications')) {
      navigationRef.navigate('Notifications');
      return true;
    }

    const chatMatch = link.match(/chat\/([0-9a-fA-F-]{36})/);
    if (chatMatch?.[1]) {
      navigationRef.navigate('ChatThread', {
        conversationId: chatMatch[1],
      });
      return true;
    }

    if (
      link.includes('/chat') ||
      link.endsWith('chat') ||
      /keepers:\/\/chat\/?$/i.test(link)
    ) {
      navigationRef.navigate('ChatInbox');
      return true;
    }

    const tripMatch = link.match(/trips\/([0-9a-fA-F-]{36})/);
    if (tripMatch?.[1]) {
      return openTrip(tripMatch[1]);
    }

    if (link.includes('/progress/trips/')) {
      const id = link.split('/progress/trips/')[1]?.split(/[?#]/)[0];
      if (id) {
        navigationRef.navigate('MyTripPerformance', {tripId: id});
        return true;
      }
    }

    const celebrationMatch = link.match(/celebration\/([0-9a-fA-F-]{36})/);
    if (celebrationMatch?.[1]) {
      queueCelebrationFromDeepLink(celebrationMatch[1]);
      navigationRef.navigate('MyProgress');
      return true;
    }

    if (link.includes('/progress')) {
      navigationRef.navigate('MyProgress');
      return true;
    }

    if (link.includes('/marshall/upgrades')) {
      navigationRef.navigate('MarshallUpgrades');
      return true;
    }

    if (link.includes('/settings') || link.includes('MemberProfile')) {
      navigationRef.navigate('Main', {screen: 'Profile'});
      return true;
    }

    if (link.includes('/community/posts/')) {
      const postId = link.split('/community/posts/')[1]?.split(/[?#]/)[0];
      if (postId) {
        navigationRef.navigate('CommunityPostDetail', {postId});
        return true;
      }
    }
    if (link.includes('/community') || link.endsWith('community')) {
      navigationRef.navigate('Main', {screen: 'Community'});
      return true;
    }
    if (link.includes('/passport')) {
      navigationRef.navigate('AdventurePassport', undefined);
      return true;
    }
    if (link.includes('/rewards')) {
      navigationRef.navigate('RewardsHub');
      return true;
    }
    if (link.includes('/marketplace/listings/')) {
      const listingId = link
        .split('/marketplace/listings/')[1]
        ?.split(/[?#]/)[0];
      if (listingId) {
        navigationRef.navigate('MarketplaceListingDetail', {listingId});
        return true;
      }
    }
    if (link.includes('/marketplace')) {
      navigationRef.navigate('MarketplaceHome');
      return true;
    }
    if (link.includes('/academy/certificates')) {
      navigationRef.navigate('AcademyCertificates');
      return true;
    }
    if (link.includes('/academy')) {
      navigationRef.navigate('AcademyHub');
      return true;
    }
    if (link.includes('/adventure/recovery')) {
      navigationRef.navigate('RecoveryAssist');
      return true;
    }
    if (link.includes('/adventure/map')) {
      navigationRef.navigate('ExplorerMap');
      return true;
    }
    if (link.includes('/explore') || link.endsWith('explore')) {
      navigationRef.navigate('Main', {screen: 'Explore'});
      return true;
    }
    if (link.includes('/adventure/gps')) {
      navigationRef.navigate('GpsRecorder');
      return true;
    }
    if (link.includes('/adventure')) {
      navigationRef.navigate('AdventureIntelligenceHub');
      return true;
    }

    if (link.includes('/home')) {
      navigationRef.navigate('Main', {screen: 'Home'});
      return true;
    }

    // Fallback: try system linking for keepers:// routes
    if (link.startsWith('keepers://')) {
      Linking.openURL(link).catch(() => undefined);
      return true;
    }
  } catch {
    return false;
  }

  navigationRef?.navigate('Notifications');
  return true;
}

function deepLinkFromNotificationData(
  data: Record<string, unknown> = {},
  type?: string,
): string {
  if (typeof data.deepLink === 'string' && data.deepLink) {
    return data.deepLink;
  }
  if (typeof data.screen === 'string' && data.screen) {
    return data.screen;
  }
  if (typeof data.conversationId === 'string' && data.conversationId) {
    return `keepers://chat/${data.conversationId}`;
  }
  if (typeof data.tripId === 'string' && data.tripId) {
    return `keepers://trips/${data.tripId}`;
  }
  if (typeof data.celebrationId === 'string' && data.celebrationId) {
    return `keepers://celebration/${data.celebrationId}`;
  }
  const kind = String(type || data.type || '').toLowerCase();
  if (kind === 'upgrade') return 'keepers://progress';
  if (kind === 'chat') return 'keepers://chat';
  if (kind === 'announcement' || kind === 'club' || kind === 'event') {
    return 'keepers://home';
  }
  if (kind === 'admin') return 'keepers://settings';
  if (kind === 'trip' || kind === 'registration' || kind === 'reminder') {
    return 'keepers://home';
  }
  if (kind === 'community' || kind === 'passport') return 'keepers://community';
  if (kind === 'academy') return 'keepers://academy';
  if (kind === 'rewards') return 'keepers://rewards';
  if (kind === 'marketplace') return 'keepers://marketplace';
  return 'keepers://notifications';
}

/** In-app notification row tap — same routing rules as push. */
export function navigateFromNotification(
  data?: Record<string, unknown> | null,
  type?: string,
): boolean {
  const payload = data || {};
  if (typeof payload.celebrationId === 'string' && payload.celebrationId) {
    queueCelebrationFromDeepLink(payload.celebrationId);
  }
  return navigateFromDeepLink(deepLinkFromNotificationData(payload, type));
}

export function navigateFromRemoteMessage(remoteMessage: any): boolean {
  const data = remoteMessage?.data || {};
  return navigateFromNotification(data, data.type);
}
