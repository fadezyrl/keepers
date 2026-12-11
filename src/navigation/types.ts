import {NavigatorScreenParams} from '@react-navigation/native';
import {TripStatus, UserProfile} from '../types';

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: {email?: string} | undefined;
  ResetPassword: {accessToken?: string; email?: string} | undefined;
};

export type MainTabParamList = {
  Discover: {category?: string} | undefined;
  Members: undefined;
  Gallery: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Main: NavigatorScreenParams<MainTabParamList>;
  Trips: {tab?: 'upcoming' | 'calendar' | 'mine'} | undefined;
  TripDetails: {tripId: string};
  RegistrationConfirm: {
    tripId: string;
    status: TripStatus;
    message: string;
  };
  Notifications: undefined;
  NotificationPreferences: undefined;
  HomepagePreferences: undefined;
  EditProfile: undefined;
  Garage: undefined;
  GarageVehicleForm: {vehicleId?: string} | undefined;
  Sponsors: undefined;
  GalleryViewer: {images: string[]; index: number};
  Legal: {type: 'terms' | 'privacy'};
  ForgotPasswordModal: undefined;
  MembersDirectory: undefined;
  MemberProfile: {memberId: string};
  About: undefined;
  DisplayMode: undefined;
  ClubProtocols: undefined;
  SafetyBriefing: undefined;
  ClubBrochure: undefined;
  MarshallHub: undefined;
  CreateDrive: undefined;
  DriveParticipants: {tripId: string};
  ManageTripMedia: {tripId: string};
  ChatInbox: undefined;
  ChatThread: {conversationId: string; title?: string};
  BlockedMembers: undefined;
  RateMember: {tripId: string; memberId: string; memberName: string};
  MarshallUpgrades: undefined;
  MyProgress: undefined;
  MyAdventureHistory: undefined;
  MyTripPerformance: {tripId: string};
  ReviewAdventure: {tripId: string; tripTitle?: string};
  AcademyHub: undefined;
  AcademyLesson: {manualSlug: string; lessonSlug: string};
  AdventureIntelligenceHub: undefined;
  ExplorerMap: undefined;
  AdventureRouteDetail: {routeId: string};
  GpsRecorder: undefined;
  ScoutSubmit: {routeId?: string; tripId?: string} | undefined;
  OfflinePacks: undefined;
  OfflinePackDetail: {packId: string};
  AdventureRadar: {
    routeId?: string;
    tripId?: string;
    latitude?: number;
    longitude?: number;
  } | undefined;
  RecoveryAssist: undefined;
  RecoveryRequestDetail: {requestId: string};
  LiveConvoy: {tripId: string};
  CommunityFeed: undefined;
  CommunityPostDetail: {postId: string};
  CommunityCompose: {tripId?: string} | undefined;
  CommunityMemberDiscovery: undefined;
  AdventurePassport: {userId?: string} | undefined;
  RewardsHub: undefined;
  MarketplaceHome: undefined;
  MarketplaceListingDetail: {listingId: string};
  MarketplaceCart: undefined;
  MarketplaceOrders: undefined;
  MarketplaceSellerListings: undefined;
  MarketplaceListingEditor: {listingId?: string} | undefined;
  AcademyAssessment: {manualId: string; manualTitle?: string};
  AcademyCertificates: undefined;
};
