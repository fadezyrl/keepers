import fs from 'fs';
import path from 'path';

const root = path.join(__dirname, '..');

describe('P4 community ecosystem mobile wiring', () => {
  it('exposes communityApi helpers', () => {
    const src = fs.readFileSync(
      path.join(root, 'src/api/communityApi.ts'),
      'utf8',
    );
    expect(src).toMatch(/listCommunityFeedRequest/);
    expect(src).toMatch(/getMyPassportRequest/);
    expect(src).toMatch(/listRewardsCatalogRequest/);
    expect(src).toMatch(/listMarketplaceListingsRequest/);
    expect(src).toMatch(/createMarketplaceListingRequest/);
    expect(src).toMatch(/submitAssessmentAttemptRequest/);
  });

  it('registers community stack screens', () => {
    const types = fs.readFileSync(
      path.join(root, 'src/navigation/types.ts'),
      'utf8',
    );
    expect(types).toMatch(/CommunityFeed/);
    expect(types).toMatch(/AdventurePassport/);
    expect(types).toMatch(/RewardsHub/);
    expect(types).toMatch(/MarketplaceHome/);
    expect(types).toMatch(/MarketplaceSellerListings/);
    expect(types).toMatch(/MarketplaceListingEditor/);
    expect(types).toMatch(/AcademyAssessment/);

    const nav = fs.readFileSync(
      path.join(root, 'src/navigation/RootNavigator.tsx'),
      'utf8',
    );
    expect(nav).toMatch(/CommunityFeedScreen/);
    expect(nav).toMatch(/AdventurePassportScreen/);
    expect(nav).toMatch(/RewardsHubScreen/);
    expect(nav).toMatch(/MarketplaceHomeScreen/);
    expect(nav).toMatch(/MarketplaceSellerListingsScreen/);
    expect(nav).toMatch(/CommunityComposeScreen/);
  });

  it('composer supports gallery media uploads and My Trips picker', () => {
    const compose = fs.readFileSync(
      path.join(root, 'src/screens/community/CommunityComposeScreen.tsx'),
      'utf8',
    );
    expect(compose).toMatch(/uploadMediaRequest/);
    expect(compose).toMatch(/ImagePickerSheet/);
    expect(compose).toMatch(/prepareMediaForUpload/);
    expect(compose).toMatch(/fetchMyTripHistory/);
    expect(compose).toMatch(/My Trips/);
    expect(compose).not.toMatch(/Trip ID \(optional\)/);
    expect(compose).toMatch(/createLocalVideoThumbnail/);
  });

  it('feed and detail render videos instead of Image for video media', () => {
    const feed = fs.readFileSync(
      path.join(root, 'src/screens/community/CommunityFeedScreen.tsx'),
      'utf8',
    );
    const detail = fs.readFileSync(
      path.join(root, 'src/screens/community/CommunityPostDetailScreen.tsx'),
      'utf8',
    );
    expect(feed).toMatch(/VideoPlayer/);
    expect(feed).toMatch(/mediaType === 'video'/);
    expect(detail).toMatch(/VideoPlayer/);
    expect(detail).toMatch(/mediaType === 'video'/);
    expect(detail).toMatch(/KeyboardAvoidingView/);
    expect(detail).toMatch(/styles\.composer/);
  });

  it('garage vehicle form shows photo preview and compresses before upload', () => {
    const form = fs.readFileSync(
      path.join(root, 'src/screens/garage/GarageVehicleFormScreen.tsx'),
      'utf8',
    );
    expect(form).toMatch(/prepareMediaForUpload/);
    expect(form).toMatch(/RemoteImage/);
    expect(form).toMatch(/localPreviewUri/);
    expect(form).toMatch(/BusyOverlay/);
  });

  it('does not introduce Trooper role labels', () => {
    const settings = fs.readFileSync(
      path.join(root, 'src/screens/settings/SettingsScreen.tsx'),
      'utf8',
    );
    expect(settings).not.toMatch(/Trooper|Pre-Trooper/);
  });
});
