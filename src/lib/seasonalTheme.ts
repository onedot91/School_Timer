export type TeacherSeasonalTheme = 'halloween' | 'winter' | 'christmas';

const HALLOWEEN_MONTH_INDEX = 9;
const HALLOWEEN_DAYS = new Set([30, 31]);
const CHRISTMAS_START = Date.parse('2026-12-21T00:00:00+09:00');
const CHRISTMAS_END = Date.parse('2026-12-26T00:00:00+09:00');
const WINTER_MONTH_INDEX = 11;

export const getTeacherSeasonalTheme = (date: Date): TeacherSeasonalTheme | null => {
  if (Number.isNaN(date.getTime())) return null;
  if (date.getTime() >= CHRISTMAS_START && date.getTime() < CHRISTMAS_END) return 'christmas';
  if (date.getMonth() === HALLOWEEN_MONTH_INDEX && HALLOWEEN_DAYS.has(date.getDate())) return 'halloween';
  if (date.getMonth() === WINTER_MONTH_INDEX) return 'winter';
  return null;
};
