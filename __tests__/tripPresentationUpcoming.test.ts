import {
  canJoinTrip,
  isTripStartPassed,
  isUpcomingDiscoverable,
  tripStartsAt,
} from '../src/utils/tripPresentation';
import type {Trip} from '../src/types';

function baseTrip(overrides: Partial<Trip> = {}): Trip {
  return {
    id: 't1',
    title: 'Desert Run',
    description: '',
    destination: 'Liwa',
    meetingPoint: '',
    date: '2026-11-30',
    time: '13:00',
    difficulty: 'moderate',
    category: 'Desert',
    tripType: 'drive',
    requiredMembership: 'Junior',
    minTripsRequired: 0,
    coverImage: '',
    gallery: [],
    maxParticipants: 10,
    registeredCount: 2,
    vehicleRequirements: '',
    instructions: '',
    location: {label: '', latitude: null, longitude: null},
    organizer: {name: 'Marshall', role: 'Marshall', avatar: '', phone: ''},
    participants: [],
    status: 'upcoming',
    publishStatus: 'published',
    ...overrides,
  } as Trip;
}

describe('trip start / upcoming discoverability', () => {
  it('parses date+time as local start', () => {
    const starts = tripStartsAt({date: '2026-11-30', time: '13:00'});
    expect(starts?.getFullYear()).toBe(2026);
    expect(starts?.getMonth()).toBe(10);
    expect(starts?.getDate()).toBe(30);
    expect(starts?.getHours()).toBe(13);
    expect(starts?.getMinutes()).toBe(0);
  });

  it('hides trip on home/upcoming once start time has passed', () => {
    const trip = baseTrip({date: '2026-11-30', time: '13:00'});
    const at1259 = new Date(2026, 10, 30, 12, 59, 0);
    const at1301 = new Date(2026, 10, 30, 13, 1, 0);

    expect(isTripStartPassed(trip, at1259)).toBe(false);
    expect(isUpcomingDiscoverable(trip, at1259)).toBe(true);
    expect(canJoinTrip(trip, at1259)).toBe(true);

    expect(isTripStartPassed(trip, at1301)).toBe(true);
    expect(isUpcomingDiscoverable(trip, at1301)).toBe(false);
    expect(canJoinTrip(trip, at1301)).toBe(false);
  });

  it('keeps date-only trips visible until end of that day', () => {
    const trip = baseTrip({date: '2026-11-30', time: ''});
    const afternoon = new Date(2026, 10, 30, 15, 0, 0);
    const nextMorning = new Date(2026, 11, 1, 0, 0, 1);

    expect(isUpcomingDiscoverable(trip, afternoon)).toBe(true);
    expect(isUpcomingDiscoverable(trip, nextMorning)).toBe(false);
  });
});
