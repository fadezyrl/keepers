import React, {useEffect, useRef} from 'react';
import {Linking, View} from 'react-native';
import {
  DefaultTheme,
  NavigationContainer,
  NavigationContainerRef,
} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {LoadingState, Screen} from '../components';
import {linkingConfig, parseRecoveryParams} from '../config/linking';
import {useApp} from '../context/AppContext';
import {setPushNavigationRef} from '../notifications/navigationFromPush';
import {AboutScreen} from '../screens/about/AboutScreen';
import {
  ClubBrochureScreen,
  ClubProtocolsScreen,
  SafetyBriefingScreen,
} from '../screens/about/DocumentScreen';
import {SplashScreen} from '../screens/auth/SplashScreen';
import {GalleryScreen} from '../screens/gallery/GalleryScreen';
import {GalleryViewerScreen} from '../screens/gallery/GalleryViewerScreen';
import {LegalScreen} from '../screens/legal/LegalScreen';
import {CreateDriveScreen} from '../screens/marshall/CreateDriveScreen';
import {DriveParticipantsScreen} from '../screens/marshall/DriveParticipantsScreen';
import {ManageTripMediaScreen} from '../screens/marshall/ManageTripMediaScreen';
import {BlockedMembersScreen} from '../screens/chat/BlockedMembersScreen';
import {ChatInboxScreen} from '../screens/chat/ChatInboxScreen';
import {ChatThreadScreen} from '../screens/chat/ChatThreadScreen';
import {MarshallHubScreen} from '../screens/marshall/MarshallHubScreen';
import {MarshallUpgradesScreen} from '../screens/marshall/MarshallUpgradesScreen';
import {RateMemberScreen} from '../screens/marshall/RateMemberScreen';
import {NotificationsScreen} from '../screens/notifications/NotificationsScreen';
import {ChangePasswordScreen} from '../screens/settings/ChangePasswordScreen';
import {DisplayModeScreen} from '../screens/settings/DisplayModeScreen';
import {GarageScreen} from '../screens/garage/GarageScreen';
import {GarageVehicleFormScreen} from '../screens/garage/GarageVehicleFormScreen';
import {SponsorsScreen} from '../screens/sponsors/SponsorsScreen';
import {EditProfileScreen} from '../screens/settings/EditProfileScreen';
import {HomepagePreferencesScreen} from '../screens/settings/HomepagePreferencesScreen';
import {NotificationPreferencesScreen} from '../screens/settings/NotificationPreferencesScreen';
import {MemberProfileScreen} from '../screens/settings/MemberProfileScreen';
import {MembersDirectoryScreen} from '../screens/settings/MembersDirectoryScreen';
import {AcademyHubScreen} from '../screens/academy/AcademyHubScreen';
import {AcademyLessonScreen} from '../screens/academy/AcademyLessonScreen';
import {AdventureIntelligenceHubScreen} from '../screens/adventure/AdventureIntelligenceHubScreen';
import {ExplorerMapScreen} from '../screens/adventure/ExplorerMapScreen';
import {AdventureRouteDetailScreen} from '../screens/adventure/AdventureRouteDetailScreen';
import {GpsRecorderScreen} from '../screens/adventure/GpsRecorderScreen';
import {ScoutSubmitScreen} from '../screens/adventure/ScoutSubmitScreen';
import {OfflinePacksScreen} from '../screens/adventure/OfflinePacksScreen';
import {OfflinePackDetailScreen} from '../screens/adventure/OfflinePackDetailScreen';
import {AdventureRadarScreen} from '../screens/adventure/AdventureRadarScreen';
import {RecoveryAssistScreen} from '../screens/adventure/RecoveryAssistScreen';
import {RecoveryRequestDetailScreen} from '../screens/adventure/RecoveryRequestDetailScreen';
import {LiveConvoyScreen} from '../screens/adventure/LiveConvoyScreen';
import {CommunityFeedScreen} from '../screens/community/CommunityFeedScreen';
import {CommunityPostDetailScreen} from '../screens/community/CommunityPostDetailScreen';
import {CommunityComposeScreen} from '../screens/community/CommunityComposeScreen';
import {CommunityMemberDiscoveryScreen} from '../screens/community/CommunityMemberDiscoveryScreen';
import {AdventurePassportScreen} from '../screens/passport/AdventurePassportScreen';
import {RewardsHubScreen} from '../screens/rewards/RewardsHubScreen';
import {MarketplaceHomeScreen} from '../screens/marketplace/MarketplaceHomeScreen';
import {MarketplaceSellerListingsScreen} from '../screens/marketplace/MarketplaceSellerListingsScreen';
import {MarketplaceListingEditorScreen} from '../screens/marketplace/MarketplaceListingEditorScreen';
import {MarketplaceListingDetailScreen} from '../screens/marketplace/MarketplaceListingDetailScreen';
import {MarketplaceCartScreen} from '../screens/marketplace/MarketplaceCartScreen';
import {MarketplaceOrdersScreen} from '../screens/marketplace/MarketplaceOrdersScreen';
import {AcademyAssessmentScreen} from '../screens/academy/AcademyAssessmentScreen';
import {AcademyCertificatesScreen} from '../screens/academy/AcademyCertificatesScreen';
import {MyAdventureHistoryScreen} from '../screens/progress/MyAdventureHistoryScreen';
import {MyProgressScreen} from '../screens/progress/MyProgressScreen';
import {MyTripPerformanceScreen} from '../screens/progress/MyTripPerformanceScreen';
import {ReviewAdventureScreen} from '../screens/trips/ReviewAdventureScreen';
import {RegistrationConfirmScreen} from '../screens/trips/RegistrationConfirmScreen';
import {TripDetailsScreen} from '../screens/trips/TripDetailsScreen';
import {TripsScreen} from '../screens/trips/TripsScreen';
import {useThemeColors} from '../theme';
import {AppDrawer} from './AppDrawer';
import {AuthNavigator} from './AuthNavigator';
import {CreateActionSheet} from './CreateActionSheet';
import {DrawerProvider} from './DrawerContext';
import {MainTabNavigator} from './MainTabNavigator';
import {modalScreenOptions, rootStackScreenOptions} from './stackOptions';
import {RootStackParamList} from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppStack() {
  const theme = useThemeColors();

  return (
    <DrawerProvider>
      <View style={{flex: 1}}>
        <Stack.Navigator
          screenOptions={{
            ...rootStackScreenOptions,
            contentStyle: {backgroundColor: theme.bg},
          }}>
          <Stack.Screen name="Main" component={MainTabNavigator} />
          <Stack.Screen name="Trips" component={TripsScreen} />
          <Stack.Screen name="Gallery" component={GalleryScreen} />
      <Stack.Screen name="TripDetails" component={TripDetailsScreen} />
      <Stack.Screen
        name="RegistrationConfirm"
        component={RegistrationConfirmScreen}
      />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen
        name="NotificationPreferences"
        component={NotificationPreferencesScreen}
      />
      <Stack.Screen
        name="HomepagePreferences"
        component={HomepagePreferencesScreen}
      />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Garage" component={GarageScreen} />
      <Stack.Screen
        name="GarageVehicleForm"
        component={GarageVehicleFormScreen}
      />
      <Stack.Screen name="Sponsors" component={SponsorsScreen} />
      <Stack.Screen
        name="GalleryViewer"
        component={GalleryViewerScreen}
        options={modalScreenOptions}
      />
      <Stack.Screen name="Legal" component={LegalScreen} />
      <Stack.Screen
        name="ForgotPasswordModal"
        component={ChangePasswordScreen}
      />
      <Stack.Screen name="MembersDirectory" component={MembersDirectoryScreen} />
      <Stack.Screen name="MemberProfile" component={MemberProfileScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="DisplayMode" component={DisplayModeScreen} />
      <Stack.Screen name="ClubProtocols" component={ClubProtocolsScreen} />
      <Stack.Screen name="SafetyBriefing" component={SafetyBriefingScreen} />
      <Stack.Screen name="ClubBrochure" component={ClubBrochureScreen} />
      <Stack.Screen name="MarshallHub" component={MarshallHubScreen} />
      <Stack.Screen name="CreateDrive" component={CreateDriveScreen} />
      <Stack.Screen
        name="DriveParticipants"
        component={DriveParticipantsScreen}
      />
      <Stack.Screen
        name="ManageTripMedia"
        component={ManageTripMediaScreen}
      />
      <Stack.Screen name="ChatInbox" component={ChatInboxScreen} />
      <Stack.Screen name="ChatThread" component={ChatThreadScreen} />
      <Stack.Screen name="BlockedMembers" component={BlockedMembersScreen} />
      <Stack.Screen name="RateMember" component={RateMemberScreen} />
      <Stack.Screen name="MarshallUpgrades" component={MarshallUpgradesScreen} />
      <Stack.Screen name="MyProgress" component={MyProgressScreen} />
      <Stack.Screen
        name="MyAdventureHistory"
        component={MyAdventureHistoryScreen}
      />
      <Stack.Screen
        name="MyTripPerformance"
        component={MyTripPerformanceScreen}
      />
      <Stack.Screen name="AcademyHub" component={AcademyHubScreen} />
      <Stack.Screen name="AcademyLesson" component={AcademyLessonScreen} />
      <Stack.Screen
        name="AdventureIntelligenceHub"
        component={AdventureIntelligenceHubScreen}
      />
      <Stack.Screen name="ExplorerMap" component={ExplorerMapScreen} />
      <Stack.Screen
        name="AdventureRouteDetail"
        component={AdventureRouteDetailScreen}
      />
      <Stack.Screen name="GpsRecorder" component={GpsRecorderScreen} />
      <Stack.Screen name="ScoutSubmit" component={ScoutSubmitScreen} />
      <Stack.Screen name="OfflinePacks" component={OfflinePacksScreen} />
      <Stack.Screen
        name="OfflinePackDetail"
        component={OfflinePackDetailScreen}
      />
      <Stack.Screen name="AdventureRadar" component={AdventureRadarScreen} />
      <Stack.Screen name="RecoveryAssist" component={RecoveryAssistScreen} />
      <Stack.Screen
        name="RecoveryRequestDetail"
        component={RecoveryRequestDetailScreen}
      />
      <Stack.Screen name="LiveConvoy" component={LiveConvoyScreen} />
      <Stack.Screen name="CommunityFeed" component={CommunityFeedScreen} />
      <Stack.Screen
        name="CommunityPostDetail"
        component={CommunityPostDetailScreen}
      />
      <Stack.Screen name="CommunityCompose" component={CommunityComposeScreen} />
      <Stack.Screen
        name="CommunityMemberDiscovery"
        component={CommunityMemberDiscoveryScreen}
      />
      <Stack.Screen name="AdventurePassport" component={AdventurePassportScreen} />
      <Stack.Screen name="RewardsHub" component={RewardsHubScreen} />
      <Stack.Screen name="MarketplaceHome" component={MarketplaceHomeScreen} />
      <Stack.Screen
        name="MarketplaceListingDetail"
        component={MarketplaceListingDetailScreen}
      />
      <Stack.Screen name="MarketplaceCart" component={MarketplaceCartScreen} />
      <Stack.Screen name="MarketplaceOrders" component={MarketplaceOrdersScreen} />
      <Stack.Screen
        name="MarketplaceSellerListings"
        component={MarketplaceSellerListingsScreen}
      />
      <Stack.Screen
        name="MarketplaceListingEditor"
        component={MarketplaceListingEditorScreen}
      />
      <Stack.Screen
        name="AcademyAssessment"
        component={AcademyAssessmentScreen}
      />
          <Stack.Screen
            name="AcademyCertificates"
            component={AcademyCertificatesScreen}
          />
          <Stack.Screen
            name="ReviewAdventure"
            component={ReviewAdventureScreen}
          />
        </Stack.Navigator>
        <AppDrawer />
        <CreateActionSheet />
      </View>
    </DrawerProvider>
  );
}

export function RootNavigator() {
  const {
    bootstrapped,
    authMode,
    displayMode,
    recoveryAccessToken,
    setRecoveryAccessToken,
    setOffline,
  } = useApp();
  const theme = useThemeColors();
  const navRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    setPushNavigationRef(navRef as any);
    return () => setPushNavigationRef(null);
  }, []);

  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const {accessToken, type, error, errorDescription} =
        parseRecoveryParams(url);
      if (error) {
        // Keep user in auth flow; Reset screen will show a clear message.
        setRecoveryAccessToken(null);
        return;
      }
      const isRecovery =
        type === 'recovery' ||
        !type ||
        url.includes('reset-password') ||
        url.includes('mobile-reset');
      if (accessToken && isRecovery) {
        setRecoveryAccessToken(accessToken);
      }
      void errorDescription;
    };

    Linking.getInitialURL()
      .then(url => handleUrl(url ?? null))
      .catch(() => undefined);
    const sub = Linking.addEventListener('url', ({url}) => handleUrl(url));
    return () => sub.remove();
  }, [setRecoveryAccessToken, setOffline]);

  if (!bootstrapped && authMode === 'splash') {
    return <SplashScreen />;
  }

  if (!bootstrapped) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  const navTheme = {
    ...DefaultTheme,
    dark: displayMode === 'dark',
    colors: {
      ...DefaultTheme.colors,
      background: theme.bg,
      card: theme.bg,
      text: theme.text,
      border: theme.border,
      primary: theme.accent,
    },
  };

  return (
    <View style={{flex: 1, backgroundColor: theme.bg}}>
      <NavigationContainer
        ref={navRef}
        theme={navTheme}
        linking={linkingConfig}>
        {authMode === 'app' ? (
          <AppStack />
        ) : (
          <AuthNavigator
            key={
              // Remount auth stack when a recovery token arrives so ResetPassword opens.
              recoveryAccessToken ? `reset-${recoveryAccessToken.slice(0, 12)}` : 'auth'
            }
          />
        )}
      </NavigationContainer>
    </View>
  );
}
