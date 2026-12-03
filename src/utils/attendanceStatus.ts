export type AttendanceStatus =
  | 'early'
  | 'on_time'
  | 'late'
  | 'absent'
  | 'excused';

export const ATTENDANCE_STATUS_OPTIONS: Array<{
  value: AttendanceStatus;
  label: string;
  shortLabel: string;
  present: boolean;
}> = [
  {value: 'early', label: 'Early', shortLabel: 'Early', present: true},
  {value: 'on_time', label: 'On Time', shortLabel: 'On time', present: true},
  {value: 'late', label: 'Late', shortLabel: 'Late', present: true},
  {value: 'absent', label: 'Absent', shortLabel: 'Absent', present: false},
  {value: 'excused', label: 'Excused', shortLabel: 'Excused', present: false},
];

export const isAttendanceStatus = (value: unknown): value is AttendanceStatus =>
  ATTENDANCE_STATUS_OPTIONS.some(option => option.value === value);

export const labelForAttendanceStatus = (status?: string | null): string => {
  const match = ATTENDANCE_STATUS_OPTIONS.find(option => option.value === status);
  return match?.label || status || '—';
};

export const isPresentAttendance = (status?: string | null): boolean =>
  status === 'early' || status === 'on_time' || status === 'late';
