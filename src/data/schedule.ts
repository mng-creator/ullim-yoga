export const days = [
  { key: 'mon', label: 'MON' },
  { key: 'tue', label: 'TUE' },
  { key: 'wed', label: 'WED' },
  { key: 'thu', label: 'THU' },
  { key: 'fri', label: 'FRI' },
  { key: 'sat', label: 'SAT' },
  { key: 'sun', label: 'SUN' },
] as const;

export type DayKey = (typeof days)[number]['key'];

export type ScheduleItem = {
  id: string;
  day: DayKey;
  time: string;
  className: string;
};

export const schedule: ScheduleItem[] = [
  { id: 'mon-1800', day: 'mon', time: '18:00', className: '베이직' },
  { id: 'mon-1930', day: 'mon', time: '19:30', className: '하타' },
  { id: 'mon-2040', day: 'mon', time: '20:40', className: '소마' },

  { id: 'tue-0700', day: 'tue', time: '07:00', className: '아침요가' },
  { id: 'tue-1000', day: 'tue', time: '10:00', className: '오전하타' },
  { id: 'tue-1830', day: 'tue', time: '18:30', className: '테라피' },
  { id: 'tue-2000', day: 'tue', time: '20:00', className: '하타' },

  { id: 'wed-1930', day: 'wed', time: '19:30', className: '아로마' },
  { id: 'wed-2040', day: 'wed', time: '20:40', className: '사운드배스' },

  { id: 'thu-0700', day: 'thu', time: '07:00', className: '아침요가' },
  { id: 'thu-1000', day: 'thu', time: '10:00', className: '오전하타' },
  { id: 'thu-1830', day: 'thu', time: '18:30', className: '아로마' },
  { id: 'thu-2000', day: 'thu', time: '20:00', className: '테라피' },

  { id: 'fri-1900', day: 'fri', time: '19:00', className: '하타' },
  { id: 'fri-2030', day: 'fri', time: '20:30', className: '싱잉볼' },

  { id: 'sat-1600', day: 'sat', time: '16:00', className: '하타' },
  { id: 'sat-1800', day: 'sat', time: '18:00', className: '사운드배스' },

  { id: 'sun-1800', day: 'sun', time: '18:00', className: '사운드배스' },
];

export const scheduleTimes = [
  '07:00',
  '10:00',
  '16:00',
  '18:00',
  '18:30',
  '19:00',
  '19:30',
  '20:00',
  '20:30',
  '20:40',
] as const;
