import {
  DRAWER_SECTIONS,
  isRangerRole,
} from '../src/navigation/drawerDestinations';

describe('drawerDestinations', () => {
  test('covers the primary Vision destinations without Admin Portal', () => {
    const labels = DRAWER_SECTIONS.flatMap(section =>
      section.items.map(item => item.label),
    );
    expect(labels).toEqual(
      expect.arrayContaining([
        'Home',
        'Explore',
        'Explorer Map',
        'Adventure Registration',
        'My Trips',
        'My Garage',
        'Ranger Hub',
        'Adventure Passport',
        'Community',
        'Marketplace',
        'Keepers Academy',
        'Rewards',
        'Sponsors & Partners',
        'Scouting',
        'Live Convoy',
        'Radar',
        'Recovery Assist',
        'Notifications',
        'Profile',
        'Settings',
      ]),
    );
    expect(labels.join(' ')).not.toMatch(/admin portal/i);
  });

  test('Ranger Hub is role-gated', () => {
    const ranger = DRAWER_SECTIONS.flatMap(s => s.items).find(
      item => item.id === 'ranger-hub',
    );
    expect(ranger?.rangerOnly).toBe(true);
    expect(
      isRangerRole(code => code === 'marshall' || code === 'pre_marshall'),
    ).toBe(true);
    expect(isRangerRole(() => false)).toBe(false);
  });

  test('groups destinations into the expected sections', () => {
    expect(DRAWER_SECTIONS.map(section => section.id)).toEqual([
      'main',
      'adventures',
      'community',
      'membership',
      'account',
    ]);
  });
});
