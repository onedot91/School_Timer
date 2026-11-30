export type TeacherSeasonalTheme = 'halloween' | 'winter';

const HALLOWEEN_MONTH_INDEX = 9;
const HALLOWEEN_DAYS = new Set([30, 31]);
const WINTER_MONTH_INDEX = 11;

export const getTeacherSeasonalTheme = (date: Date): TeacherSeasonalTheme | null => {
  if (Number.isNaN(date.getTime())) return null;
  if (date.getMonth() === HALLOWEEN_MONTH_INDEX && HALLOWEEN_DAYS.has(date.getDate())) return 'halloween';
  if (date.getMonth() === WINTER_MONTH_INDEX) return 'winter';
  return null;
};
