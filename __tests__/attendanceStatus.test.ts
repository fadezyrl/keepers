import {
  ATTENDANCE_STATUS_OPTIONS,
  isPresentAttendance,
  labelForAttendanceStatus,
} from '../src/utils/attendanceStatus';
import {isMyTripCompletedAdventure} from '../src/utils/tripPresentation';

describe('attendanceStatus helpers', () => {
  it('includes five statuses', () => {
    expect(ATTENDANCE_STATUS_OPTIONS.map(o => o.value)).toEqual([
      'early',
      'on_time',
      'late',
      'absent',
      'excused',
    ]);
  });

  it('treats excused as not present', () => {
    expect(isPresentAttendance('excused')).toBe(false);
    expect(isPresentAttendance('late')).toBe(true);
  });

  it('labels statuses', () => {
    expect(labelForAttendanceStatus('on_time')).toBe('On Time');
  });

  it('counts early/on_time/late as completed adventures but not excused', () => {
    expect(
      isMyTripCompletedAdventure({
        tripId: '1',
        title: 't',
        destination: 'd',
        date: '2026-01-01',
        status: 'completed',
        attendanceStatus: 'late',
        attended: true,
        rating: null,
      }),
    ).toBe(true);
    expect(
      isMyTripCompletedAdventure({
        tripId: '1',
        title: 't',
        destination: 'd',
        date: '2026-01-01',
        status: 'completed',
        attendanceStatus: 'excused',
        attended: false,
        rating: null,
      }),
    ).toBe(false);
  });
});
