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

  it('composer supports gallery media uploads', () => {
    const compose = fs.readFileSync(
      path.join(root, 'src/screens/community/CommunityComposeScreen.tsx'),
      'utf8',
    );
    expect(compose).toMatch(/uploadMediaRequest/);
    expect(compose).toMatch(/ImagePickerSheet/);
    expect(compose).toMatch(/prepareMediaForUpload/);
  });

  it('does not introduce Trooper role labels', () => {
    const settings = fs.readFileSync(
      path.join(root, 'src/screens/settings/SettingsScreen.tsx'),
      'utf8',
    );
    expect(settings).not.toMatch(/Trooper|Pre-Trooper/);
  });
});
