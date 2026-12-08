export const CALENDAR_YEAR = 2026;
const LAST_DAY = 24;
const seasonStart = CALENDAR_YEAR * 10000 + 1201;
const seasonEnd = CALENDAR_YEAR * 10000 + 1200 + LAST_DAY;
const atlantaDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York', year: 'numeric', month: 'numeric', day: 'numeric',
});

export function lastOpenCalendarDay(now = new Date()) {
  const fields = Object.fromEntries(atlantaDate.formatToParts(now).map(({ type, value }) => [type, Number(value)]));
  const date = fields.year * 10000 + fields.month * 100 + fields.day;
  if (date < seasonStart) return 0;
  if (date >= seasonEnd) return LAST_DAY;
  return fields.day;
}

export function canOpenCalendarDay(day, testing = false, now = new Date()) {
  return Number.isInteger(day) && day >= 1 && day <= (testing ? LAST_DAY : lastOpenCalendarDay(now));
}
