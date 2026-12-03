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
  { id: 'mon-1830', day: 'mon', time: '18:30', className: '테라피' },
  { id: 'mon-2000', day: 'mon', time: '20:00', className: '아로마' },

  { id: 'tue-1830', day: 'tue', time: '18:30', className: '아로마' },
  { id: 'tue-2000', day: 'tue', time: '20:00', className: '테라피' },
  { id: 'tue-2110', day: 'tue', time: '21:10', className: '사운드 배스' },

  { id: 'wed-2000', day: 'wed', time: '20:00', className: '소마' },

  { id: 'thu-1900', day: 'thu', time: '19:00', className: '하타' },
  { id: 'thu-2030', day: 'thu', time: '20:30', className: '싱잉볼' },

  { id: 'fri-1830', day: 'fri', time: '18:30', className: '싱잉볼' },
  { id: 'fri-2000', day: 'fri', time: '20:00', className: '하타' },
  { id: 'fri-2110', day: 'fri', time: '21:10', className: '사운드 배스' },

  { id: 'sun-1830', day: 'sun', time: '18:30', className: '사운드 배스' },
];
