const TIME_ZONE = 'America/New_York';
const LATITUDE = 33.749 * Math.PI / 180;
const LONGITUDE = -84.388;
const MINUTE = 60_000;
const localDate = new Intl.DateTimeFormat('en-US', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

// NOAA's fractional-year approximation, including the apparent horizon at
// -0.833°. Compute against UTC instants so daylight saving needs no adjustment.
export function getAtlantaLight(now = new Date()) {
  const parts = Object.fromEntries(localDate.formatToParts(now).map(({type,value}) => [type, Number(value)]));
  const midnight = Date.UTC(parts.year, parts.month - 1, parts.day);
  const yearStart = Date.UTC(parts.year, 0, 1);
  const yearLength = (Date.UTC(parts.year + 1, 0, 1) - yearStart) / 86_400_000;
  const gamma = 2 * Math.PI * (midnight - yearStart) / (yearLength * 86_400_000);
  const equation = 229.18 * (.000075 + .001868 * Math.cos(gamma) - .032077 * Math.sin(gamma)
    - .014615 * Math.cos(2 * gamma) - .040849 * Math.sin(2 * gamma));
  const declination = .006918 - .399912 * Math.cos(gamma) + .070257 * Math.sin(gamma)
    - .006758 * Math.cos(2 * gamma) + .000907 * Math.sin(2 * gamma)
    - .002697 * Math.cos(3 * gamma) + .00148 * Math.sin(3 * gamma);
  const noon = 720 - 4 * LONGITUDE - equation;
  const solarMinutes = (now.getTime() - midnight) / MINUTE - noon;
  const hourAngle = solarMinutes * Math.PI / 720;
  const elevation = Math.asin(Math.sin(LATITUDE) * Math.sin(declination)
    + Math.cos(LATITUDE) * Math.cos(declination) * Math.cos(hourAngle)) * 180 / Math.PI;
  const horizon = Math.acos((Math.cos(90.833 * Math.PI / 180) - Math.sin(LATITUDE) * Math.sin(declination))
    / (Math.cos(LATITUDE) * Math.cos(declination))) * 720 / Math.PI;
  const twilight = Math.max(0, Math.min(1, (elevation + 6) / 10));
  return {
    daylight: twilight * twilight * (3 - 2 * twilight),
    sunrise: new Date(midnight + (noon - horizon) * MINUTE),
    sunset: new Date(midnight + (noon + horizon) * MINUTE),
  };
}
