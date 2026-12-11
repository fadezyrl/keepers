import {mapMeToProfile} from '../src/api/keepersApi';

describe('P2 foundation profile mapping', () => {
  it('maps membership number, interests, and homepage preferences', () => {
    const profile = mapMeToProfile({
      id: 'u1',
      firstName: 'Geo',
      lastName: 'Keeper',
      username: 'geo',
      email: 'geo@example.com',
      membershipNumber: 'K-0007',
      membership: 'Junior 1',
      interests: ['desert', 'camping'],
      homepagePreferences: {showSponsors: false},
      completedTrips: 3,
      vehicle: {manufacturer: 'Jeep', model: 'Wrangler'},
      privacy: {showVehicle: true, showSocial: true},
      roles: [],
      permissions: [],
    });

    expect(profile.membershipNumber).toBe('K-0007');
    expect(profile.interests).toEqual(['desert', 'camping']);
    expect(profile.homepagePreferences?.showSponsors).toBe(false);
    expect(profile.vehicle.manufacturer).toBe('Jeep');
  });
});
